import express from 'express'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { registerAiRoutes } from './ai.js'
import { auth, comparePassword, demoEnabled, passwordHash, publicUserFields, signIn, signOut } from './auth.js'
import { databaseInfo, first, migrate, openDatabase, publicRow } from './db.js'
import { registerApiDocs } from './docs.js'
import { registerEvidenceRoutes } from './evidences.js'
import { registerProjectRoutes } from './projects.js'
import { makeInitials, provision } from './seed.js'
import { bad, choice, field, HttpError, requireInstructor, requireUser } from './validation.js'
import { workspace } from './workspace.js'

function emailField(body) {
  const email = field(body, 'email', 254, { required: true }).toLowerCase()
  if (!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)) bad('Introduce un correo electrónico válido.')
  return email
}

function passwordField(body, min) {
  const value = body.password
  if (typeof value !== 'string' || value.length < min || value.length > 256) bad('Introduce una contraseña válida.')
  return value
}

function verifyOrigin(req, res, next) {
  const protectedMethod = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)
  const origin = req.get('origin')
  const sameOrigin = req.protocol + '://' + (req.get('host') || '')
  if (protectedMethod && origin && origin !== sameOrigin) {
    throw new HttpError(403, 'La solicitud no proviene de este espacio.')
  }
  next()
}

export async function startServer() {
  const db = await openDatabase()
  await migrate(db)
  await provision(db)

  const app = express()
  app.disable('x-powered-by')
  if (process.env.TRUST_PROXY && /^[1-9][0-9]*$/.test(process.env.TRUST_PROXY)) {
    app.set('trust proxy', Number(process.env.TRUST_PROXY))
  }

  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff')
    res.set('Referrer-Policy', 'same-origin')
    res.set('Content-Security-Policy', "frame-ancestors 'none'; object-src 'none'; base-uri 'self'")
    next()
  })

  const api = express.Router()
  app.use('/api', api)
  api.use(verifyOrigin, express.json({ limit: '64kb' }))
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  api.get('/health', async (req, res) => {
    const dbInfo = await databaseInfo(db)
    res.json({ ok: true, db: dbInfo })
  })
  registerApiDocs(api)
  api.use(auth(db))

  api.get('/session', async (req, res) => {
    if (!req.user && !req.session && demoEnabled) {
      req.user = publicRow(await first(db, `SELECT ${publicUserFields} FROM users WHERE id='demo-instructor'`))
      if (req.user) await signIn(db, req, res, req.user)
    }
    res.json({ user: req.user || null, demo: demoEnabled })
  })

  const loginAttempts = new Map()
  const rateWindow = 60_000
  api.post('/login', async (req, res) => {
    const now = Date.now()
    if (loginAttempts.size >= 5000) {
      for (const [key, current] of loginAttempts) if (current.until <= now) loginAttempts.delete(key)
    }
    const key = req.ip
    const attempt = loginAttempts.get(key)
    if (attempt?.until > now && attempt.count >= 20) {
      res.set('Retry-After', String(Math.ceil((attempt.until - now) / 1000)))
      throw new HttpError(429, 'Espera un momento antes de volver a intentar.')
    }
    if (!attempt || attempt.until <= now) {
      if (loginAttempts.size >= 5000) throw new HttpError(429, 'Espera un momento antes de volver a intentar.')
      loginAttempts.set(key, { count: 1, until: now + rateWindow })
    } else {
      attempt.count++
    }

    const input = req.body || {}
    const email = emailField(input)
    const password = passwordField(input, 1)
    const result = await first(db, `SELECT ${publicUserFields},password_hash FROM users WHERE email=$1`, [email])
    const passwordValid = await comparePassword(password, result?.password_hash)
    if (!passwordValid || (!demoEnabled && result.id.startsWith('demo-'))) throw new HttpError(401, 'Correo o contraseña incorrectos.')
    const { password_hash: _passwordHash, ...row } = result
    const user = publicRow(row)
    await signIn(db, req, res, user)
    res.json({ user, demo: demoEnabled })
  })

  api.post('/logout', async (req, res) => {
    await signOut(db, req, res)
    res.status(204).end()
  })

  api.use(requireUser)
  api.get('/workspace', async (req, res) => res.json(await workspace(db, req.user)))

  api.post('/users', requireInstructor, async (req, res) => {
    const input = req.body || {}
    const name = field(input, 'name', 120, { required: true })
    const row = await first(db, `INSERT INTO users VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (email) DO NOTHING RETURNING ${publicUserFields}`, [
      randomUUID(), name, emailField(input), choice(input, 'role', ['learner', 'instructor'], 'learner'),
      makeInitials(name), field(input, 'color', 32, { fallback: 'violet' }),
      await passwordHash(passwordField(input, 12)),
    ])
    if (!row) throw new HttpError(409, 'Ya existe una cuenta con ese correo.')
    res.status(201).json(publicRow(row))
  })

  api.patch('/users/:id', requireInstructor, async (req, res) => {
    const input = req.body || {}
    const current = await first(db, `SELECT ${publicUserFields} FROM users WHERE id = $1`, [req.params.id])
    if (!current) throw new HttpError(404, 'No se encontró esta cuenta.')
    const merged = { ...publicRow(current), ...input }
    const name = field(merged, 'name', 120, { required: true })
    const role = choice(merged, 'role', ['learner', 'instructor'], current.role)
    const color = field(merged, 'color', 32, { fallback: current.color })
    if (req.params.id === req.user.id && role !== 'instructor') {
      bad('No puedes cambiar tu propio rol de instructor.')
    }
    const row = await first(db, `UPDATE users SET name=$2, role=$3, initials=$4, color=$5 WHERE id=$1 RETURNING ${publicUserFields}`,
      [current.id, name, role, makeInitials(name), color])
    res.json(publicRow(row))
  })

  registerProjectRoutes(api, db)
  registerEvidenceRoutes(api, db)
  registerAiRoutes(api, db)

  api.use((req, res) => res.status(404).json({ error: 'No se encontró esta ruta.' }))
  const dist = fileURLToPath(new URL('../dist/', import.meta.url))
  if (existsSync(dist + 'index.html')) {
    app.use(express.static(dist))
    app.get('/{*path}', (req, res) => res.sendFile(dist + 'index.html'))
  }

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)
    if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'El archivo supera el límite de 10 MB.' })
    if (error.name === 'MulterError') return res.status(400).json({ error: 'Revisa el archivo adjunto.' })
    const status = error instanceof HttpError ? error.status : error.status === 400 || error.status === 413 ? error.status : 500
    const message = error instanceof HttpError ? error.message
      : status === 400 ? 'Revisa los datos de la solicitud.'
      : status === 413 ? 'La solicitud supera el límite permitido.'
      : 'Ocurrió un error al procesar la solicitud.'
    if (status === 500) console.error(error)
    res.status(status).json({ error: message })
  })

  const port = Number(process.env.PORT || 3001)
  const host = process.env.HOST || '127.0.0.1'
  const server = app.listen(port, host, () => {
    const address = server.address()
    console.log('Forma disponible en http://' + host + ':' + address.port)
  })
  return { db, server }
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) {
  const { db, server } = await startServer()
  function shutdown() {
    server.close(async () => { await db.close() })
  }
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
}
