import { defineStore } from 'pinia'
import { ref } from 'vue'
import { chatStream, api } from '../services/api.js'

export const useChatStore = defineStore('chat', () => {
  const messages = ref([])
  const sessions = ref([])
  const currentSessionId = ref(null)
  const isTyping = ref(false)

  function addMessage(role, content) {
    messages.value.push({ role, content, id: Date.now(), timestamp: new Date().toISOString() })
  }

  async function sendMessage(text, inputType = 'text') {
    addMessage('user', text)
    isTyping.value = true

    const msgIdx = messages.value.length
    messages.value.push({ role: 'assistant', content: '', id: Date.now() + 1, timestamp: new Date().toISOString() })

    try {
      const response = await chatStream(text, currentSessionId.value, inputType)
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))
              if (data.error) {
                messages.value[msgIdx].content = data.error
              } else if (data.token) {
                messages.value[msgIdx].content += data.token
              }
              if (data.done && data.sessionId) {
                currentSessionId.value = data.sessionId
              }
            } catch {}
          }
        }
      }
    } catch (err) {
      messages.value[msgIdx].content = '抱歉，回复生成失败，请重试。'
    }

    isTyping.value = false
    return messages.value[msgIdx].content
  }

  async function loadSessions() {
    try {
      const data = await api.getSessions()
      sessions.value = data.sessions
    } catch {}
  }

  async function loadSession(id) {
    try {
      const data = await api.getSession(id)
      messages.value = data.messages.map(m => ({
        ...m,
        id: m.id || Date.now(),
        timestamp: m.created_at
      }))
      currentSessionId.value = id
    } catch {}
  }

  function newSession() {
    messages.value = [{ role: 'assistant', content: '您好！我是您的专属导览数字人小灵，请问有什么可以帮您的？', id: Date.now(), timestamp: new Date().toISOString() }]
    currentSessionId.value = null
  }

  function clearMessages() {
    messages.value = []
  }

  return { messages, sessions, currentSessionId, isTyping, sendMessage, loadSessions, loadSession, newSession, clearMessages, addMessage }
})
