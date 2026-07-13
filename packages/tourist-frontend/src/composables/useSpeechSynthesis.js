import { ref } from 'vue'
import { api } from '../services/api.js'

export function useSpeechSynthesis() {
  const isSpeaking = ref(false)
  const currentMouthShape = ref('rest')
  const isEnabled = ref(true)

  let currentAudio = null
  let mouthTimer = null

  function stopMouthAnimation() {
    if (mouthTimer) {
      clearInterval(mouthTimer)
      mouthTimer = null
    }
    currentMouthShape.value = 'rest'
  }

  /**
   * Speak text using iFlytek Super Smart TTS API.
   * Returns mouth shape data via the currentMouthShape ref.
   */
  async function speak(text, options = {}) {
    if (!isEnabled.value) return

    stop()
    isSpeaking.value = true

    try {
      const result = await api.synthesizeTTS(text, {
        voice: options.voice,
        speed: options.speed,
        volume: options.volume,
        pitch: options.pitch
      })

      if (!result.audio) {
        throw new Error('No audio data returned')
      }

      // Play via HTML5 Audio element (better MP3 support than Web Audio API)
      const audioBuf = base64ToArrayBuffer(result.audio)
      const blob = new Blob([audioBuf], { type: 'audio/mp3' })
      const blobUrl = URL.createObjectURL(blob)
      const audio = new Audio(blobUrl)
      currentAudio = audio

      // Wait for metadata to get duration
      await new Promise((resolve, reject) => {
        audio.onloadedmetadata = resolve
        audio.onerror = () => reject(new Error('Audio load failed'))
      })

      // Start mouth animation
      const mouthShapes = result.mouthShapes || []
      const duration = audio.duration || 10
      if (mouthShapes.length > 0) {
        animateMouthFromData(mouthShapes, duration)
      } else {
        startTimedMouthAnimation(duration)
      }

      audio.onended = () => {
        isSpeaking.value = false
        stopMouthAnimation()
        URL.revokeObjectURL(blobUrl)
        currentAudio = null
      }

      audio.onerror = () => {
        isSpeaking.value = false
        stopMouthAnimation()
        URL.revokeObjectURL(blobUrl)
        currentAudio = null
      }

      await audio.play()
    } catch (err) {
      console.error('[TTS] Synthesis failed:', err.message)
      // Fallback to browser TTS
      fallbackBrowserTTS(text, options)
    }
  }

  function animateMouthFromData(mouthShapes, totalDuration) {
    stopMouthAnimation()

    if (!mouthShapes.length) {
      startTimedMouthAnimation(totalDuration)
      return
    }

    let idx = 0
    const interval = (totalDuration / mouthShapes.length) * 1000

    function tick() {
      if (idx >= mouthShapes.length) {
        currentMouthShape.value = 'rest'
        return
      }
      const shape = mouthShapes[idx]
      // Map API mouth shape values to our shape names
      currentMouthShape.value = mapMouthShape(shape)
      idx++
      mouthTimer = setTimeout(tick, interval)
    }

    tick()
  }

  function mapMouthShape(shape) {
    // Handle both string names and numeric values
    if (typeof shape === 'number') {
      if (shape < 0.15) return 'rest'
      if (shape < 0.35) return 'speaking-small'
      if (shape < 0.55) return 'speaking-medium'
      return 'speaking-wide'
    }
    const s = String(shape).toLowerCase()
    if (s.includes('rest') || s.includes('close')) return 'rest'
    if (s.includes('small') || s.includes('a')) return 'speaking-small'
    if (s.includes('medium') || s.includes('i') || s.includes('e')) return 'speaking-medium'
    if (s.includes('wide') || s.includes('o') || s.includes('u')) return 'speaking-wide'
    return 'rest'
  }

  function startTimedMouthAnimation(duration) {
    stopMouthAnimation()
    const shapes = ['rest', 'speaking-small', 'speaking-medium', 'speaking-wide', 'speaking-medium', 'speaking-small']
    let idx = 0
    const interval = 120

    function tick() {
      if (idx >= duration * 1000 / interval) {
        currentMouthShape.value = 'rest'
        return
      }
      currentMouthShape.value = shapes[idx % shapes.length]
      idx++
      mouthTimer = setTimeout(tick, interval)
    }

    tick()
  }

  function fallbackBrowserTTS(text, options) {
    const synth = window.speechSynthesis
    if (!synth) {
      isSpeaking.value = false
      return
    }

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'zh-CN'
    utterance.rate = options.rate ? options.rate / 50 : 1.0
    utterance.pitch = options.pitch ? options.pitch / 50 : 1.1
    utterance.volume = options.volume ? options.volume / 50 : 1.0

    const voices = synth.getVoices()
    const zhVoice = voices.find(v => v.lang.startsWith('zh-CN') || v.lang.startsWith('zh-TW'))
      || voices.find(v => v.lang.startsWith('zh'))
    if (zhVoice) utterance.voice = zhVoice

    utterance.onstart = () => {
      isSpeaking.value = true
      startTimedMouthAnimation(10) // estimate
    }

    utterance.onend = () => {
      isSpeaking.value = false
      stopMouthAnimation()
    }

    utterance.onerror = () => {
      isSpeaking.value = false
      stopMouthAnimation()
    }

    synth.speak(utterance)
  }

  function stop() {
    if (currentAudio) {
      currentAudio.pause()
      currentAudio.src = ''
      currentAudio = null
    }
    isSpeaking.value = false
    stopMouthAnimation()
  }


  /**
   * Speak text and return a promise that resolves when audio finishes.
   * Used for sequential TTS queuing.
   */
  function speakAsync(text, options = {}) {
    return new Promise((resolve, reject) => {
      if (!isEnabled.value) { resolve(); return }

      stop()
      isSpeaking.value = true

      api.synthesizeTTS(text, {
        voice: options.voice,
        speed: options.speed,
        volume: options.volume,
        pitch: options.pitch
      }).then(result => {
        if (!result.audio) {
          isSpeaking.value = false
          resolve()
          return
        }

        const audioBuf = base64ToArrayBuffer(result.audio)
        const blob = new Blob([audioBuf], { type: 'audio/mp3' })
        const blobUrl = URL.createObjectURL(blob)
        const audio = new Audio(blobUrl)
        currentAudio = audio

        // Start mouth animation
        const mouthShapes = result.mouthShapes || []
        audio.onloadedmetadata = () => {
          const duration = audio.duration || 10
          if (mouthShapes.length > 0) {
            animateMouthFromData(mouthShapes, duration)
          } else {
            startTimedMouthAnimation(duration)
          }
        }

        audio.onended = () => {
          isSpeaking.value = false
          stopMouthAnimation()
          URL.revokeObjectURL(blobUrl)
          currentAudio = null
          resolve()
        }

        audio.onerror = () => {
          isSpeaking.value = false
          stopMouthAnimation()
          URL.revokeObjectURL(blobUrl)
          currentAudio = null
          resolve()
        }

        audio.play().catch(() => {
          isSpeaking.value = false
          resolve()
        })
      }).catch(err => {
        console.error('[TTS Async] Synthesis failed:', err.message)
        isSpeaking.value = false
        fallbackBrowserTTS(text, options)
        // Estimate when browser TTS finishes
        setTimeout(resolve, Math.max(2000, text.length * 150))
      })
    })
  }

  function toggle() {
    isEnabled.value = !isEnabled.value
    if (!isEnabled.value) stop()
    return isEnabled.value
  }

  return { isSpeaking, currentMouthShape, isEnabled, speak, speakAsync, stop, toggle }
}

// ---- Helpers ----

function base64ToArrayBuffer(base64) {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}
