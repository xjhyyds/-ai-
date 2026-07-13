import { getDb } from './db/index.js'
import { seedDb } from './db/seed.js'
import { indexLingshanGuide } from './services/rag/indexer.js'
import { createApp } from './app.js'
import config from './config.js'

async function main() {
  // Initialize database
  await getDb()
  console.log('[Server] Database initialized')

  // Run seed data
  try {
    await seedDb()
  } catch (err) {
    console.warn('[Server] Seed warning:', err?.message || err)
  }

  // Index guide text into knowledge base for RAG
  try {
    await indexLingshanGuide()
  } catch (err) {
    console.warn('[Server] Indexer warning:', err?.message || err)
  }

  // Start server
  const app = createApp()
  app.listen(config.port, () => {
    console.log(`[Server] Running on http://localhost:${config.port}`)
  })
}

main().catch(console.error)
