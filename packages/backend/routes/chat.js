import { Router } from 'express'
import { getDb, saveDb } from '../db/index.js'
import { authMiddleware } from '../middleware/auth.js'
import { ragPipeline } from '../services/rag/pipeline.js'

const router = Router()

router.get('/sessions', authMiddleware, async (req, res) => {
  const db = await getDb()
  const stmt = db.prepare('SELECT id, title, created_at, updated_at FROM chat_sessions WHERE user_id = ? ORDER BY updated_at DESC')
  stmt.bind([req.user.id])
  const sessions = []
  while (stmt.step()) sessions.push(stmt.getAsObject())
  stmt.free()
  res.json({ sessions })
})

router.get('/sessions/:id', authMiddleware, async (req, res) => {
  const db = await getDb()
  let stmt = db.prepare('SELECT * FROM chat_sessions WHERE id = ? AND user_id = ?')
  stmt.bind([req.params.id, req.user.id])
  if (!stmt.step()) { stmt.free(); return res.status(404).json({ error: '会话不存在' }) }
  const session = stmt.getAsObject()
  stmt.free()

  stmt = db.prepare('SELECT id, role, content, input_type, created_at FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC')
  stmt.bind([req.params.id])
  const messages = []
  while (stmt.step()) messages.push(stmt.getAsObject())
  stmt.free()
  res.json({ session, messages })
})

router.post('/sessions', authMiddleware, async (req, res) => {
  const db = await getDb()
  db.run('INSERT INTO chat_sessions (user_id, title) VALUES (?, ?)', [req.user.id, '新对话'])
  saveDb()
  const stmt = db.prepare('SELECT last_insert_rowid() as id')
  stmt.step()
  const id = stmt.getAsObject().id
  stmt.free()
  res.json({ id, title: '新对话' })
})

router.delete('/sessions/:id', authMiddleware, async (req, res) => {
  const db = await getDb()
  db.run('DELETE FROM chat_sessions WHERE id = ? AND user_id = ?', [req.params.id, req.user.id])
  db.run('DELETE FROM chat_messages WHERE session_id = ?', [req.params.id])
  saveDb()
  res.json({ success: true })
})

// Core RAG Chat endpoint with SSE streaming
router.post('/', authMiddleware, async (req, res) => {
  const { message, sessionId } = req.body
  if (!message) return res.status(400).json({ error: '消息不能为空' })

  const db = await getDb()
  let sid = sessionId
  if (!sid) {
    const title = message.substring(0, 20) + (message.length > 20 ? '...' : '')
    db.run('INSERT INTO chat_sessions (user_id, title) VALUES (?, ?)', [req.user.id, title])
    const stmt = db.prepare('SELECT last_insert_rowid() as id')
    stmt.step()
    sid = stmt.getAsObject().id
    stmt.free()
  }

  // Get recent conversation history
  const histStmt = db.prepare('SELECT role, content FROM chat_messages WHERE session_id = ? ORDER BY created_at DESC LIMIT 8')
  histStmt.bind([sid])
  const history = []
  while (histStmt.step()) history.unshift(histStmt.getAsObject())
  histStmt.free()

  // Save user message
  db.run('INSERT INTO chat_messages (session_id, role, content, input_type) VALUES (?, ?, ?, ?)',
    [sid, 'user', message, req.body.inputType || 'text'])

  // SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  })

  const startTime = Date.now()
  let fullResponse = ''
  let retrievedInfo = []

  try {
    const result = await ragPipeline(message, (token) => {
      fullResponse += token
      try {
        res.write(`data: ${JSON.stringify({ token, done: false })}\n\n`)
      } catch {}
    }, {
      history: history.filter(h => h.role !== 'system'),
      topK: 5
    })

    retrievedInfo = result.chunks || []

    // Save assistant message
    db.run('INSERT INTO chat_messages (session_id, role, content, retrieved_chunks) VALUES (?, ?, ?, ?)',
      [sid, 'assistant', fullResponse || result.response, JSON.stringify(retrievedInfo)])
    db.run("UPDATE chat_sessions SET updated_at = datetime('now') WHERE id = ?", [sid])

    // Log interaction
    const responseTime = Date.now() - startTime
    db.run('INSERT INTO interaction_logs (session_id, user_id, query, response, response_time_ms, input_type) VALUES (?, ?, ?, ?, ?, ?)',
      [sid, req.user.id, message, fullResponse || result.response, responseTime, req.body.inputType || 'text'])
    saveDb()

    res.write(`data: ${JSON.stringify({ token: '', done: true, sessionId: sid, retrievedChunks: retrievedInfo })}\n\n`)
  } catch (err) {
    console.error('[Chat] Error:', err.message || err)
    const fallbackMsg = '抱歉，AI服务暂时不可用。我是您的本地导览助手，可以为您检索景区相关信息。请稍后重试或换个问题。'
    fullResponse = fallbackMsg
    res.write(`data: ${JSON.stringify({ token: fallbackMsg, done: false })}\n\n`)

    // Save fallback
    db.run('INSERT INTO chat_messages (session_id, role, content) VALUES (?, ?, ?)',
      [sid, 'assistant', fallbackMsg])
    db.run("UPDATE chat_sessions SET updated_at = datetime('now') WHERE id = ?", [sid])
    saveDb()

    res.write(`data: ${JSON.stringify({ token: '', done: true, sessionId: sid, error: 'AI service unavailable' })}\n\n`)
  }
  res.end()
})

export default router
