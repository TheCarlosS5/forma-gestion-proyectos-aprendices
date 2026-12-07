import { existsSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { databaseInfo, migrate, openDatabase, rows } from '../server/db.js'
import { provision } from '../server/seed.js'

if (existsSync('.env')) process.loadEnvFile('.env')

const reset = process.argv.includes('--reset')
if (reset && !process.env.DATABASE_URL) {
  const target = process.env.PGLITE_DIR || '.data/postgres'
  if (target !== 'memory://' && existsSync(target)) {
    await rm(target, { recursive: true, force: true })
    console.log('Base local reiniciada:', target)
  }
}

const db = await openDatabase()
try {
  await migrate(db)
  if (reset && process.env.DATABASE_URL) {
    await db.exec(`TRUNCATE TABLE ai_drafts, activity, evidence_reviews, evidences, deliverables, task_comments, tasks, projects, team_members, teams, sessions, users, app_metadata, app_settings CASCADE`)
    console.log('Tablas de PostgreSQL vaciadas para reinicializar.')
  }
  await provision(db)

  const info = await databaseInfo(db)
  const counts = await rows(db, `
    SELECT 'users' AS tabla, count(*)::int AS total FROM users
    UNION ALL SELECT 'teams', count(*)::int FROM teams
    UNION ALL SELECT 'projects', count(*)::int FROM projects
    UNION ALL SELECT 'tasks', count(*)::int FROM tasks
    UNION ALL SELECT 'task_comments', count(*)::int FROM task_comments
    UNION ALL SELECT 'deliverables', count(*)::int FROM deliverables
    UNION ALL SELECT 'evidences', count(*)::int FROM evidences
    UNION ALL SELECT 'ai_drafts', count(*)::int FROM ai_drafts
    UNION ALL SELECT 'activity', count(*)::int FROM activity
  `)

  console.log('\nConexión verificada:', info.engine, '| BD:', info.database, '| Versión:', info.version)
  console.table(counts)
} finally {
  await db.close()
}
