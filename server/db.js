import pg from 'pg'
import { PGlite } from '@electric-sql/pglite'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'

function maskConnectionString(connectionString) {
  try {
    const parsed = new URL(connectionString)
    if (parsed.password) parsed.password = '***'
    return parsed.href
  } catch {
    return 'postgresql://***'
  }
}

function needsSsl(connectionString) {
  if (process.env.DATABASE_SSL === 'true') return true
  try {
    const parsed = new URL(connectionString)
    if (parsed.searchParams.get('sslmode') === 'require') return true
    return /\.(render\.com|neon\.tech|supabase\.co)$/i.test(parsed.hostname)
  } catch {
    return false
  }
}

export async function openDatabase() {
  const connectionString = process.env.DATABASE_URL
  if (connectionString) {
    pg.types.setTypeParser(pg.types.builtins.DATE, value => value)
    const pool = new pg.Pool({
      connectionString,
      ...(needsSsl(connectionString) ? { ssl: { rejectUnauthorized: false } } : {}),
    })
    return {
      engine: 'postgresql',
      location: maskConnectionString(connectionString),
      query: (sql, params) => pool.query(sql, params),
      exec: sql => pool.query(sql),
      close: () => pool.end(),
      async transaction(work) {
        const client = await pool.connect()
        let txError
        try {
          await client.query('BEGIN')
          const result = await work(client)
          await client.query('COMMIT')
          return result
        } catch (error) {
          txError = error
          try {
            await client.query('ROLLBACK')
          } catch {
            // Preserve the original transaction error and release client as broken.
          }
          throw error
        } finally {
          client.release(txError)
        }
      },
    }
  }

  const target = process.env.PGLITE_DIR || '.data/postgres'
  if (target !== 'memory://') await mkdir(path.dirname(target), { recursive: true })
  const db = new PGlite(target)
  await db.waitReady
  db.engine = 'pglite'
  db.location = target
  return db
}

export async function databaseInfo(db) {
  const meta = await first(db, 'SELECT current_database() AS database, version() AS version')
  const pgVersion = meta?.version?.match(/PostgreSQL\s+([^\s,]+)/)?.[1] || 'PostgreSQL'
  return {
    connected: true,
    engine: db.engine === 'postgresql' ? 'PostgreSQL' : 'PostgreSQL (PGlite local)',
    external: db.engine === 'postgresql',
    database: meta?.database || 'forma',
    version: pgVersion,
    location: db.location || '.data/postgres',
  }
}

export async function migrate(db) {
  await db.exec(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'))
}

export async function rows(db, sql, params) {
  return (await db.query(sql, params)).rows
}

export async function first(db, sql, params) {
  return (await rows(db, sql, params))[0]
}

export function publicRow(row) {
  if (!row) return row
  return Object.fromEntries(Object.entries(row).map(([key, value]) => [
    key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
    key === 'due_date' && value instanceof Date ? value.toISOString().slice(0, 10) : value,
  ]))
}
