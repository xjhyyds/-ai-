import { Router } from 'express'
import { synthesize } from '../services/tts/superSmartTTS.js'

const router = Router()

/**
 * POST /api/tts/synthesize
 * Body: { text: string, voice?: string, speed?: number, volume?: number, pitch?: number }
 * Returns: { audio: base64, mouthShapes: array, mimeType: string }
 */
router.post('/synthesize', async (req, res) => {
  try {
    const { text, voice, speed, volume, pitch } = req.body
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'text is required' })
    }

    const result = await synthesize(text.trim(), { voice, speed, volume, pitch })

    res.json({
      audio: result.audio.toString('base64'),
      mouthShapes: result.mouthShapes,
      mimeType: 'audio/mp3'
    })
  } catch (err) {
    console.error('[TTS] Synthesis error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

export default router
