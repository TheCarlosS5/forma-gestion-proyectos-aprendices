import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'

const PREFIX = 'enc:v1:'
let cachedKey = null
let warnedMissingKey = false

function getEncryptionKey() {
  if (cachedKey) return cachedKey
  const envSecret = process.env.SETTINGS_ENCRYPTION_KEY
  if (!envSecret && process.env.NODE_ENV === 'production' && !warnedMissingKey) {
    warnedMissingKey = true
    console.warn('[Forma] SETTINGS_ENCRYPTION_KEY no está definida; usando clave derivada del entorno.')
  }
  const seed = envSecret || process.env.ADMIN_PASSWORD || process.env.DATABASE_URL || 'forma-local-dev-encryption-seed'
  cachedKey = scryptSync(seed, 'forma-settings-aes256gcm-v1', 32)
  return cachedKey
}

export function encryptSecret(plaintext) {
  if (!plaintext) return ''
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', getEncryptionKey(), iv)
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${PREFIX}${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`
}

export function decryptSecret(stored) {
  if (!stored || typeof stored !== 'string') return ''
  if (!stored.startsWith(PREFIX)) return stored
  const parts = stored.slice(PREFIX.length).split(':')
  if (parts.length !== 3) return ''
  try {
    const [ivHex, tagHex, dataHex] = parts
    const decipher = createDecipheriv('aes-256-gcm', getEncryptionKey(), Buffer.from(ivHex, 'hex'))
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'))
    return Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]).toString('utf8')
  } catch {
    return ''
  }
}
