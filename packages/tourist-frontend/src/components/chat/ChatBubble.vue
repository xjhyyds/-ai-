<template>
  <div class="bubble" :class="message.role">
    <div class="bubble-avatar">
      <span v-if="message.role === 'assistant'">🧑‍💼</span>
      <span v-else>👤</span>
    </div>
    <div class="bubble-content">
      <div class="bubble-text">{{ message.content }}</div>
      <div class="bubble-time">{{ formatTime(message.timestamp) }}</div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({ message: Object })

function formatTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}
</script>

<style scoped>
.bubble {
  display: flex;
  gap: 12px;
  padding: 8px 0;
  animation: slideIn 0.3s ease;
}
.bubble.user { flex-direction: row-reverse; }
.bubble.assistant { flex-direction: row; }
.bubble-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--bg-dark);
  border: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 20px;
}
.bubble.assistant .bubble-avatar { border-color: var(--primary); }
.bubble-content { max-width: 75%; }
.bubble-text {
  padding: 12px 16px;
  border-radius: 12px;
  font-size: 15px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
}
.bubble.assistant .bubble-text {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 4px 12px 12px 12px;
}
.bubble.user .bubble-text {
  background: linear-gradient(135deg, var(--primary-dark), var(--primary));
  color: #fff;
  border-radius: 12px 4px 12px 12px;
}
.bubble-time {
  font-size: 12px;
  color: var(--text-muted);
  margin-top: 4px;
  padding: 0 4px;
}
.bubble.user .bubble-time { text-align: right; }
@keyframes slideIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
.bubble.assistant.is-speaking .bubble-text {
  border-color: var(--primary) !important;
  box-shadow: 0 0 12px rgba(201,169,110,0.25);
  animation: speakPulse 1.5s ease-in-out infinite;
}
@keyframes speakPulse {
  0%, 100% { box-shadow: 0 0 8px rgba(201,169,110,0.15); }
  50% { box-shadow: 0 0 20px rgba(201,169,110,0.4); }
}
</style>
