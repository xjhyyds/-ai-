import { Router } from 'express'
import { getDb } from '../db/index.js'

const router = Router()

router.get('/', async (req, res) => {
  const db = await getDb()
  const stmt = db.prepare('SELECT id, question, category FROM quick_questions WHERE is_active = 1 ORDER BY sort_order ASC')
  const questions = []
  while (stmt.step()) questions.push(stmt.getAsObject())
  stmt.free()
  res.json({ questions })
})

export default router
