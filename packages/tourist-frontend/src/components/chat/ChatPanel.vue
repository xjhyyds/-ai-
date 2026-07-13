<template>
  <div class="chat-panel">
    <div class="messages-area" ref="messagesRef">
      <template v-if="messages.length === 0">
        <div class="empty-chat">
          <div class="empty-icon">🏯</div>
          <h3>有什么可以帮您的？</h3>
          <p>您可以询问景区历史、景点特色、游览路线等问题</p>
        </div>
      </template>
      <ChatBubble
        v-for="(msg, idx) in messages"
        :key="msg.id"
        :message="msg"
        :class="{ 'is-speaking': isSpeaking && idx === messages.length - 1 && msg.role === 'assistant' }"
      />
      <div v-if="isTyping" class="typing-indicator">
        <span></span><span></span><span></span>
      </div>
    </div>
    <div class="input-area">
      <QuickQuestion @select="onQuickQuestion" />
      <div class="input-row">
        <VoiceInputButton @result="onVoiceResult" />
        <input
          v-model="inputText"
          class="chat-input"
          placeholder="输入您的问题..."
          @keydown.enter="send"
        />
        <button class="send-btn" @click="send" :disabled="!inputText.trim() || isTyping">
          <span>发送</span>
        </button>
      </div>
    </div>
  </div>
</template><script setup>
import { ref, watch, nextTick } from 'vue'
import ChatBubble from './ChatBubble.vue'
import QuickQuestion from './QuickQuestion.vue'
import VoiceInputButton from './VoiceInputButton.vue'

const props = defineProps({
  messages: { type: Array, default: () => [] },
  isTyping: { type: Boolean, default: false },
  speakingText: { type: String, default: '' },
  isSpeaking: { type: Boolean, default: false }
})
const emit = defineEmits(['send', 'voiceResult'])

const inputText = ref('')
const messagesRef = ref(null)

function send() {
  if (!inputText.value.trim() || props.isTyping) return
  emit('send', inputText.value.trim())
  inputText.value = ''
}

function onQuickQuestion(q) {
  emit('send', q)
}

function onVoiceResult(text) {
  emit('send', text)
}

watch(() => props.messages.length, async () => {
  await nextTick()
  if (messagesRef.value) {
    messagesRef.value.scrollTop = messagesRef.value.scrollHeight
  }
})
</script><style scoped>
.chat-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.messages-area {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}
.empty-chat {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--text-muted);
}
.empty-icon { font-size: 64px; margin-bottom: 16px; }
.empty-chat h3 { font-size: 20px; margin-bottom: 8px; color: var(--text); }
.input-area {
  border-top: 1px solid var(--border);
  padding: 12px 20px 16px;
}
.input-row {
  display: flex;
  gap: 10px;
  align-items: center;
}
.chat-input {
  flex: 1;
  padding: 10px 16px;
  font-size: 15px;
}
.send-btn {
  padding: 10px 20px;
  background: var(--primary-dark);
  color: #fff;
  font-weight: 600;
}
.send-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.send-btn:not(:disabled):hover { background: var(--primary); }

.typing-indicator {
  display: flex;
  gap: 4px;
  padding: 8px 16px;
}
.typing-indicator span {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--primary);
  animation: typing 1.4s infinite;
}
.typing-indicator span:nth-child(2) { animation-delay: 0.2s; }
.typing-indicator span:nth-child(3) { animation-delay: 0.4s; }
@keyframes typing {
  0%, 60%, 100% { opacity: 0.3; transform: scale(0.8); }
  30% { opacity: 1; transform: scale(1); }
}
</style>