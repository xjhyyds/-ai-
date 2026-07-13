import { Router } from 'express'
import { getDb } from '../db/index.js'

const router = Router()

function queryAll(db, sql, params = []) {
  const stmt = db.prepare(sql)
  if (params.length) stmt.bind(params)
  const rows = []
  while (stmt.step()) rows.push(stmt.getAsObject())
  stmt.free()
  return rows
}

function queryOne(db, sql, params = []) {
  const stmt = db.prepare(sql)
  if (params.length) stmt.bind(params)
  if (!stmt.step()) { stmt.free(); return null }
  const row = stmt.getAsObject()
  stmt.free()
  return row
}

router.get('/', async (req, res) => {
  const db = await getDb()
  const { type } = req.query
  let sql = 'SELECT * FROM tour_routes'
  const params = []
  if (type) { sql += ' WHERE type = ?'; params.push(type) }
  sql += ' ORDER BY id ASC'
  const routes = queryAll(db, sql, params).map(r => ({ ...r, spot_ids: JSON.parse(r.spot_ids) }))
  res.json({ routes })
})

router.get('/:id', async (req, res) => {
  const db = await getDb()
  const route = queryOne(db, 'SELECT * FROM tour_routes WHERE id = ?', [req.params.id])
  if (!route) return res.status(404).json({ error: '路线不存在' })
  route.spot_ids = JSON.parse(route.spot_ids)
  if (route.spot_ids.length > 0) {
    const placeholders = route.spot_ids.map(() => '?').join(',')
    route.spots = queryAll(db, `SELECT spot_id, name, location, highlights FROM spots WHERE spot_id IN (${placeholders})`, route.spot_ids)
  }
  res.json({ route })
})

export default router
