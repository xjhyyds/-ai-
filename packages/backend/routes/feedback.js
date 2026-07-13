import { Router } from 'express'
import { getDb, saveDb } from '../db/index.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.post('/', authMiddleware, async (req, res) => {
  const { sessionId, rating, comment } = req.body
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: '请提供1-5的评分' })
  const db = await getDb()
  db.run('INSERT INTO feedback (user_id, session_id, rating, comment) VALUES (?, ?, ?, ?)',
    [req.user.id, sessionId || null, rating, comment || null])
  saveDb()
  res.json({ success: true })
})

export default router
