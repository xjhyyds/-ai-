/**
 * Chinese-aware text splitter
 * Splits text into overlapping chunks optimized for Chinese NLP
 */

const DEFAULT_CHUNK_SIZE = 500   // characters
const DEFAULT_OVERLAP = 50       // characters
const SEPARATORS = ['\n\n', '\n', '。', '！', '？', '；', '.', '!', '?', ';', ' ']

/**
 * Split Chinese text into overlapping chunks
 */
export function splitText(text, chunkSize = DEFAULT_CHUNK_SIZE, overlap = DEFAULT_OVERLAP) {
  if (!text || text.trim().length === 0) return []

  const cleaned = text.replace(/\r\n/g, '\n').replace(/\t/g, ' ').trim()
  const chunks = []

  // First split by natural separators
  const sections = splitBySeparators(cleaned, SEPARATORS)

  // Then merge into sized chunks with overlap
  let currentChunk = ''
  for (const section of sections) {
    if (currentChunk.length + section.length <= chunkSize) {
      currentChunk += (currentChunk ? '\n' : '') + section
    } else {
      if (currentChunk.trim()) {
        chunks.push(currentChunk.trim())
      }
      // Start new chunk with overlap context
      if (currentChunk.length > overlap) {
        const overlapText = currentChunk.slice(-overlap)
        currentChunk = overlapText + '\n' + section
      } else {
        currentChunk = section
      }
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim())
  }

  // For short texts, ensure at least one chunk
  if (chunks.length === 0) {
    chunks.push(cleaned)
  }

  return chunks.filter(c => c.length > 10)
}

function splitBySeparators(text, separators) {
  let parts = [text]
  for (const sep of separators) {
    const newParts = []
    for (const part of parts) {
      const split = part.split(sep)
      for (const s of split) {
        const trimmed = s.trim()
        if (trimmed) newParts.push(trimmed)
      }
    }
    parts = newParts
  }
  return parts
}

/**
 * Estimate token count for Chinese text (rough: 1 char ≈ 1-2 tokens)
 */
export function estimateTokens(text) {
  let count = 0
  for (const ch of text) {
    if (/[一-鿿]/.test(ch)) count += 2   // CJK chars ~ 2 tokens
    else if (/\s/.test(ch)) count += 0            // whitespace
    else count += 1
  }
  return Math.max(1, count)
}
