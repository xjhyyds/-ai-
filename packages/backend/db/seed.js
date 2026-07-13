import { getDb, saveDb } from './index.js'

export async function seedDb() {
  const db = await getDb()

  // Check if already seeded
  const stmt = db.prepare('SELECT COUNT(*) as c FROM spots')
  stmt.step()
  const count = stmt.getAsObject().c
  stmt.free()
  if (count > 0) {
    console.log(`[Seed] Database already has ${count} spots, skipping`)
    return
  }

  console.log('[Seed] Starting database seeding...')

  // Read parsed JSON data
  const fs = await import('fs')
  const path = await import('path')
  const { fileURLToPath } = await import('url')
  const __dirname = path.dirname(fileURLToPath(import.meta.url))
  const dataPath = path.join(__dirname, '..', '..', '..', 'data', 'raw', 'lingshan_spots.json')

  if (fs.existsSync(dataPath)) {
    const spots = JSON.parse(fs.readFileSync(dataPath, 'utf-8'))
    const insert = db.prepare(`
      INSERT OR REPLACE INTO spots (spot_id, scenic_area, name, location, scale_features, core_function, cultural_connotation, detailed_description, highlights, visit_info, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    for (const s of spots) {
      insert.run([
        s.spot_id || null, s.scenic_area || null, s.name || null, s.location || null, s.scale_features || null,
        s.core_function || null, s.cultural_connotation || null, s.detailed_description || null,
        s.highlights || null, s.visit_info || null, s.notes || null
      ])
    }
    insert.free()
    console.log(`[Seed] Inserted ${spots.length} spots`)
  } else {
    console.log(`[Seed] No spots data found at ${dataPath}, skipping spot seeding`)
  }

  // Seed avatar config
  const avatarStmt = db.prepare('INSERT OR REPLACE INTO avatar_config (config_key, config_value) VALUES (?, ?)')
  avatarStmt.run(['appearance', JSON.stringify({ skinTone: '#FFE0BD', outfit: 'traditional', outfitColor: '#8B0000', hairStyle: 'classic', hairColor: '#2C1810', accessories: ['hairpin'] })])
  avatarStmt.run(['voice', JSON.stringify({ rate: 1.0, pitch: 1.1, volume: 1.0, voiceName: 'zh-CN-XiaoxiaoNeural' })])
  avatarStmt.run(['personality', JSON.stringify({ name: '小灵', greeting: '您好！我是您的专属导览数字人小灵，很高兴为您介绍灵山胜境的美景与文化！', traits: ['热情', '专业', '耐心', '活泼'], speakingStyle: '热情亲切，娓娓道来' })])
  avatarStmt.free()

  // Seed tour routes
  const routes = [
    { name: '佛文化深度之旅', type: 'history', duration_hours: 4, description: '深入探索灵山佛教文化，从大照壁到灵山大佛，完整感受佛教艺术与禅意。', spot_ids: JSON.stringify(['LS-001', 'LS-002', 'LS-003', 'LS-004', 'LS-007', 'LS-008', 'LS-006']) },
    { name: '禅意自然漫步', type: 'nature', duration_hours: 3, description: '漫步菩提大道，感受自然与禅意的融合，欣赏九龙灌浴的动态艺术。', spot_ids: JSON.stringify(['LS-001', 'LS-002', 'LS-005', 'LS-006']) },
    { name: '经典全景游览', type: 'complete', duration_hours: 6, description: '一网打尽灵山胜境所有核心景点，全景式体验佛教文化、建筑艺术与自然景观。', spot_ids: JSON.stringify(['LS-001', 'LS-002', 'LS-003', 'LS-004', 'LS-005', 'LS-006', 'LS-007', 'LS-008']) },
    { name: '亲子欢乐游', type: 'family', duration_hours: 3.5, description: '轻松愉快的亲子路线，包含动态表演和互动体验。适合家庭出游。', spot_ids: JSON.stringify(['LS-001', 'LS-006']) }
  ]

  const routeStmt = db.prepare('INSERT INTO tour_routes (name, type, duration_hours, description, spot_ids) VALUES (?, ?, ?, ?, ?)')
  for (const r of routes) routeStmt.run([r.name, r.type, r.duration_hours, r.description, r.spot_ids])
  routeStmt.free()
  console.log(`[Seed] Inserted ${routes.length} tour routes`)

  // Seed quick questions
  const questions = [
    { question: '灵山胜境有哪些必看景点？', category: 'general', sort_order: 1 },
    { question: '灵山大佛有多高？', category: 'spot', sort_order: 2 },
    { question: '九龙灌浴的表演时间是什么时候？', category: 'spot', sort_order: 3 },
    { question: '五明桥代表什么含义？', category: 'culture', sort_order: 4 },
    { question: '灵山胜境的门票价格是多少？', category: 'general', sort_order: 5 },
    { question: '菩提大道的菩提树从哪里来的？', category: 'culture', sort_order: 6 },
    { question: '阿育王柱有什么历史意义？', category: 'culture', sort_order: 7 },
    { question: '佛足坛上的图案代表什么？', category: 'culture', sort_order: 8 },
    { question: '推荐半天的游览路线', category: 'route', sort_order: 9 },
    { question: '灵山胜境适合带老人去吗？', category: 'general', sort_order: 10 }
  ]

  const qStmt = db.prepare('INSERT INTO quick_questions (question, category, sort_order) VALUES (?, ?, ?)')
  for (const q of questions) qStmt.run([q.question, q.category, q.sort_order])
  qStmt.free()
  console.log(`[Seed] Inserted ${questions.length} quick questions`)

  saveDb()
  console.log('[Seed] Database seeding complete')
}
