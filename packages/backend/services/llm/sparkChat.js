import crypto from 'crypto'
import WebSocket from 'ws'
import config from '../../config.js'

const APP_ID = config.spark.appId
const API_KEY = config.spark.apiKey
const API_SECRET = config.spark.apiSecret
const HOST = 'spark-api.xf-yun.com'
const PATH = '/v3.5/chat'
const DOMAIN = 'generalv3.5'
const WS_URL = `wss://${HOST}${PATH}`

function buildAuthUrl() {
  const date = new Date().toUTCString()
  const signatureOrigin = `host: ${HOST}\ndate: ${date}\nGET ${PATH} HTTP/1.1`
  const sig = crypto.createHmac('sha256', API_SECRET).update(signatureOrigin).digest('base64')
  const authorization = Buffer.from(
    `api_key="${API_KEY}", algorithm="hmac-sha256", headers="host date request-line", signature="${sig}"`
  ).toString('base64')
  return `${WS_URL}?authorization=${encodeURIComponent(authorization)}&date=${encodeURIComponent(date)}&host=${HOST}`
}

/**
 * Streaming chat with Spark API
 * @param {Array} messages - [{role: 'system'|'user'|'assistant', content: string}]
 * @param {Function} onToken - callback for each token
 * @param {Object} options - temperature, max_tokens
 * @returns {Promise<string>} - full response text
 */
export function streamChat(messages, onToken, options = {}) {
  return new Promise((resolve, reject) => {
    const url = buildAuthUrl()
    const requestBody = {
      header: { app_id: APP_ID, uid: 'tour-guide-user' },
      parameter: {
        chat: {
          domain: DOMAIN,
          temperature: options.temperature ?? 0.7,
          max_tokens: options.max_tokens ?? 256
        }
      },
      payload: {
        message: { text: messages }
      }
    }

    const ws = new WebSocket(url)
    let fullText = ''
    let resolved = false

    const cleanup = (err, result) => {
      if (resolved) return
      resolved = true
      try { ws.close() } catch {}
      if (err) reject(err)
      else resolve(result)
    }

    ws.on('open', () => {
      ws.send(JSON.stringify(requestBody))
    })

    ws.on('message', (data) => {
      try {
        const parsed = JSON.parse(data.toString())
        const code = parsed.header?.code
        if (code !== 0) {
          cleanup(new Error(`Spark API error (${code}): ${parsed.header?.message || 'unknown'}`))
          return
        }
        const texts = parsed.payload?.choices?.text || []
        for (const t of texts) {
          fullText += t.content
          if (onToken) onToken(t.content)
        }
        if (parsed.header?.status === 2) {
          cleanup(null, fullText)
        }
      } catch (e) {
        cleanup(e instanceof Error ? e : new Error(String(e)))
      }
    })

    ws.on('close', () => {
      cleanup(null, fullText)
    })

    ws.on('error', (err) => {
      cleanup(new Error(`WebSocket failed: ${err.message}`))
    })

    setTimeout(() => cleanup(new Error('Spark API timeout')), 15000)
  })
}

/**
 * Simple non-streaming chat (for reranking, classification, etc.)
 */
export async function chat(messages, options = {}) {
  return streamChat(messages, null, options)
}
