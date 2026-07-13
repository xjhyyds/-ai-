<template>
  <div class="voice-input-wrapper">
    <button
      class="voice-btn"
      :class="{ listening, unsupported: !isSupported }"
      :disabled="!isSupported"
      @click="toggleListening"
      :title="isSupported ? (listening ? '点击停止录音' : '语音输入') : '您的浏览器不支持语音识别，请使用Chrome/Edge浏览器或切换为文字输入'"
    >
      <span v-if="!isSupported">🚫</span>
      <span v-else-if="!listening">🎤</span>
      <span v-else class="pulse">🔴</span>
    </button>
    <span v-if="!isSupported" class="voice-tip">请使用Chrome浏览器</span>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const emit = defineEmits(['result'])
const listening = ref(false)
const isSupported = ref(true)
let recognition = null

onMounted(() => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  isSupported.value = !!SpeechRecognition
})

function toggleListening() {
  if (listening.value) {
    stopListening()
    return
  }
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SpeechRecognition) return

  recognition = new SpeechRecognition()
  recognition.lang = 'zh-CN'
  recognition.interimResults = true
  recognition.continuous = false

  recognition.onresult = (event) => {
    const text = event.results[0][0].transcript
    if (event.results[0].isFinal) {
      emit('result', text)
      stopListening()
    }
  }
  recognition.onerror = (e) => {
    console.warn('Speech recognition error:', e.error)
    stopListening()
  }
  recognition.onend = () => stopListening()

  listening.value = true
  recognition.start()
}

function stopListening() {
  listening.value = false
  if (recognition) {
    try { recognition.stop() } catch {}
    recognition = null
  }
}
</script>

<style scoped>
.voice-input-wrapper { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
.voice-btn {
  width: 42px; height: 42px; border-radius: 50%;
  background: var(--bg-card); border: 1px solid var(--border);
  font-size: 18px; display: flex; align-items: center; justify-content: center;
  transition: all 0.2s; cursor: pointer;
}
.voice-btn:hover:not(:disabled) { border-color: var(--primary); }
.voice-btn.listening { border-color: var(--accent); background: rgba(212,68,62,0.1); }
.voice-btn.unsupported { opacity: 0.4; cursor: not-allowed; }
.voice-tip { font-size: 11px; color: var(--text-muted); white-space: nowrap; }
.pulse { animation: pulse 1s infinite; }
@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
</style>
