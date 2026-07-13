import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { getDb, saveDb } from '../../db/index.js'
import { parseDocument } from './documentParser.js'
import { splitText, estimateTokens } from './textSplitter.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * Index a knowledge document into chunks for RAG retrieval
 */
export async function indexDocument(docId) {
  const db = await getDb()

  const docStmt = db.prepare('SELECT * FROM knowledge_docs WHERE id = ?')
  docStmt.bind([docId])
  if (!docStmt.step()) {
    docStmt.free()
    throw new Error(`Document ${docId} not found`)
  }
  const docData = docStmt.getAsObject()
  docStmt.free()

  // Update status
  db.run('UPDATE knowledge_docs SET status = ? WHERE id = ?', ['processing', docId])
  saveDb()

  try {
    // Find the uploaded file
    const filePath = findFile(docData)

    // Parse the document
    const text = await parseDocument(filePath)

    // Split into chunks
    const chunks = splitText(text, 500, 50)

    // Delete old chunks
    db.run('DELETE FROM knowledge_chunks WHERE doc_id = ?', [docId])

    // Insert new chunks
    const insert = db.prepare(
      'INSERT INTO knowledge_chunks (doc_id, chunk_index, content, token_count) VALUES (?, ?, ?, ?)'
    )
    for (let i = 0; i < chunks.length; i++) {
      insert.run([docId, i, chunks[i], estimateTokens(chunks[i])])
    }
    insert.free()

    // Update status
    db.run("UPDATE knowledge_docs SET status = ?, updated_at = datetime('now') WHERE id = ?", ['completed', docId])
    saveDb()

    return { docId, chunkCount: chunks.length }
  } catch (err) {
    db.run('UPDATE knowledge_docs SET status = ? WHERE id = ?', ['error', docId])
    saveDb()
    throw err
  }
}

function findFile(doc) {
  const rawDir = path.join(__dirname, '..', '..', '..', '..', 'data', 'raw')
  if (!fs.existsSync(rawDir)) {
    throw new Error('data/raw/ directory not found')
  }
  const files = fs.readdirSync(rawDir)
  for (const f of files) {
    if (f === doc.original_name) return path.join(rawDir, f)
    // Also check if filename contains the original_name
    if (doc.original_name && f.includes(path.parse(doc.original_name).name)) {
      return path.join(rawDir, f)
    }
  }
  // Fallback: most recently added file matching extension
  const ext = doc.file_type || '.docx'
  const matching = files
    .filter(f => f.endsWith(ext))
    .map(f => ({ name: f, time: fs.statSync(path.join(rawDir, f)).mtimeMs }))
    .sort((a, b) => b.time - a.time)
  if (matching.length > 0) return path.join(rawDir, matching[0].name)
  throw new Error(`File not found for doc: ${doc.original_name || doc.title}`)
}

/**
 * Index the guide text file into the knowledge base on startup
 */
export async function indexLingshanGuide() {
  const guidePath = path.join(__dirname, '..', '..', '..', '..', 'data', 'raw', 'lingshan_guide.txt')
  if (!fs.existsSync(guidePath)) {
    console.log('[Indexer] No guide text found, skipping')
    return
  }

  const db = await getDb()

  // Check if already indexed
  const checkStmt = db.prepare("SELECT COUNT(*) as c FROM knowledge_chunks WHERE content LIKE '%灵山胜境%'")
  checkStmt.step()
  const count = checkStmt.getAsObject().c
  checkStmt.free()
  if (count > 0) {
    console.log(`[Indexer] ${count} guide chunks already indexed`)
    return
  }

  console.log('[Indexer] Indexing lingshan guide text...')
  const text = fs.readFileSync(guidePath, 'utf-8')

  // Create a knowledge doc for the guide
  db.run("INSERT INTO knowledge_docs (title, file_type, original_name, status, created_at, updated_at) VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))",
    ['灵山胜境导览指南', '.txt', 'lingshan_guide.txt', 'processing'])

  const idStmt = db.prepare('SELECT last_insert_rowid() as id')
  idStmt.step()
  const docId = idStmt.getAsObject().id
  idStmt.free()

  // Chunk and insert
  const chunks = splitText(text, 500, 50)
  const insert = db.prepare('INSERT INTO knowledge_chunks (doc_id, chunk_index, content, token_count) VALUES (?, ?, ?, ?)')
  for (let i = 0; i < chunks.length; i++) {
    insert.run([docId, i, chunks[i], estimateTokens(chunks[i])])
  }
  insert.free()

  db.run("UPDATE knowledge_docs SET status = ? WHERE id = ?", ['completed', docId])
  saveDb()
  console.log(`[Indexer] Indexed ${chunks.length} chunks from guide text`)
}
