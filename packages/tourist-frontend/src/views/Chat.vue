﻿﻿﻿﻿<template>
  <div class="chat-page">
    <aside class="chat-sidebar">
      <button class="new-chat-btn" @click="handleNewSession">+ 新对话</button>
      <div class="session-list">
        <div v-for="s in chatStore.sessions" :key="s.id" class="session-item"
          :class="{ active: s.id === chatStore.currentSessionId }" @click="handleSelectSession(s.id)">
          <span class="session-title">{{ s.title }}</span>
          <span class="session-delete" @click.stop="handleDeleteSession(s.id)">×</span>
        </div>
      </div>
    </aside>
    <div class="chat-main">
      <div class="digital-human-side">
        <div class="human-bg">
          <div class="bg-circle c1"></div>
          <div class="bg-circle c2"></div>
          <div class="bg-circle c3"></div>
        </div>
        <div class="human-wrapper">
          <DigitalHuman :state="humanState" :mouth-shape="currentMouthShape" :animation-style="animStyle" />
        </div>
        <div class="human-controls">
          <span class="state-tag" :class="humanState">{{ stateLabel }}</span>
          <select v-model="animStyle" class="style-switcher" title="切换动画风格">
            <option value="playful">俏皮</option>
            <option value="gentle">温婉</option>
            <option value="classical">古风</option>
          </select>
          <button class="tts-toggle" :class="{ active: ttsEnabled }" @click="toggleTts" :title="ttsEnabled ? '关闭语音' : '开启语音'">
            {{ ttsEnabled ? '🔊' : '🔇' }}
          </button>
        </div>
      </div>
      <div class="chat-panel-side">
        <ChatPanel :messages="chatStore.messages" :isTyping="chatStore.isTyping"
          :speakingText="currentSpeechText" :isSpeaking="isSpeaking" @send="handleSend" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useChatStore } from '../stores/chat.js'
import { useSpeechSynthesis } from '../composables/useSpeechSynthesis.js'
import ChatPanel from '../components/chat/ChatPanel.vue'
import DigitalHuman from '../components/digitalHuman/DigitalHuman.vue'

const route = useRoute()
const router = useRouter()
const chatStore = useChatStore()
const humanState = ref('idle')
const animStyle = ref('playful')
const { isSpeaking, isEnabled: ttsEnabled, speakAsync, stop: stopTts, toggle: toggleTts, currentMouthShape } = useSpeechSynthesis()

const currentSpeechText = ref('')

const stateLabel = computed(() => {
  const map = { idle: '小灵在线', thinking: '思考中...', listening: '正在听...', speaking: '正在播报', happy: '开心', surprised: '惊讶', confused: '困惑', greeting: '欢迎光临' }
  return map[humanState.value] || humanState.value
})



onMounted(async () => {
  await chatStore.loadSessions()
  if (route.params.sessionId) {
    await chatStore.loadSession(route.params.sessionId)
  } else if (chatStore.messages.length === 0) {
    chatStore.newSession()
  }
  if (route.query.q) {
    await handleSend(route.query.q)
    router.replace({ path: '/chat', query: {} })
  }
})


async function handleSend(text) {
  humanState.value = 'speaking'
  stopTts()
  currentSpeechText.value = ''

  const msgPromise = chatStore.sendMessage(text).catch(err => {
    console.error('[Chat] sendMessage failed:', err)
    humanState.value = 'idle'
  })

  const responseText = await msgPromise

  if (responseText && responseText.trim() && ttsEnabled) {
    currentSpeechText.value = responseText
    try {
      await speakAsync(responseText)
    } catch (e) {
      console.error('[Chat] TTS error:', e)
    }
    currentSpeechText.value = ''
  }
  humanState.value = 'idle'
}

async function handleNewSession() { chatStore.newSession() }

async function handleSelectSession(id) { await chatStore.loadSession(id) }

async function handleDeleteSession(id) {
  await chatStore.api?.deleteSession(id)
  if (chatStore.currentSessionId === id) chatStore.newSession()
  await chatStore.loadSessions()
}
</script>

<style scoped>
.chat-page { display: flex; height: calc(100vh - 64px); }
.chat-sidebar { width: 260px; border-right: 1px solid var(--border); background: var(--bg-card); display: flex; flex-direction: column; overflow-y: auto; flex-shrink: 0; }
.new-chat-btn { margin: 16px; padding: 10px; background: var(--primary-dark); color: #fff; font-weight: 600; font-size: 14px; }
.new-chat-btn:hover { background: var(--primary); }
.session-list { flex: 1; overflow-y: auto; }
.session-item { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; cursor: pointer; border-bottom: 1px solid var(--border); transition: background 0.2s; }
.session-item:hover, .session-item.active { background: var(--bg-card-hover); }
.session-title { font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }
.session-delete { color: var(--text-muted); cursor: pointer; padding: 2px 8px; font-size: 18px; }
.session-delete:hover { color: var(--accent); }
.chat-main { flex: 1; display: flex; overflow: hidden; }
.digital-human-side { width: 420px; border-right: 1px solid rgba(201,169,110,0.08); background: radial-gradient(ellipse at center, rgba(201,169,110,0.04) 0%, transparent 70%), var(--bg-dark); display: flex; flex-direction: column; align-items: center; justify-content: center; flex-shrink: 0; position: relative; overflow: hidden; }
.human-bg { position: absolute; inset: 0; pointer-events: none; }
.bg-circle { position: absolute; border-radius: 50%; border: 1px solid rgba(201,169,110,0.06); }
.c1 { width: 280px; height: 280px; top: 20%; left: 50%; transform: translate(-50%, -50%); }
.c2 { width: 220px; height: 220px; top: 48%; left: 50%; transform: translate(-50%, -50%); animation: circlePulse 4s ease-in-out infinite; }
.c3 { width: 160px; height: 160px; top: 44%; left: 50%; transform: translate(-50%, -50%); animation: circlePulse 4s ease-in-out 1s infinite; }
@keyframes circlePulse { 0%, 100% { opacity: 0.3; transform: translate(-50%, -50%) scale(1); } 50% { opacity: 0.8; transform: translate(-50%, -50%) scale(1.1); } }
.human-wrapper { position: relative; z-index: 1; }
.human-controls { position: absolute; bottom: 20px; display: flex; align-items: center; gap: 12px; z-index: 2; }
.state-tag { padding: 4px 14px; background: rgba(201,169,110,0.08); border: 1px solid rgba(201,169,110,0.2); border-radius: 16px; font-size: 12px; color: var(--primary-light); }
.state-tag.thinking { animation: tagPulse 1s ease-in-out infinite; }
.state-tag.speaking { background: rgba(82,196,26,0.1); border-color: rgba(82,196,26,0.3); color: var(--success); }
@keyframes tagPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
.tts-toggle { width: 36px; height: 36px; border-radius: 50%; background: var(--bg-card); border: 1px solid rgba(255,255,255,0.1); font-size: 16px; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
.tts-toggle.active { border-color: var(--primary); background: rgba(201,169,110,0.15); }
.tts-toggle:hover { border-color: var(--primary); }
.chat-panel-side { flex: 1; display: flex; flex-direction: column; min-width: 0; }
@media (max-width: 1024px) { .digital-human-side { display: none; } }
@media (max-width: 768px) { .chat-sidebar { display: none; } }
.style-switcher { padding: 4px 10px; background: var(--bg-card); border: 1px solid var(--border); border-radius: 14px; font-size: 12px; color: var(--text-primary); cursor: pointer; }
.style-switcher:focus { outline: none; border-color: var(--primary); }
</style>