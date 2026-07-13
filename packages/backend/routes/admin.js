import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { getDb, saveDb } from '../db/index.js'
import { adminMiddleware } from '../middleware/auth.js'
import { indexDocument } from '../services/rag/indexer.js'
import config from '../config.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const router = Router()

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', '..', '..', 'data', 'raw'),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, uniqueSuffix + path.extname(file.originalname))
  }
})

const upload = multer({
  storage,
  limits: { fileSize: config.upload.maxFileSize },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    cb(null, config.upload.allowedTypes.includes(ext))
  }
})

function queryAll(db, sql, params = []) {
  const stmt = db.prepare(sql)
  if (params.length) stmt.bind(params)
  const rows = []
  while (stmt.step()) rows.push(stmt.getAsObject())
  stmt.free()
  return rows
}

function queryOne(db, sql, params = []) {
  const stmt = db.prepare(sql)
  if (params.length) stmt.bind(params)
  if (!stmt.step()) { stmt.free(); return null }
  const row = stmt.getAsObject()
  stmt.free()
  return row
}

// ==================== Analytics Overview (from competition data) ====================

router.get('/analytics/overview', adminMiddleware, async (req, res) => {
  try {
    const analyticsPath = path.join(__dirname, '..', 'data', 'analytics.json')
    if (!fs.existsSync(analyticsPath)) {
      return res.json({ overall: null, lingshan: null, monthly: [] })
    }
    const analytics = JSON.parse(fs.readFileSync(analyticsPath, 'utf-8'))
    res.json(analytics)
  } catch (err) {
    res.status(500).json({ error: 'Failed to load analytics data' })
  }
})

// ==================== Dashboard ====================

router.get('/dashboard/overview', adminMiddleware, async (req, res) => {
  const db = await getDb()
  const today = new Date().toISOString().split('T')[0]

  const row = queryOne(db, "SELECT COUNT(*) as count FROM interaction_logs WHERE date(created_at) = ?", [today])
  const serviceCount = row?.count || 0

  const wRow = queryOne(db, "SELECT COUNT(*) as count FROM interaction_logs WHERE created_at >= datetime('now', '-7 days')")
  const weeklyCount = wRow?.count || 0

  const aRow = queryOne(db, 'SELECT ROUND(AVG(rating), 1) as avg FROM feedback')
  const avgRating = aRow?.avg || 0

  const uRow = queryOne(db, "SELECT COUNT(*) as count FROM users WHERE role = 'tourist'")
  const userCount = uRow?.count || 0

  res.json({ todayServiceCount: serviceCount, weeklyServiceCount: weeklyCount, avgSatisfaction: avgRating, totalUsers: userCount })
})

router.get('/dashboard/service-stats', adminMiddleware, async (req, res) => {
  const db = await getDb()
  const { period = 'day' } = req.query
  let groupBy, days
  if (period === 'week') { groupBy = "strftime('%w', created_at)"; days = 7 }
  else if (period === 'month') { groupBy = "strftime('%d', created_at)"; days = 30 }
  else { groupBy = "strftime('%H', created_at)"; days = 24 }

  const stats = queryAll(db,
    `SELECT ${groupBy} as label, COUNT(*) as count FROM interaction_logs WHERE created_at >= datetime('now', '-${days} days') GROUP BY label ORDER BY label`
  )
  res.json({ stats })
})

router.get('/dashboard/hot-questions', adminMiddleware, async (req, res) => {
  const db = await getDb()
  const questions = queryAll(db,
    "SELECT query, COUNT(*) as count FROM interaction_logs WHERE created_at >= datetime('now', '-7 days') GROUP BY query ORDER BY count DESC LIMIT 20"
  )
  res.json({ questions })
})

router.get('/dashboard/satisfaction', adminMiddleware, async (req, res) => {
  const db = await getDb()
  const trend = queryAll(db,
    "SELECT date(created_at) as date, ROUND(AVG(rating), 2) as avg, COUNT(*) as count FROM feedback WHERE created_at >= datetime('now', '-30 days') GROUP BY date(created_at) ORDER BY date ASC"
  )
  res.json({ trend })
})

// ==================== Knowledge Base ====================

router.get('/knowledge/docs', adminMiddleware, async (req, res) => {
  const db = await getDb()
  const docs = queryAll(db, 'SELECT * FROM knowledge_docs ORDER BY updated_at DESC')
  res.json({ docs })
})

router.post('/knowledge/docs', adminMiddleware, upload.single('file'), async (req, res) => {
  const db = await getDb()
  const { title } = req.body
  const file = req.file
  if (!file) return res.status(400).json({ error: '请上传文件' })
  db.run('INSERT INTO knowledge_docs (title, file_type, original_name, status, created_by) VALUES (?, ?, ?, ?, ?)',
    [title || file.originalname, path.extname(file.originalname), file.originalname, 'pending', req.user.id])
  saveDb()

  const idStmt = db.prepare('SELECT last_insert_rowid() as id')
  idStmt.step()
  const docId = idStmt.getAsObject().id
  idStmt.free()

  // Auto-index the uploaded document
  try {
    const result = await indexDocument(docId)
    res.json({ id: docId, message: '上传成功', chunkCount: result.chunkCount })
  } catch (err) {
    res.json({ id: docId, message: '上传成功，但索引失败: ' + err.message })
  }
})

router.delete('/knowledge/docs/:id', adminMiddleware, async (req, res) => {
  const db = await getDb()
  db.run('DELETE FROM knowledge_docs WHERE id = ?', [req.params.id])
  db.run('DELETE FROM knowledge_chunks WHERE doc_id = ?', [req.params.id])
  saveDb()
  res.json({ success: true })
})

router.post('/knowledge/docs/:id/reindex', adminMiddleware, async (req, res) => {
  try {
    const result = await indexDocument(parseInt(req.params.id))
    res.json({ message: '重新索引完成', chunkCount: result.chunkCount })
  } catch (err) {
    res.status(500).json({ error: '索引失败: ' + err.message })
  }
})

// ==================== Avatar Config ====================

router.get('/avatar/config', adminMiddleware, async (req, res) => {
  const db = await getDb()
  const configs = queryAll(db, 'SELECT config_key, config_value FROM avatar_config')
  const result = {}
  for (const c of configs) result[c.config_key] = JSON.parse(c.config_value)
  res.json({ config: result })
})

router.put('/avatar/config', adminMiddleware, async (req, res) => {
  const db = await getDb()
  const { key, value } = req.body
  db.run("UPDATE avatar_config SET config_value = ?, updated_at = datetime('now') WHERE config_key = ?",
    [JSON.stringify(value), key])
  saveDb()
  res.json({ success: true })
})

// ==================== Analytics ====================

router.get('/analytics/sentiment', adminMiddleware, async (req, res) => {
  const db = await getDb()
  
  // 1. Rating distribution
  const ratings = queryAll(db,
    "SELECT rating, COUNT(*) as count FROM interaction_logs WHERE rating IS NOT NULL AND created_at >= datetime('now', '-30 days') GROUP BY rating ORDER BY rating"
  )
  const sentimentData = [
    { label: '非常满意(5分)', count: 0, color: '#52c41a' },
    { label: '满意(4分)', count: 0, color: '#1890ff' },
    { label: '一般(3分)', count: 0, color: '#faad14' },
    { label: '不满意(2分)', count: 0, color: '#ff7a45' },
    { label: '非常不满意(1分)', count: 0, color: '#f5222d' }
  ]
  for (const r of ratings) {
    const idx = 5 - r.rating
    if (idx >= 0 && idx < 5) sentimentData[idx].count = r.count
  }
  
  // 2. Sentiment trend (daily)
  const trend = queryAll(db,
    "SELECT date(created_at) as date, COUNT(*) as total, ROUND(AVG(rating),2) as avg_rating, SUM(CASE WHEN rating >= 4 THEN 1 ELSE 0 END) as positive, SUM(CASE WHEN rating <= 2 THEN 1 ELSE 0 END) as negative FROM interaction_logs WHERE rating IS NOT NULL AND created_at >= datetime('now', '-30 days') GROUP BY date(created_at) ORDER BY date ASC"
  )
  
  // 3. Top keywords from queries
  const queries = queryAll(db,
    "SELECT query FROM interaction_logs WHERE created_at >= datetime('now', '-7 days') ORDER BY created_at DESC LIMIT 200"
  )
  const keywordCount = {}
  const stopWords = ['的','了','是','在','我','有','和','就','不','人','都','一','一个','上','也','很','到','说','要','去','你','会','着','没有','看','好','自己','这','他','她','它','们','那','些','什么','怎么','哪些','哪里','哪个','吗','吧','呢','啊','哦','嗯','可以','能','会'];
  queries.forEach(q => {
    if (!q.query) return;
    const words = q.query.replace(/[，,。！？、；：""''【】《》（）s]/g, ' ').split(' ').filter(w => w.length >= 2 && !stopWords.includes(w));
    words.forEach(w => { keywordCount[w] = (keywordCount[w] || 0) + 1; });
  })
  const topKeywords = Object.entries(keywordCount).sort((a,b) => b[1]-a[1]).slice(0, 30).map(([word, count]) => ({ word, count }));
  
  // 4. Intent distribution
  const intents = queryAll(db,
    "SELECT intent_label, COUNT(*) as count FROM interaction_logs WHERE intent_label IS NOT NULL AND created_at >= datetime('now', '-30 days') GROUP BY intent_label ORDER BY count DESC"
  )
  
  // 5. Hourly traffic
  const hourly = queryAll(db,
    "SELECT CAST(strftime('%H', created_at) AS INTEGER) as hour, COUNT(*) as count FROM interaction_logs WHERE created_at >= datetime('now', '-7 days') GROUP BY hour ORDER BY hour"
  )
  
  // 6. Input type distribution
  const inputTypes = queryAll(db,
    "SELECT input_type, COUNT(*) as count FROM interaction_logs WHERE created_at >= datetime('now', '-30 days') GROUP BY input_type"
  )
  
  res.json({
    sentiment: sentimentData,
    trend,
    topKeywords,
    intents,
    hourly,
    inputTypes,
    avgSatisfaction: sentimentData.reduce((sum, s) => {
      const rating = 5 - sentimentData.indexOf(s);
      return sum + rating * s.count;
    }, 0) / (sentimentData.reduce((sum, s) => sum + s.count, 0) || 1)
  })
})


router.get('/analytics/logs', adminMiddleware, async (req, res) => {
  const db = await getDb()
  const { page = 1, limit = 20 } = req.query
  const offset = (page - 1) * limit
  const logs = queryAll(db, 'SELECT * FROM interaction_logs ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [Number(limit), Number(offset)])
  const total = queryOne(db, 'SELECT COUNT(*) as count FROM interaction_logs')?.count || 0
  res.json({ logs, total, page: Number(page), limit: Number(limit) })
})

router.get('/analytics/export', adminMiddleware, async (req, res) => {
  const db = await getDb()
  const { type = 'logs', days = 30 } = req.query

  if (type === 'logs') {
    const logs = queryAll(db,
      `SELECT id, session_id, user_id, query, response, response_time_ms, rating, input_type, intent_label, created_at
       FROM interaction_logs WHERE created_at >= datetime('now', ?) ORDER BY created_at DESC`,
      [`-${Number(days)} days`]
    )
    const header = 'ID,SessionID,UserID,Query,Response,ResponseTimeMs,Rating,InputType,IntentLabel,CreatedAt\n'
    const csv = header + logs.map(l =>
      [l.id, l.session_id, l.user_id,
       `"${(l.query || '').replace(/"/g, '""')}"`,
       `"${(l.response || '').replace(/"/g, '""')}"`,
       l.response_time_ms, l.rating || '', l.input_type, l.intent_label || '', l.created_at
      ].join(',')
    ).join('\n')
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="interaction-logs-${new Date().toISOString().split('T')[0]}.csv"`
    })
    res.write('﻿' + csv) // BOM for Excel
    res.end()
  } else if (type === 'feedback') {
    const feedback = queryAll(db,
      `SELECT f.id, u.username, f.rating, f.comment, f.created_at
       FROM feedback f LEFT JOIN users u ON f.user_id = u.id
       WHERE f.created_at >= datetime('now', ?) ORDER BY f.created_at DESC`,
      [`-${Number(days)} days`]
    )
    const header = 'ID,Username,Rating,Comment,CreatedAt\n'
    const csv = header + feedback.map(f =>
      [f.id, f.username, f.rating,
       `"${(f.comment || '').replace(/"/g, '""')}"`,
       f.created_at
      ].join(',')
    ).join('\n')
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="feedback-${new Date().toISOString().split('T')[0]}.csv"`
    })
    res.write('﻿' + csv)
    res.end()
  } else {
    res.status(400).json({ error: 'Invalid type' })
  }
})

// ==================== Spots Management ====================

router.post('/spots', adminMiddleware, async (req, res) => {
  const db = await getDb()
  const { spot_id, scenic_area, name, location, scale_features, core_function, cultural_connotation, detailed_description, highlights, visit_info, notes } = req.body
  db.run(`INSERT OR REPLACE INTO spots (spot_id, scenic_area, name, location, scale_features, core_function, cultural_connotation, detailed_description, highlights, visit_info, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [spot_id, scenic_area, name, location, scale_features, core_function, cultural_connotation, detailed_description, highlights, visit_info, notes])
  saveDb()
  res.json({ success: true })
})

router.put('/spots/:id', adminMiddleware, async (req, res) => {
  const db = await getDb()
  const spot = queryOne(db, 'SELECT * FROM spots WHERE spot_id = ? OR id = ?', [req.params.id, req.params.id])
  if (!spot) return res.status(404).json({ error: '景点不存在' })
  const { name, location, scale_features, core_function, cultural_connotation, detailed_description, highlights, visit_info, notes } = req.body
  db.run(`UPDATE spots SET name=?, location=?, scale_features=?, core_function=?, cultural_connotation=?, detailed_description=?, highlights=?, visit_info=?, notes=? WHERE id=?`,
    [name, location, scale_features, core_function, cultural_connotation, detailed_description, highlights, visit_info, notes, spot.id])
  saveDb()
  res.json({ success: true })
})

router.delete('/spots/:id', adminMiddleware, async (req, res) => {
  const db = await getDb()
  db.run('DELETE FROM spots WHERE spot_id = ? OR id = ?', [req.params.id, req.params.id])
  saveDb()
  res.json({ success: true })
})

export default router
