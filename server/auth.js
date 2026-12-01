import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { first, publicRow } from './db.js'

const scrypt = promisify(scryptCallback)
const week = 7 * 24 * 60 * 60 * 1000
const cookieName = 'forma_session'
export const demoEnabled = process.env.DEMO_MODE === 'true' ||
  (process.env.DEMO_MODE !== 'false' && !process.env.DATABASE_URL && process.env.NODE_ENV !== 'production')
export const publicUserFields = 'id, name, email, role, initials, color'
export const demoPassword = 'FormaDemo2026!'

function digest(token) {
  return createHash('sha256').update(token).digest('hex')
}

export async function passwordHash(password) {
  const salt = randomBytes(16).toString('hex')
  return salt + ':' + (await scrypt(password, salt, 64)).toString('hex')
}

export async function comparePassword(password, stored) {
  const [salt, hex] = (stored || ('0'.repeat(32) + ':' + '0'.repeat(128))).split(':')
  const target = Buffer.from(hex, 'hex')
  return timingSafeEqual(await scrypt(password, salt, 64), target) && Boolean(stored)
}

function readCookie(req) {
  const cookie = req.get('cookie')?.split(';').map(item => item.trim())
  return cookie?.find(item => item.startsWith(cookieName + '='))?.slice(cookieName.length + 1)
}

function setCookie(req, res, value) {
  res.cookie(cookieName, value, { httpOnly: true, sameSite: 'lax', maxAge: week, secure: req.secure, path: '/' })
}

export function auth(db) {
  return async (req, res, next) => {
    const token = readCookie(req)
    req.session = token
    if (token && /^[a-f0-9]{64}$/.test(token)) {
      const result = await first(db, `SELECT ${publicUserFields} FROM users WHERE id = (
        SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > now()
      )`, [digest(token)])
      if (result && (demoEnabled || !result.id.startsWith('demo-'))) req.user = publicRow(result)
    }
    next()
  }
}

export async function signIn(db, req, res, user) {
  const token = randomBytes(32).toString('hex')
  await db.transaction(async tx => {
    await tx.query('DELETE FROM sessions WHERE expires_at <= now() OR token_hash = $1',
      [req.session ? digest(req.session) : ''])
    await tx.query('INSERT INTO sessions VALUES ($1, $2, $3)', [digest(token), user.id, new Date(Date.now() + week)])
  })
  setCookie(req, res, token)
}

export async function signOut(db, req, res) {
  if (req.session) await db.query('DELETE FROM sessions WHERE token_hash = $1', [digest(req.session)])
  setCookie(req, res, 'signed-out')
}
