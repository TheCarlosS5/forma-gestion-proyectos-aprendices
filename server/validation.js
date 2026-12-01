export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function bad(message) {
  throw new HttpError(400, message)
}

export function field(source, key, max, { required = false, fallback = '' } = {}) {
  const value = source[key] ?? fallback
  if (typeof value !== 'string') bad('Revisa el campo ' + key + '.')
  const result = value.trim()
  if ((required && !result) || result.length > max) bad('Revisa el campo ' + key + '.')
  return result
}

export function choice(source, key, allowed, fallback) {
  const result = source[key] ?? fallback
  if (!allowed.includes(result)) bad('Opción inválida para ' + key + '.')
  return result
}

export function dateField(source, key) {
  const value = source[key] ?? ''
  if (value === '') return null
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) {
    bad('Introduce una fecha válida.')
  }
  const date = new Date(value + 'T00:00:00Z')
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) bad('Introduce una fecha válida.')
  return value
}

export function optionalId(source, key) {
  return field(source, key, 80) || null
}

export function requireUser(req, res, next) {
  if (!req.user) throw new HttpError(401, 'Inicia sesión para continuar.')
  next()
}

export function requireInstructor(req, res, next) {
  if (req.user.role !== 'instructor') throw new HttpError(403, 'Esta acción requiere una cuenta de instructor.')
  next()
}
