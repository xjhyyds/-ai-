import jwt from 'jsonwebtoken'
import config from '../config.js'

function extractUser(req) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) return null
  try {
    return jwt.verify(header.split(' ')[1], config.jwtSecret)
  } catch {
    return null
  }
}

export function authMiddleware(req, res, next) {
  const user = extractUser(req)
  if (!user) return res.status(401).json({ code: -1, message: '请先登录', data: null })
  req.user = user
  next()
}

export function adminMiddleware(req, res, next) {
  const user = extractUser(req)
  if (!user) return res.status(401).json({ code: -1, message: '请先登录', data: null })
  if (user.role !== 'admin') return res.status(403).json({ code: -1, message: '需要管理员权限', data: null })
  req.user = user
  next()
}

export function optionalAuth(req, _res, next) {
  const user = extractUser(req)
  if (user) req.user = user
  next()
}
