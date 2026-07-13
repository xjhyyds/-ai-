import express from 'express'
import cors from 'cors'
import config from './config.js'
import { authMiddleware, adminMiddleware } from './middleware/auth.js'

// Routes
import authRoutes from './routes/auth.js'
import chatRoutes from './routes/chat.js'
import spotsRoutes from './routes/spots.js'
import routesRouter from './routes/routes.js'
import adminRoutes from './routes/admin.js'
import feedbackRoutes from './routes/feedback.js'
import quickQuestionsRoutes from './routes/quickQuestions.js'
import recommendRoutes from './routes/recommend.js'
import ttsRoutes from './routes/tts.js'

export function createApp() {
  const app = express()

  // Security & performance
  app.use(cors({
    origin: config.corsOrigins || ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5177'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }))
  app.use(express.json({ limit: '10mb' }))
  app.use(express.urlencoded({ extended: true }))

  // Request logging (dev only)
  if (process.env.NODE_ENV !== 'production') {
    app.use((req, _res, next) => {
      const start = Date.now()
      _res.on('finish', () => {
        const ms = Date.now() - start
        if (req.path.startsWith('/api/')) {
          console.log(`${req.method} ${req.path} ${_res.statusCode} ${ms}ms`)
        }
      })
      next()
    })
  }

  // Simple rate limiting (in-memory, per-IP)
  const rateLimitMap = new Map()
  app.use('/api/', (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown'
    const key = ip
    const now = Date.now()
    const window = 60_000 // 1 minute
    const maxRequests = 120 // per minute

    if (!rateLimitMap.has(key)) rateLimitMap.set(key, [])
    const timestamps = rateLimitMap.get(key).filter(t => now - t < window)
    timestamps.push(now)
    rateLimitMap.set(key, timestamps)

    if (timestamps.length > maxRequests) {
      return res.status(429).json({ code: -1, message: '请求过多，请稍后再试', data: null })
    }
    next()
  })
  // Clean up old entries every 5 minutes
  setInterval(() => {
    const cutoff = Date.now() - 120_000
    for (const [key, times] of rateLimitMap) {
      const filtered = times.filter(t => t > cutoff)
      if (filtered.length === 0) rateLimitMap.delete(key)
      else rateLimitMap.set(key, filtered)
    }
  }, 300_000).unref()

  // Public routes
  app.use('/api/tts', ttsRoutes)
  app.use('/api/auth', authRoutes)
  app.use('/api/spots', spotsRoutes)
  app.use('/api/routes', routesRouter)
  app.use('/api/quick-questions', quickQuestionsRoutes)

  // Authenticated routes
  app.use('/api/chat', authMiddleware, chatRoutes)
  app.use('/api/feedback', authMiddleware, feedbackRoutes)
  app.use('/api/recommend', authMiddleware, recommendRoutes)

  // Admin routes
  app.use('/api/admin', adminMiddleware, adminRoutes)

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime(), timestamp: Date.now() })
  })

  // 404 handler
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ code: -1, message: '接口不存在', data: null })
  })

  // Global error handler
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500
    const message = err.expose
      ? err.message
      : status === 500 ? '服务器内部错误' : err.message || '未知错误'
    console.error(`[Error ${status}]`, err.message || err)
    if (status === 500) console.error(err.stack)
    res.status(status).json({ code: -1, message, data: null })
  })

  return app
}
