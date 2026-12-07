const stores = new Set()

function parsePositiveInt(value, fallback) {
  const num = Number(value)
  return Number.isFinite(num) && num >= 0 ? Math.floor(num) : fallback
}

export function resetRateLimiters() {
  for (const store of stores) store.clear()
}

export function getAiRateLimitPolicy() {
  const cooldownMs = parsePositiveInt(process.env.FORMA_AI_COOLDOWN_MS ?? process.env.AI_COOLDOWN_MS, 3000)
  const maxPerMinute = Math.max(1, parsePositiveInt(process.env.AI_RATE_LIMIT_MAX, 12))
  return {
    cooldownSeconds: Math.ceil(cooldownMs / 1000),
    cooldownMs,
    maxPerMinute,
  }
}

export function createRateLimiter({
  name = 'default',
  windowMs = 60_000,
  max = 60,
  cooldownMs = 0,
  maxKeys = 5000,
  keyFn = req => req.user?.id || req.ip || 'anonymous',
  message = 'Demasiadas solicitudes. Espera un momento antes de volver a intentar.',
  skipFn = null,
  dynamicOptions = null,
}) {
  const store = new Map()
  stores.add(store)

  const timer = setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of store) {
      if (entry.resetAt <= now && entry.lastAt + cooldownMs <= now) {
        store.delete(key)
      }
    }
  }, Math.max(15_000, Math.min(windowMs, 60_000)))
  timer.unref?.()

  function evictIfNeeded(now) {
    if (store.size < maxKeys) return
    for (const [k, entry] of store) {
      if (entry.resetAt <= now) store.delete(k)
      if (store.size < maxKeys) return
    }
    const oldestKey = store.keys().next().value
    if (oldestKey !== undefined) store.delete(oldestKey)
  }

  function middleware(req, res, next) {
    if (process.env.FORMA_RATE_LIMIT_DISABLED === 'true' || skipFn?.(req)) return next()

    const opts = dynamicOptions ? dynamicOptions() : { windowMs, max, cooldownMs }
    const effWindowMs = opts.windowMs ?? windowMs
    const effMax = opts.max ?? max
    const effCooldownMs = opts.cooldownMs ?? cooldownMs

    const now = Date.now()
    const key = `${name}:${String(keyFn(req) || 'anonymous')}`
    let entry = store.get(key)

    if (!entry || entry.resetAt <= now) {
      evictIfNeeded(now)
      const prevLastAt = entry?.lastAt || 0
      entry = { count: 0, resetAt: now + effWindowMs, lastAt: prevLastAt }
      store.set(key, entry)
    }

    // Enforce minimum cooldown between consecutive requests
    if (effCooldownMs > 0 && entry.lastAt > 0 && now - entry.lastAt < effCooldownMs) {
      const retryAfter = Math.max(1, Math.ceil((entry.lastAt + effCooldownMs - now) / 1000))
      res.set('X-RateLimit-Limit', String(effMax))
      res.set('X-RateLimit-Remaining', '0')
      res.set('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)))
      res.set('Retry-After', String(retryAfter))
      return res.status(429).json({
        error: `Espera ${retryAfter}s antes de realizar otra solicitud.`,
        code: 'RATE_LIMITED',
        retryAfter,
        limit: effMax,
        remaining: 0,
        resetAt: Math.ceil(entry.resetAt / 1000),
      })
    }

    if (entry.count >= effMax) {
      const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000))
      res.set('X-RateLimit-Limit', String(effMax))
      res.set('X-RateLimit-Remaining', '0')
      res.set('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)))
      res.set('Retry-After', String(retryAfter))
      return res.status(429).json({
        error: message,
        code: 'RATE_LIMITED',
        retryAfter,
        limit: effMax,
        remaining: 0,
        resetAt: Math.ceil(entry.resetAt / 1000),
      })
    }

    entry.count += 1
    entry.lastAt = now
    const remaining = Math.max(0, effMax - entry.count)
    res.set('X-RateLimit-Limit', String(effMax))
    res.set('X-RateLimit-Remaining', String(remaining))
    res.set('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)))
    next()
  }

  middleware.resetKey = rawKey => {
    store.delete(`${name}:${String(rawKey || 'anonymous')}`)
  }

  return middleware
}

export const loginIpLimiter = createRateLimiter({
  name: 'login-ip',
  windowMs: 60_000,
  max: 15,
  keyFn: req => req.ip || 'unknown',
  message: 'Demasiados intentos desde esta dirección IP. Espera un momento antes de volver a intentar.',
})

export const loginAccountLimiter = createRateLimiter({
  name: 'login-account',
  windowMs: 5 * 60_000,
  max: 8,
  keyFn: req => (typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : req.ip || 'unknown'),
  message: 'Demasiados intentos fallidos para esta cuenta. Espera unos minutos antes de reintentar.',
})

export const aiGenerateLimiter = createRateLimiter({
  name: 'ai-generate',
  windowMs: 60_000,
  max: 12,
  cooldownMs: 3000,
  keyFn: req => req.user?.id || req.ip,
  message: 'Límite de solicitudes al asistente IA alcanzado. Espera unos segundos antes de continuar.',
  dynamicOptions: () => {
    const policy = getAiRateLimitPolicy()
    return { windowMs: 60_000, max: policy.maxPerMinute, cooldownMs: policy.cooldownMs }
  },
})

export const aiConfigLimiter = createRateLimiter({
  name: 'ai-config',
  windowMs: 60_000,
  max: 8,
  cooldownMs: 2000,
  keyFn: req => req.user?.id || req.ip,
  message: 'Demasiadas pruebas o cambios de configuración IA. Espera unos segundos.',
  dynamicOptions: () => {
    const policy = getAiRateLimitPolicy()
    return { windowMs: 60_000, max: 8, cooldownMs: Math.min(2000, policy.cooldownMs) }
  },
})

export const uploadLimiter = createRateLimiter({
  name: 'upload',
  windowMs: 5 * 60_000,
  max: 10,
  keyFn: req => req.user?.id || req.ip,
  message: 'Alcanzaste el límite temporal de carga de evidencias. Espera un momento.',
})

export const writeLimiter = createRateLimiter({
  name: 'write',
  windowMs: 60_000,
  max: 60,
  keyFn: req => req.user?.id || req.ip,
  message: 'Demasiadas operaciones de escritura consecutivas. Espera unos segundos.',
})

export const readLimiter = createRateLimiter({
  name: 'read',
  windowMs: 60_000,
  max: 120,
  keyFn: req => req.user?.id || req.ip,
  message: 'Demasiadas consultas seguidas. Espera un momento.',
})
