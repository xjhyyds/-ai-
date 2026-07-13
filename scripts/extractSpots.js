// Extract structured scenic spot data from the 灵山胜境 docx file
// The docx contains tables that mammoth renders with special formatting
import mammoth from 'mammoth'

export async function extractSpotsFromDocx(filePath) {
  // Use mammoth with custom options to preserve table structure
  const result = await mammoth.convertToHtml({ path: filePath })
  const html = result.value

  // Parse tables from HTML
  // The document has two sub-tables: one for 灵山胜境, one for 拈花湾禅意小镇
  const spots = []
  const tableRegex = /<table[^>]*>([\s\S]*?)<\/table>/gi
  let tableMatch

  while ((tableMatch = tableRegex.exec(html)) !== null) {
    const tableHtml = tableMatch[1]
    const rows = tableHtml.match(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)
    if (!rows || rows.length < 2) continue

    // Skip header row (first row)
    for (let r = 1; r < rows.length; r++) {
      const cells = rows[r].match(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)
      if (!cells || cells.length < 10) continue

      const values = cells.map(c => c.replace(/<[^>]+>/g, '').trim())
      // Expected columns: 景区名称, 景点ID, 景点名称, 具体位置, 建筑/景观参数, 核心功能, 文化内涵, 详细介绍, 游玩亮点, 演艺/开放信息, 备注
      if (values[1] && /^LS-/.test(values[1])) {
        const spot = {
          spot_id: values[1],
          scenic_area: values[0],
          name: values[2],
          location: values[3] || '',
          scale_features: values[4] || '',
          core_function: values[5] || '',
          cultural_connotation: values[6] || '',
          detailed_description: values[7] || '',
          highlights: values[8] || '',
          visit_info: values[9] || '',
          notes: values[10] || ''
        }
        spots.push(spot)
      }
      // Also handle NH-XXX for 拈花湾
      if (values[1] && /^NH-/.test(values[1])) {
        const spot = {
          spot_id: values[1],
          scenic_area: values[0],
          name: values[2],
          location: values[3] || '',
          scale_features: values[4] || '',
          core_function: values[5] || '',
          cultural_connotation: values[6] || '',
          detailed_description: values[7] || '',
          highlights: values[8] || '',
          visit_info: values[9] || '',
          notes: values[10] || ''
        }
        spots.push(spot)
      }
    }
  }

  // If table parsing didn't work, try raw text extraction
  if (spots.length === 0) {
    console.log('HTML table parsing found 0 spots, trying raw text extraction...')
    const rawResult = await mammoth.extractRawText({ path: filePath })
    const text = rawResult.value
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0)

    const fields = [
      'scenic_area', 'spot_id', 'name', 'location', 'scale_features',
      'core_function', 'cultural_connotation', 'detailed_description',
      'highlights', 'visit_info', 'notes'
    ]

    let i = 0
    // Find first data row
    while (i < lines.length) {
      if (lines[i] === '灵山胜境' && i + 1 < lines.length && /^LS-\d+$/.test(lines[i + 1])) {
        break
      }
      i++
    }

    while (i < lines.length) {
      // Skip sub-table headers
      if (lines[i].includes('子表') || lines[i].includes('字段规范') || lines[i].includes('数据集说明')) {
        i++
        continue
      }

      if ((lines[i] === '灵山胜境' || lines[i] === '拈花湾禅意小镇') && i + 1 < lines.length && /^(LS|NH)-\d+$/.test(lines[i + 1])) {
        const spot = {}
        for (let j = 0; j < fields.length && (i + j) < lines.length; j++) {
          spot[fields[j]] = (lines[i + j] || '').trim()
        }
        // Clean up: remove field headers that might have been captured as data
        if (spot.spot_id && spot.spot_id !== '景点ID') {
          spots.push(spot)
        }
        i += fields.length
      } else {
        i++
      }
    }
  }

  console.log(`Extracted ${spots.length} spots total`)
  return spots
}
