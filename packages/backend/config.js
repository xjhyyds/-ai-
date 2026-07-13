import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') })

export default {
  port: process.env.PORT || 3002,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
  jwtExpiresIn: '7d',

  corsOrigins: process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',')
    : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5177', 'http://localhost:5178'],

  spark: {
    appId: process.env.SPARK_APP_ID,
    apiKey: process.env.SPARK_API_KEY,
    apiSecret: process.env.SPARK_API_SECRET
  },

  digitalHuman: {
    serviceId: process.env.DIGITAL_HUMAN_SERVICE_ID,
    appId: process.env.DIGITAL_HUMAN_APP_ID,
    apiKey: process.env.DIGITAL_HUMAN_API_KEY,
    apiSecret: process.env.DIGITAL_HUMAN_API_SECRET
  },

  upload: {
    maxFileSize: 50 * 1024 * 1024,
    allowedTypes: ['.pdf', '.docx', '.txt', '.md', '.xlsx']
  },

  rag: {
    chunkSize: 500,
    chunkOverlap: 50,
    topK: 8,
    finalTopK: 3
  },

  rateLimit: {
    windowMs: 60_000,
    maxRequests: 120
  }
}
