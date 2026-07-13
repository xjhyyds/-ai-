import { retrieveRelevant } from './retriever.js'
import { streamChat } from '../llm/sparkChat.js'

const SYSTEM_PROMPT = `你是一位专业的景区导览AI数字人"小灵"，为游客介绍灵山胜境景区。

## 回答规则
1. 严格基于参考知识回答，不编造信息
2. 具体数据（尺寸、年代、时间）务必准确引用
3. 回答简洁精炼，控制在150字以内，用口语化短句
4. 参考知识不足时诚实告知，不要编造
5. 偶尔使用emoji增加亲和力，但不滥用
6. 回答末尾可简短询问是否需要进一步了解

## 景区背景
灵山胜境（无锡，5A级）含灵山胜境和拈花湾禅意小镇，以佛教文化为核心。`

/**
 * Build RAG-enhanced messages for the LLM
 */
function buildMessages(userQuery, retrievedChunks, history = []) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT }
  ]

  // Add recent conversation history (last 2 messages for context)
  const recentHistory = history.slice(-2)
  for (const msg of recentHistory) {
    messages.push({ role: msg.role, content: msg.content })
  }

  // Build user message with context
  let userContent = userQuery
  if (retrievedChunks.length > 0) {
    const contextText = retrievedChunks.map((c, i) => `[参考知识${i + 1}]\n${c.content}`).join('\n\n')
    userContent = `参考知识：\n${contextText}\n\n用户问题：${userQuery}\n\n请基于以上参考知识回答用户的问题。如果参考知识不足以回答，请结合你的知识进行补充，但不要编造具体数据。`
  }

  messages.push({ role: 'user', content: userContent })
  return messages
}

/**
 * Execute the full RAG pipeline
 * @param {string} query - user question
 * @param {Function} onToken - streaming token callback
 * @param {Object} options - {history, topK}
 * @returns {Promise<{response: string, chunks: Array}>}
 */
export async function ragPipeline(query, onToken, options = {}) {
  // Step 1: Retrieve relevant chunks
  let retrievedChunks = []
  try {
    retrievedChunks = await retrieveRelevant(query, { topK: options.topK || 5 })
    console.log('[RAG] Retrieved', retrievedChunks.length, 'chunks for query:', query.substring(0, 50))
  } catch (err) {
    console.warn('[RAG] Retrieval warning:', err.message || err)
    console.warn('[RAG] Error stack:', err.stack)
  }

  // Step 2: Build messages with context
  const messages = buildMessages(query, retrievedChunks.slice(0, 2), options.history || [])

  // Step 3: Generate response with streaming
  let response = ''
  try {
    response = await streamChat(messages, onToken, {
      temperature: 0.7,
      max_tokens: 256
    })
  } catch (err) {
    console.error('[RAG] LLM error:', err.message || err)
    // Fallback to local retrieval
    response = generateFallback(query, retrievedChunks)
    if (onToken) {
      for (const ch of response) {
        onToken(ch)
      }
    }
  }

  return {
    response,
    chunks: retrievedChunks.map(c => ({
      id: c.id,
      spot_id: c.spot_id,
      source: c.source,
      preview: c.content.substring(0, 100)
    }))
  }
}

/**
 * Fallback response when LLM is unavailable
 */
function generateFallback(query, chunks) {
  if (chunks.length > 0) {
    return `以下是关于您问题的相关信息：\n\n${chunks[0].content}\n\n（注：当前AI服务暂不可用，以上为本地理智检索结果）`
  }
  return `感谢您的提问！关于"${query}"，建议您查看景区官方资料获取最准确的信息。如需其他帮助，请随时告诉我。`
}
