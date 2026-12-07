import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { first, publicRow } from './db.js'

const scrypt = promisify(scryptCallback)
function scryptAsync(password, salt, options) {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, 64, options, (err, derivedKey) => {
      if (err) reject(err)
      else resolve(derivedKey)
    })
  })
}

const SCRYPT_OPTS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const week = 7 * 24 * 60 * 60 * 1000
const cookieName = 'forma_session'
export const demoEnabled = process.env.DEMO_MODE === 'true' ||
  (process.env.DEMO_MODE !== 'false' && !process.env.DATABASE_URL && process.env.NODE_ENV !== 'production')
export const publicUserFields = 'id, name, email, role, initials, color'
export const demoPassword = 'FormaDemo2026!'

export function isDemoAccount(id) {
  return typeof id === 'string' && (id.startsWith('demo-') || id.startsWith('adso-'))
}

function digest(token) {
  return createHash('sha256').update(token).digest('hex')
}

export async function passwordHash(password) {
  const salt = randomBytes(16).toString('hex')
  const derived = await scryptAsync(password, salt, SCRYPT_OPTS)
  return `scrypt32$${salt}$${derived.toString('hex')}`
}

export async function comparePassword(password, stored) {
  if (typeof password !== 'string') return false
  if (typeof stored === 'string' && stored.startsWith('scrypt32$')) {
    const [, salt, hex] = stored.split('$')
    if (salt && /^[a-f0-9]{128}$/i.test(hex || '')) {
      const target = Buffer.from(hex, 'hex')
      const derived = await scryptAsync(password, salt, SCRYPT_OPTS)
      return derived.length === target.length && timingSafeEqual(derived, target)
    }
  }
  if (typeof stored === 'string' && stored.includes(':')) {
    const [salt, hex] = stored.split(':')
    if (salt && /^[a-f0-9]{128}$/i.test(hex || '')) {
      const target = Buffer.from(hex, 'hex')
      const derived = await scrypt(password, salt, 64)
      return derived.length === target.length && timingSafeEqual(derived, target)
    }
  }
  // Constant-work dummy hash on missing/malformed stored hash
  const dummySalt = '0'.repeat(32)
  const dummyTarget = Buffer.alloc(64)
  const derived = await scryptAsync(password, dummySalt, SCRYPT_OPTS)
  timingSafeEqual(derived, dummyTarget)
  return false
}

function readCookie(req) {
  const cookie = req.get('cookie')?.split(';').map(item => item.trim())
  return cookie?.find(item => item.startsWith(cookieName + '='))?.slice(cookieName.length + 1)
}

function setCookie(req, res, value) {
  res.cookie(cookieName, value, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: week,
    secure: req.secure || (process.env.NODE_ENV === 'production' && req.protocol === 'https'),
    path: '/',
  })
}

export function auth(db) {
  return async (req, res, next) => {
    const token = readCookie(req)
    req.session = token
    if (token && /^[a-f0-9]{64}$/.test(token)) {
      const result = await first(db, `SELECT ${publicUserFields} FROM users WHERE id = (
        SELECT user_id FROM sessions WHERE token_hash = $1 AND expires_at > now()
      )`, [digest(token)])
      if (result && (demoEnabled || !isDemoAccount(result.id))) req.user = publicRow(result)
    }
    next()
  }
}

export async function signIn(db, req, res, user) {
  const token = randomBytes(32).toString('hex')
  await db.transaction(async tx => {
    await tx.query('DELETE FROM sessions WHERE expires_at <= now() OR token_hash = $1',
      [req.session ? digest(req.session) : ''])
    await tx.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)',
      [digest(token), user.id, new Date(Date.now() + week)])
  })
  setCookie(req, res, token)
}

export async function signOut(db, req, res) {
  if (req.session) await db.query('DELETE FROM sessions WHERE token_hash = $1', [digest(req.session)])
  if (demoEnabled) {
    setCookie(req, res, 'signed-out')
  } else {
    res.clearCookie(cookieName, { httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/' })
  }
}
