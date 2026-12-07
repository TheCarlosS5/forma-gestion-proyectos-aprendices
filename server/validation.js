export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message)
    this.status = status
    Object.assign(this, extra)
  }
}

export function bad(message) {
  throw new HttpError(400, message)
}

export function requireJsonObject(req, res, next) {
  if (req.is('application/json') && req.body !== undefined && (typeof req.body !== 'object' || req.body === null || Array.isArray(req.body))) {
    return next(new HttpError(400, 'El cuerpo JSON debe ser un objeto válido.'))
  }
  next()
}

export function field(source, key, max, { required = false, fallback = '' } = {}) {
  const raw = source?.[key]
  if (raw === undefined || raw === null) {
    if (required && !String(fallback).trim()) bad('Revisa el campo ' + key + '.')
    return String(fallback).trim()
  }
  if (typeof raw !== 'string') bad('Revisa el campo ' + key + '.')
  let result = raw.trim()
  if (!result && fallback) result = String(fallback).trim()
  if ((required && !result) || result.length > max) bad('Revisa el campo ' + key + '.')
  return result
}

export function idField(source, key, { required = false } = {}) {
  const raw = source?.[key]
  if (raw === undefined || raw === null || raw === '') {
    if (required) bad('Revisa el campo ' + key + '.')
    return ''
  }
  if (typeof raw !== 'string') bad('Revisa el campo ' + key + '.')
  const result = raw.trim()
  if ((required && !result) || result.length > 80) bad('Revisa el campo ' + key + '.')
  return result
}

export function emailField(source) {
  const email = field(source, 'email', 254, { required: true }).toLowerCase()
  const parts = email.split('@')
  if (parts.length !== 2) bad('Introduce un correo electrónico válido.')
  const [local, domain] = parts
  if (!local || local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) {
    bad('Introduce un correo electrónico válido.')
  }
  if (!domain || domain.length > 253 || !domain.includes('.') || domain.includes('..')) {
    bad('Introduce un correo electrónico válido.')
  }
  const labels = domain.split('.')
  if (labels.some(l => !l || l.startsWith('-') || l.endsWith('-') || !/^[a-z0-9-]+$/i.test(l)) || labels[labels.length - 1].length < 2) {
    bad('Introduce un correo electrónico válido.')
  }
  return email
}

export function choice(source, key, allowed, fallback) {
  const raw = source?.[key]
  const result = raw === undefined || raw === null || raw === '' ? fallback : raw
  if (!allowed.includes(result)) bad('Opción inválida para ' + key + '.')
  return result
}

const VALID_COLORS = ['violet', 'purple', 'blue', 'cyan', 'green', 'mint', 'orange', 'pink', 'rose', 'amber', 'teal']
export function colorField(source, key = 'color', fallback = 'violet') {
  const raw = source?.[key]
  const value = typeof raw === 'string' && raw.trim() ? raw.trim().toLowerCase() : fallback
  if (!VALID_COLORS.includes(value)) return fallback
  return value
}

const VALID_ICONS = [
  'folder', 'eco', 'school', 'storefront', 'code', 'insights',
  'rocket', 'rocket_launch', 'terminal', 'palette', 'storage', 'devices', 'groups', 'lightbulb',
]
export function iconField(source, key = 'icon', fallback = 'folder') {
  const raw = source?.[key]
  const value = typeof raw === 'string' && raw.trim() ? raw.trim().toLowerCase() : fallback
  if (!VALID_ICONS.includes(value)) return fallback
  return value
}

export function dateField(source, key) {
  const raw = source?.[key]
  if (raw === undefined || raw === null) return null
  if (typeof raw !== 'string') bad('Introduce una fecha válida.')
  const value = raw.trim()
  if (value === '') return null
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) bad('Introduce una fecha válida.')
  const year = Number(value.slice(0, 4))
  if (year < 2020 || year > 2099) bad('Introduce una fecha válida.')
  const date = new Date(value + 'T00:00:00Z')
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) bad('Introduce una fecha válida.')
  return value
}

export function optionalId(source, key) {
  return idField(source, key) || null
}

export function mergePatch(current, input, nullableKeys = ['dueDate', 'assigneeId']) {
  const merged = { ...current }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return merged
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue
    if (value === null && !nullableKeys.includes(key)) continue
    merged[key] = value
  }
  return merged
}

export function requireUser(req, res, next) {
  if (!req.user) throw new HttpError(401, 'Inicia sesión para continuar.')
  next()
}

export function requireInstructor(req, res, next) {
  if (req.user.role !== 'instructor') throw new HttpError(403, 'Esta acción requiere una cuenta de instructor.')
  next()
}
