import mammoth from 'mammoth'
import XLSX from 'xlsx'
import fs from 'fs'
import path from 'path'

/**
 * Parse documents into plain text for indexing
 */
export async function parseDocument(filePath) {
  const ext = path.extname(filePath).toLowerCase()
  let text = ''

  switch (ext) {
    case '.docx':
      text = await parseDocx(filePath)
      break
    case '.txt':
    case '.md':
      text = await parseText(filePath)
      break
    case '.pdf':
      throw new Error('PDF parsing requires pdf-parse package')
    case '.xlsx':
      text = parseXlsx(filePath)
      break
    default:
      throw new Error(`Unsupported file type: ${ext}`)
  }

  return text
}

async function parseDocx(filePath) {
  const result = await mammoth.extractRawText({ path: filePath })
  return result.value
}

async function parseText(filePath) {
  return fs.readFileSync(filePath, 'utf-8')
}

/**
 * Parse .xlsx files - convert each sheet to readable text
 */
function parseXlsx(filePath) {
  const workbook = XLSX.readFile(filePath)
  const sheetNames = workbook.SheetNames
  const results = []

  for (const name of sheetNames) {
    const sheet = workbook.Sheets[name]
    // Convert to CSV-like text
    const csv = XLSX.utils.sheet_to_csv(sheet, { blankrows: false })
    if (csv.trim()) {
      results.push(`【Sheet: ${name}】\n${csv}`)
    }
  }

  return results.join('\n\n')
}
