import express from 'express'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { registerAiRoutes } from './ai.js'
import { auth, comparePassword, demoEnabled, isDemoAccount, passwordHash, publicUserFields, signIn, signOut } from './auth.js'
import { databaseInfo, first, migrate, openDatabase, publicRow } from './db.js'
import { registerApiDocs } from './docs.js'
import { registerEvidenceRoutes } from './evidences.js'
import { registerProjectRoutes } from './projects.js'
import { loginAccountLimiter, loginIpLimiter, readLimiter, writeLimiter } from './rateLimit.js'
import { makeInitials, provision } from './seed.js'
import { bad, choice, field, HttpError, requireInstructor, requireUser } from './validation.js'
import { workspace } from './workspace.js'

function emailField(body) {
  const email = field(body, 'email', 254, { required: true }).toLowerCase()
  if (!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)) bad('Introduce un correo electrónico válido.')
  return email
}

function passwordField(body, min, { requireStrength = false } = {}) {
  const value = body.password
  if (typeof value !== 'string' || value.length < min || value.length > 256 || !value.trim()) {
    bad('Introduce una contraseña válida.')
  }
  if (requireStrength && (!/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(value) || !/\d/.test(value))) {
    bad('La contraseña debe incluir al menos una letra y un número.')
  }
  return value
}

function verifyOrigin(req, res, next) {
  const protectedMethod = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)
  if (!protectedMethod) return next()
  const secFetchSite = req.get('sec-fetch-site')
  if (secFetchSite === 'cross-site') {
    throw new HttpError(403, 'La solicitud no proviene de este espacio.')
  }
  const sameOrigin = req.protocol + '://' + (req.get('host') || '')
  const origin = req.get('origin')
  if (origin && origin !== sameOrigin) {
    throw new HttpError(403, 'La solicitud no proviene de este espacio.')
  }
  if (!origin) {
    const referer = req.get('referer')
    if (referer) {
      try {
        if (new URL(referer).origin !== sameOrigin) {
          throw new HttpError(403, 'La solicitud no proviene de este espacio.')
        }
      } catch (err) {
        if (err instanceof HttpError) throw err
        throw new HttpError(403, 'La solicitud no proviene de este espacio.')
      }
    }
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
    res.set('X-Frame-Options', 'DENY')
    res.set('Referrer-Policy', 'same-origin')
    res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    res.set('Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'")
    if (req.secure) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
    next()
  })

  const api = express.Router()
  app.use('/api', api)
  api.use(verifyOrigin, express.json({ limit: '64kb' }))
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  api.get('/health', readLimiter, async (req, res) => {
    const dbInfo = await databaseInfo(db)
    res.json({
      ok: true,
      status: 'healthy',
      db: {
        connected: dbInfo.connected,
        engine: dbInfo.engine,
        external: dbInfo.external,
        version: dbInfo.version,
      },
    })
  })
  registerApiDocs(api)
  api.use(auth(db))

  api.get('/session', readLimiter, async (req, res) => {
    if (!req.user && !req.session && demoEnabled) {
      req.user = publicRow(await first(db, `SELECT ${publicUserFields} FROM users WHERE id='demo-instructor'`))
      if (req.user) await signIn(db, req, res, req.user)
    }
    res.json({ user: req.user || null, demo: demoEnabled })
  })

  api.post('/login', loginIpLimiter, loginAccountLimiter, async (req, res) => {
    const input = req.body || {}
    const email = emailField(input)
    const password = passwordField(input, 1)
    const result = await first(db, `SELECT ${publicUserFields},password_hash FROM users WHERE email=$1`, [email])
    const passwordValid = await comparePassword(password, result?.password_hash)
    if (!passwordValid || (!demoEnabled && isDemoAccount(result?.id))) {
      throw new HttpError(401, 'Correo o contraseña incorrectos.')
    }
    loginAccountLimiter.resetKey(email)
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
  api.use((req, res, next) => {
    if (req.path === '/ai' || req.path.startsWith('/ai/') || req.path === '/evidences') return next()
    if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) return writeLimiter(req, res, next)
    return next()
  })
  api.get('/workspace', readLimiter, async (req, res) => res.json(await workspace(db, req.user)))

  api.post('/users', requireInstructor, async (req, res) => {
    const input = req.body || {}
    const name = field(input, 'name', 120, { required: true })
    const row = await first(db, `INSERT INTO users (id, name, email, role, initials, color, password_hash)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT (email) DO NOTHING RETURNING ${publicUserFields}`, [
      randomUUID(), name, emailField(input), choice(input, 'role', ['learner', 'instructor'], 'learner'),
      makeInitials(name), field(input, 'color', 32, { fallback: 'violet' }),
      await passwordHash(passwordField(input, 12, { requireStrength: true })),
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
    if (error.code === '23505') return res.status(409).json({ error: 'Ya existe un registro con ese identificador o correo.' })
    if (error.code === '23503' || error.code === '22P02') return res.status(400).json({ error: 'Revisa los datos o referencias de la solicitud.' })
    if (error.code === '40P01') return res.status(503).json({ error: 'Conflicto temporal de concurrencia. Intenta de nuevo.' })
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
    server.closeAllConnections?.()
    server.close(async () => {
      try {
        await db.close()
      } catch (err) {
        console.error('Error cerrando base de datos:', err)
      }
    })
  }
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
}
