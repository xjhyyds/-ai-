import { Router } from 'express'
import { getDb } from '../db/index.js'

const router = Router()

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

router.get('/', async (req, res) => {
  const db = await getDb()
  const { area, search } = req.query
  let sql = 'SELECT * FROM spots WHERE 1=1'
  const params = []
  if (area) { sql += ' AND scenic_area = ?'; params.push(area) }
  if (search) { sql += ' AND name LIKE ?'; params.push(`%${search}%`) }
  sql += ' ORDER BY spot_id ASC'
  const spots = queryAll(db, sql, params)
  res.json({ spots })
})

router.get('/:id', async (req, res) => {
  const db = await getDb()
  const spot = queryOne(db, 'SELECT * FROM spots WHERE spot_id = ? OR id = ?', [req.params.id, req.params.id])
  if (!spot) return res.status(404).json({ error: '景点不存在' })
  res.json({ spot })
})

router.get('/:id/qa', async (req, res) => {
  const db = await getDb()
  const questions = queryAll(db,
    `SELECT id, question, category FROM quick_questions WHERE is_active = 1 ORDER BY sort_order ASC LIMIT 10`
  )
  res.json({ questions })
})

export default router
