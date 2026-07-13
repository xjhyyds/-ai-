// Parse 灵山胜境 docx files into structured JSON for database seeding
import mammoth from 'mammoth'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, '..', '..', '20260323113204906', '示范景区公开资料包')
const outputDir = path.join(__dirname, '..', 'data', 'raw')

async function main() {
  fs.mkdirSync(outputDir, { recursive: true })

  // Parse structured dataset (table-based docx)
  const datasetPath = path.join(dataDir, '灵山胜境 景点结构化数据集.docx')
  console.log(`Parsing: ${datasetPath}`)

  const datasetResult = await mammoth.extractRawText({ path: datasetPath })
  const text = datasetResult.value
  console.log(`Extracted ${text.length} chars from dataset`)

  // Parse the structured table data
  // The docx has tables with columns: 景区名称, 景点ID, 景点名称, 具体位置, 建筑/景观参数, 核心功能, 文化内涵, 详细介绍, 游玩亮点, 演艺/开放信息, 备注
  // We need to extract rows from the tables
  const { extractSpotsFromDocx } = await import('./extractSpots.js')
  const spots = await extractSpotsFromDocx(datasetPath)

  // Write spots JSON
  const spotsPath = path.join(outputDir, 'lingshan_spots.json')
  fs.writeFileSync(spotsPath, JSON.stringify(spots, null, 2), 'utf-8')
  console.log(`Written ${spots.length} spots to ${spotsPath}`)

  // Also parse the guide document
  const guidePath = path.join(dataDir, '灵山胜境：历史、文化、景点特色与个性化游览指南.docx')
  if (fs.existsSync(guidePath)) {
    const guideResult = await mammoth.extractRawText({ path: guidePath })
    const guidePath2 = path.join(outputDir, 'lingshan_guide.txt')
    fs.writeFileSync(guidePath2, guideResult.value, 'utf-8')
    console.log(`Written guide text to ${guidePath2} (${guideResult.value.length} chars)`)
  }

  console.log('Done!')
}

// Manual extraction since the DOCX has a specific table format
// We'll parse it directly from the mammoth output which renders tables as text
async function extractSpotsManually() {
  const datasetPath = path.join(dataDir, '灵山胜境 景点结构化数据集.docx')
  const result = await mammoth.extractRawText({ path: datasetPath })
  const text = result.value

  // The text has sections separated by blank lines, with data fields
  // Each spot starts with 灵山胜境 followed by LS-XXX ID
  const spots = []
  const lines = text.split('\n').map(l => l.trim()).filter(l => l)

  // Skip header lines (dataset description)
  let dataStart = 0
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith('灵山胜境') && lines[i + 1] && lines[i + 1].startsWith('LS-')) {
      dataStart = i
      break
    }
  }

  // Collect all field names from the header rows
  const fields = [
    'scenic_area', 'spot_id', 'name', 'location', 'scale_features',
    'core_function', 'cultural_connotation', 'detailed_description',
    'highlights', 'visit_info', 'notes'
  ]

  let i = dataStart
  while (i < lines.length) {
    if (lines[i] === '灵山胜境' && lines[i + 1] && /^LS-\d+$/.test(lines[i + 1])) {
      const spot = {}
      for (let j = 0; j < fields.length && (i + j) < lines.length; j++) {
        spot[fields[j]] = lines[i + j] || ''
      }
      spots.push(spot)
      i += fields.length
    } else {
      i++
    }
  }

  return spots
}

// Since the structured data may be in actual DOCX tables (not paragraphs),
// we use mammoth with table formatting then parse
main().catch(console.error)
