import crypto from 'crypto'
import WebSocket from 'ws'
import config from '../../config.js'

const APP_ID = config.digitalHuman.appId
const API_KEY = config.digitalHuman.apiKey
const API_SECRET = config.digitalHuman.apiSecret
const SERVICE_ID = config.digitalHuman.serviceId
const HOST = 'cbm01.cn-huabei-1.xf-yun.com'
const PATH = `/v1/private/${SERVICE_ID}`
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
 * Synthesize speech via iFlytek Super Smart TTS (超拟人合成).
 * Returns MP3 audio and mouth shape viseme data.
 *
 * @param {string} text - text to synthesize
 * @param {Object} options
 * @param {string} options.voice - voice name (default: x6_lingxiaoxuan_pro)
 * @param {number} options.speed - speaking speed 0-100 (default: 50)
 * @param {number} options.volume - volume 0-100 (default: 50)
 * @param {number} options.pitch - pitch 0-100 (default: 50)
 * @returns {Promise<{audio: Buffer, mouthShapes: Array}>}
 */
export function synthesize(text, options = {}) {
  return new Promise((resolve, reject) => {
    const url = buildAuthUrl()
    const textBase64 = Buffer.from(text, 'utf-8').toString('base64')

    const requestBody = {
      header: {
        app_id: APP_ID,
        status: 2
      },
      parameter: {
        tts: {
          vcn: options.voice || 'x6_lingxiaoxuan_pro',
          speed: options.speed ?? 50,
          volume: options.volume ?? 50,
          pitch: options.pitch ?? 50,
          bgs: 0,
          reg: 0,
          rdn: 0,
          rhy: 0,
          scn: 50,
          audio: {
            encoding: 'lame',
            sample_rate: 24000,
            channels: 1,
            bit_depth: 16,
            frame_size: 0
          },
          pybuf: {
            encoding: 'utf8',
            compress: 'raw',
            format: 'plain'
          }
        }
      },
      payload: {
        text: {
          encoding: 'utf8',
          compress: 'raw',
          format: 'plain',
          status: 2,
          seq: 0,
          text: textBase64
        }
      }
    }

    const ws = new WebSocket(url)
    const audioChunks = []
    const mouthShapes = []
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
          cleanup(new Error(`TTS API error (${code}): ${parsed.header?.message || 'unknown'}`))
          return
        }

        // Collect audio data (base64 encoded MP3 chunks)
        const audioPayload = parsed.payload?.audio
        if (audioPayload?.audio) {
          const audioBuf = Buffer.from(audioPayload.audio, 'base64')
          audioChunks.push(audioBuf)
        }

        // Collect mouth shape / viseme data
        const mouthPayload = parsed.payload?.mouth_shape || parsed.payload?.viseme
        if (mouthPayload?.data) {
          const shapeData = Buffer.from(mouthPayload.data, 'base64').toString('utf-8')
          try {
            const shapes = JSON.parse(shapeData)
            if (Array.isArray(shapes)) {
              mouthShapes.push(...shapes)
            }
          } catch {
            mouthShapes.push(mouthPayload.data)
          }
        }

        // Final frame (status 2 in response payload)
        if (parsed.payload?.status === 2 || parsed.header?.status === 2) {
          const audio = Buffer.concat(audioChunks)
          cleanup(null, { audio, mouthShapes })
        }
      } catch (e) {
        cleanup(e instanceof Error ? e : new Error(String(e)))
      }
    })

    ws.on('close', () => {
      if (!resolved) {
        const audio = Buffer.concat(audioChunks)
        cleanup(null, { audio, mouthShapes })
      }
    })

    ws.on('error', (err) => {
      cleanup(new Error(`TTS WebSocket failed: ${err.message}`))
    })

    setTimeout(() => cleanup(new Error('TTS API timeout')), 20000)
  })
}
