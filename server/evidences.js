import { randomUUID } from 'node:crypto'
import multer from 'multer'
import { first, publicRow } from './db.js'
import { uploadLimiter } from './rateLimit.js'
import { HttpError, bad, choice, dateField, field, idField, mergePatch, requireInstructor } from './validation.js'
import { evidenceFields, logActivity, requireProject } from './workspace.js'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 8, fieldSize: 16 * 1024 } })
const evidenceQuery = `FROM evidences e JOIN deliverables d ON d.id = e.deliverable_id WHERE e.id = $1`
const previewableImages = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
const previewableTextExtensions = /\.(txt|md|sql|json|csv|js|jsx|ts|tsx|css|html|yml|yaml|xml|env|log)$/i
const blockedUploadExtensions = /\.(exe|bat|cmd|ps1|sh|msi|dll|vbs|com|scr|pif|hta)$/i

function isPrivateOrLocalHost(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (host === 'localhost' || host === '::1' || host === '0.0.0.0' || host.endsWith('.local')) return true
  if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host)) return true
  const m172 = host.match(/^172\.(\d+)\./)
  if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return true
  return !host.includes('.')
}

function validUrl(url) {
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'https:' && !parsed.username && !parsed.password && !isPrivateOrLocalHost(parsed.hostname)) {
      return parsed.href
    }
  } catch {
    // Report a single validation error for malformed and unsafe links.
  }
  bad('Introduce un enlace HTTPS público válido.')
}

function sanitizeFilename(rawName) {
  let decoded = String(rawName || '')
  try {
    const utf8 = Buffer.from(decoded, 'latin1').toString('utf8')
    if (!utf8.includes('\uFFFD')) decoded = utf8
  } catch {
    // Keep original string if decoding fails.
  }
  const base = decoded.split(/[\\/]/).pop() || ''
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/["'<>|:*?]/g, '_')
    .replace(/\.\.+/g, '.')
    .trim()
    .slice(0, 180)
  return cleaned || 'evidencia'
}

function verifyMagicBytes(buffer, mime) {
  const m = String(mime || '').toLowerCase()
  if (m === 'application/pdf') {
    return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-'
  }
  if (m === 'image/png') {
    return buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47
  }
  if (m === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF
  }
  if (m === 'image/gif') {
    const head = buffer.subarray(0, 6).toString('ascii')
    return head === 'GIF87a' || head === 'GIF89a'
  }
  if (m === 'image/webp') {
    return buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  }
  return true
}

async function evidenceProject(db, id) {
  const evidence = await first(db, 'SELECT d.project_id ' + evidenceQuery, [id])
  if (!evidence) throw new HttpError(404, 'No se encontró este recurso.')
  return evidence.project_id
}

export function registerEvidenceRoutes(api, db) {
  api.post('/deliverables', requireInstructor, async (req, res) => {
    const input = req.body || {}
    const deliverable = await db.transaction(async tx => {
      const project = await requireProject(tx, req.user, idField(input, 'projectId', { required: true }), true)
      const row = await first(tx, 'INSERT INTO deliverables (id,project_id,title,description,due_date) VALUES ($1,$2,$3,$4,$5) RETURNING *', [
        randomUUID(), project.id, field(input, 'title', 160, { required: true }),
        field(input, 'description', 3000), dateField(input, 'dueDate'),
      ])
      await logActivity(tx, req.user, project.id, 'deliverable', 'Creó el entregable «' + row.title + '»')
      return publicRow(row)
    })
    res.status(201).json(deliverable)
  })

  api.patch('/deliverables/:id', requireInstructor, async (req, res) => {
    const input = req.body || {}
    const deliverable = await db.transaction(async tx => {
      const current = await first(tx, 'SELECT * FROM deliverables WHERE id = $1 FOR UPDATE', [req.params.id])
      if (!current) throw new HttpError(404, 'No se encontró este entregable.')
      await requireProject(tx, req.user, current.project_id, true)
      const merged = mergePatch(publicRow(current), input)
      const row = await first(tx, 'UPDATE deliverables SET title=$2, description=$3, due_date=$4 WHERE id=$1 RETURNING *', [
        current.id, field(merged, 'title', 160, { required: true }),
        field(merged, 'description', 3000), dateField(merged, 'dueDate'),
      ])
      await logActivity(tx, req.user, current.project_id, 'deliverable', 'Actualizó el entregable «' + row.title + '»')
      return publicRow(row)
    })
    res.json(deliverable)
  })

  api.delete('/deliverables/:id', requireInstructor, async (req, res) => {
    await db.transaction(async tx => {
      const current = await first(tx, 'SELECT * FROM deliverables WHERE id = $1 FOR UPDATE', [req.params.id])
      if (!current) throw new HttpError(404, 'No se encontró este entregable.')
      await requireProject(tx, req.user, current.project_id, true)
      await logActivity(tx, req.user, current.project_id, 'deliverable', 'Eliminó el entregable «' + current.title + '»')
      await tx.query('DELETE FROM deliverables WHERE id = $1', [current.id])
    })
    res.status(204).end()
  })

  api.post('/evidences', uploadLimiter, upload.single('file'), async (req, res) => {
    const input = req.body || {}
    const title = field(input, 'title', 160, { required: true })
    const description = field(input, 'description', 3000)
    const url = field(input, 'url', 2000)
    const deliverableId = idField(input, 'deliverableId', { required: true })
    if (Boolean(url) === Boolean(req.file)) bad('Adjunta un archivo o introduce un enlace.')
    const normalizedUrl = url ? validUrl(url) : null
    let fileName = null
    if (req.file) {
      if (!req.file.size || req.file.size === 0) bad('El archivo adjunto está vacío.')
      fileName = sanitizeFilename(req.file.originalname)
      if (blockedUploadExtensions.test(fileName)) {
        bad('Tipo de archivo ejecutable no permitido por seguridad.')
      }
      if (!verifyMagicBytes(req.file.buffer, req.file.mimetype)) {
        bad('El contenido del archivo no coincide con el formato declarado.')
      }
    }
    const evidence = await db.transaction(async tx => {
      const deliverable = await first(tx, 'SELECT * FROM deliverables WHERE id = $1', [deliverableId])
      if (!deliverable) throw new HttpError(404, 'No se encontró este recurso.')
      const project = await requireProject(tx, req.user, deliverable.project_id, true)
      if (project.status === 'completed' && req.user.role !== 'instructor') {
        throw new HttpError(409, 'Este proyecto está completado; solo un instructor puede agregar evidencias.')
      }
      const result = await first(tx, `INSERT INTO evidences
        (id,deliverable_id,title,description,url,file_name,mime_type,file_data,status,author_id)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'submitted',$9) RETURNING id`, [
        randomUUID(), deliverable.id, title, description, normalizedUrl,
        fileName, req.file?.mimetype ?? null, req.file?.buffer ?? null, req.user.id,
      ])
      await logActivity(tx, req.user, deliverable.project_id, 'evidence', 'Subió la evidencia «' + title + '»')
      return publicRow(await first(tx, 'SELECT ' + evidenceFields + ' ' + evidenceQuery, [result.id]))
    })
    res.status(201).json(evidence)
  })

  api.get('/evidences/:id/file', async (req, res) => {
    const projectId = await evidenceProject(db, req.params.id)
    await requireProject(db, req.user, projectId)
    const evidence = await first(db, 'SELECT e.file_data,e.file_name,e.mime_type ' + evidenceQuery, [req.params.id])
    if (!evidence?.file_data) throw new HttpError(404, 'No se encontró este archivo.')
    const fileBuf = Buffer.from(evidence.file_data)
    if (req.query.inline === '1') {
      const mime = String(evidence.mime_type || '').toLowerCase()
      if ((previewableImages.has(mime) || mime === 'application/pdf') && verifyMagicBytes(fileBuf, mime)) {
        res.type(mime)
        res.set('Content-Disposition', 'inline')
        res.set('X-Frame-Options', 'SAMEORIGIN')
        res.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'self'; object-src 'none'")
        return res.send(fileBuf)
      }
      if (mime.startsWith('text/') || mime === 'application/json' || previewableTextExtensions.test(evidence.file_name || '')) {
        res.type('text/plain; charset=utf-8')
        res.set('Content-Disposition', 'inline')
        res.set('X-Frame-Options', 'SAMEORIGIN')
        res.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'self'; object-src 'none'")
        return res.send(fileBuf)
      }
    }
    res.attachment(evidence.file_name)
    res.type('application/octet-stream')
    res.send(fileBuf)
  })

  api.patch('/evidences/:id/review', requireInstructor, async (req, res) => {
    const input = req.body || {}
    const status = choice(input, 'status', ['approved', 'changes_requested'])
    const note = field(input, 'reviewNote', 3000, { required: status === 'changes_requested' })
    const evidence = await db.transaction(async tx => {
      const locked = await first(tx, 'SELECT e.id, d.project_id ' + evidenceQuery + ' FOR UPDATE', [req.params.id])
      if (!locked) throw new HttpError(404, 'No se encontró este recurso.')
      await requireProject(tx, req.user, locked.project_id, true)
      const row = await first(tx, `UPDATE evidences SET status=$2,review_note=$3 WHERE id=$1 RETURNING id,title`,
        [locked.id, status, note])
      if (!row) throw new HttpError(404, 'No se encontró este recurso.')
      await tx.query(`INSERT INTO evidence_reviews (id,evidence_id,status,review_note,reviewer_id)
        VALUES ($1,$2,$3,$4,$5)`, [randomUUID(), row.id, status, note, req.user.id])
      await logActivity(tx, req.user, locked.project_id, 'review',
        (status === 'approved' ? 'Aprobó' : 'Pidió ajustes en') + ' «' + row.title + '»')
      return publicRow(await first(tx, 'SELECT ' + evidenceFields + ' ' + evidenceQuery, [row.id]))
    })
    res.json(evidence)
  })

  api.delete('/evidences/:id', async (req, res) => {
    await db.transaction(async tx => {
      const row = await first(tx, 'SELECT e.id, e.title, e.author_id, e.status, d.project_id ' + evidenceQuery + ' FOR UPDATE', [req.params.id])
      if (!row) throw new HttpError(404, 'No se encontró este recurso.')
      const project = await requireProject(tx, req.user, row.project_id, true)
      if (project.status === 'completed' && req.user.role !== 'instructor') {
        throw new HttpError(409, 'Este proyecto está completado; solo un instructor puede eliminar evidencias.')
      }
      if (req.user.role !== 'instructor' && (row.author_id !== req.user.id || row.status === 'approved')) {
        throw new HttpError(403, 'No tienes permiso para eliminar esta evidencia.')
      }
      await logActivity(tx, req.user, row.project_id, 'evidence', 'Eliminó la evidencia «' + row.title + '»')
      await tx.query('DELETE FROM evidences WHERE id = $1', [row.id])
    })
    res.status(204).end()
  })
}
