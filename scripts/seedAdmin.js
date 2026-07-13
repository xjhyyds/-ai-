import initSqlJs from 'sql.js'
import bcrypt from 'bcryptjs'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DB_PATH = path.join(__dirname, '..', 'data.db')

const SQL = await initSqlJs()

let db
if (fs.existsSync(DB_PATH)) {
  const buffer = fs.readFileSync(DB_PATH)
  db = new SQL.Database(buffer)
} else {
  console.error('Database not found. Run the backend first.')
  process.exit(1)
}

const username = 'admin'
const password = 'admin123'
const hash = bcrypt.hashSync(password, 10)

// Check existing
const stmt = db.prepare('SELECT id FROM users WHERE username = ?')
stmt.bind([username])
let userId
if (stmt.step()) {
  userId = stmt.getAsObject().id
  stmt.free()
  db.run('UPDATE users SET role = ? WHERE id = ?', ['admin', userId])
  console.log('Admin user already exists, updated role')
} else {
  stmt.free()
  db.run('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)', [username, hash, 'admin'])
  const idStmt = db.prepare('SELECT last_insert_rowid() as id')
  idStmt.step()
  userId = idStmt.getAsObject().id
  idStmt.free()
  console.log('Created admin user')
}

// Insert into admins table
const adminStmt = db.prepare('SELECT id FROM admins WHERE user_id = ?')
adminStmt.bind([userId])
if (!adminStmt.step()) {
  adminStmt.free()
  db.run('INSERT INTO admins (user_id, role) VALUES (?, ?)', [userId, 'super_admin'])
  console.log('Added to admins table')
} else {
  adminStmt.free()
}

// Save
const data = db.export()
fs.writeFileSync(DB_PATH, Buffer.from(data))
db.close()

console.log(`Admin account: ${username} / ${password}`)
console.log('Done!')
