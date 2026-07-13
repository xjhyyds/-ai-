// Parse 灵山胜境 docx files into structured JSON for database seeding
import mammoth from 'mammoth'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.join(__dirname, '..', '..', '..', '..', '20260323113204906', '示范景区公开资料包')
const outputDir = path.join(__dirname, '..', '..', '..', 'data', 'raw')

async function extractSpotsFromDocx(filePath) {
  const result = await mammoth.convertToHtml({ path: filePath })
  const html = result.value
  const spots = []

  // Parse HTML tables - each row is a scenic spot
  const tableRegex = /<table[^>]*>([\s\S]*?)<\/table>/gi
  let tableMatch

  while ((tableMatch = tableRegex.exec(html)) !== null) {
    const tableHtml = tableMatch[1]
    const rows = tableHtml.match(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)
    if (!rows || rows.length < 2) continue

    for (let r = 1; r < rows.length; r++) {
      const cells = rows[r].match(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]/gi)
      if (!cells || cells.length < 10) continue

      const values = cells.map(c => c.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').trim())

      const spotId = values[1] || ''
      if (/^(LS|NH)-\d+$/.test(spotId)) {
        spots.push({
          spot_id: spotId,
          scenic_area: values[0] || '',
          name: values[2] || '',
          location: values[3] || '',
          scale_features: values[4] || '',
          core_function: values[5] || '',
          cultural_connotation: values[6] || '',
          detailed_description: values[7] || '',
          highlights: values[8] || '',
          visit_info: values[9] || '',
          notes: values[10] || ''
        })
      }
    }
  }

  // Fallback: try raw text extraction if no tables found
  if (spots.length === 0) {
    console.log('HTML table parsing found 0 spots, trying raw text extraction...')
    const rawResult = await mammoth.extractRawText({ path: filePath })
    const lines = rawResult.value.split('\n').map(l => l.trim()).filter(l => l.length > 0)

    const fields = ['scenic_area', 'spot_id', 'name', 'location', 'scale_features', 'core_function', 'cultural_connotation', 'detailed_description', 'highlights', 'visit_info', 'notes']

    let i = 0
    while (i < lines.length) {
      if ((lines[i] === '灵山胜境' || lines[i] === '拈花湾禅意小镇') && i + 1 < lines.length && /^(LS|NH)-\d+$/.test(lines[i + 1])) {
        const spot = {}
        for (let j = 0; j < fields.length && (i + j) < lines.length; j++) {
          spot[fields[j]] = lines[i + j]
        }
        if (!['景点ID', '子表', '字段', '数据'].includes(spot.spot_id)) {
          spots.push(spot)
        }
        i += fields.length
      } else {
        i++
      }
    }
  }

  return spots
}

async function main() {
  fs.mkdirSync(outputDir, { recursive: true })

  const datasetPath = path.join(dataDir, '灵山胜境 景点结构化数据集.docx')
  console.log(`Parsing: ${datasetPath}`)

  const spots = await extractSpotsFromDocx(datasetPath)
  console.log(`Extracted ${spots.length} spots`)

  if (spots.length > 0) {
    const spotsPath = path.join(outputDir, 'lingshan_spots.json')
    fs.writeFileSync(spotsPath, JSON.stringify(spots, null, 2), 'utf-8')
    console.log(`Written to ${spotsPath}`)
  } else {
    console.log('ERROR: No spots extracted!')
  }

  // Also extract the guide document as plain text
  const guidePath = path.join(dataDir, '灵山胜境：历史、文化、景点特色与个性化游览指南.docx')
  if (fs.existsSync(guidePath)) {
    console.log(`Parsing guide: ${guidePath}`)
    const guideResult = await mammoth.extractRawText({ path: guidePath })
    const guideOutPath = path.join(outputDir, 'lingshan_guide.txt')
    fs.writeFileSync(guideOutPath, guideResult.value, 'utf-8')
    console.log(`Written guide text to ${guideOutPath} (${guideResult.value.length} chars)`)
  }

  console.log('Done!')
}

main().catch(console.error)
