import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { getDb, saveDb } from '../db/index.js'
import { authMiddleware } from '../middleware/auth.js'
import config from '../config.js'

const router = Router()

router.post('/register', async (req, res) => {
  const { username, password } = req.body
  if (!username || !password) return res.status(400).json({ error: '用户名和密码不能为空' })
  if (password.length < 6) return res.status(400).json({ error: '密码长度不能少于6位' })

  const db = await getDb()
  const existing = db.exec("SELECT id FROM users WHERE username = ?", [username])
  // sql.js: use prepare/step for parameterized queries
  const stmt = db.prepare('SELECT id FROM users WHERE username = ?')
  stmt.bind([username])
  if (stmt.step()) {
    stmt.free()
    return res.status(409).json({ error: '用户名已存在' })
  }
  stmt.free()

  const hash = bcrypt.hashSync(password, 10)
  db.run('INSERT INTO users (username, password_hash) VALUES (?, ?)', [username, hash])
  saveDb()

  const idStmt = db.prepare('SELECT last_insert_rowid() as id')
  idStmt.step()
  const userId = idStmt.getAsObject().id
  idStmt.free()

  const user = { id: userId, username, role: 'tourist' }
  const token = jwt.sign(user, config.jwtSecret, { expiresIn: config.jwtExpiresIn })
  res.json({ token, user })
})

router.post('/login', async (req, res) => {
  const { username, password } = req.body
  if (!username || !password) return res.status(400).json({ error: '用户名和密码不能为空' })

  const db = await getDb()
  const stmt = db.prepare('SELECT id, username, password_hash, role FROM users WHERE username = ?')
  stmt.bind([username])
  if (!stmt.step()) {
    stmt.free()
    return res.status(401).json({ error: '用户名或密码错误' })
  }
  const row = stmt.getAsObject()
  stmt.free()

  if (!bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: '用户名或密码错误' })
  }

  const user = { id: row.id, username: row.username, role: row.role }
  const token = jwt.sign(user, config.jwtSecret, { expiresIn: config.jwtExpiresIn })
  res.json({ token, user })
})

router.get('/me', authMiddleware, async (req, res) => {
  const db = await getDb()
  const stmt = db.prepare('SELECT id, username, role, preferences, created_at FROM users WHERE id = ?')
  stmt.bind([req.user.id])
  if (!stmt.step()) {
    stmt.free()
    return res.status(404).json({ error: '用户不存在' })
  }
  const row = stmt.getAsObject()
  stmt.free()
  res.json({ user: { ...row, preferences: JSON.parse(row.preferences || '{}') } })
})

router.patch('/me/preferences', authMiddleware, async (req, res) => {
  const db = await getDb()
  db.run('UPDATE users SET preferences = ? WHERE id = ?', [JSON.stringify(req.body.preferences || {}), req.user.id])
  saveDb()
  res.json({ success: true })
})

export default router
