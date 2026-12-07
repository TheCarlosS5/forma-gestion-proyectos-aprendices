import { randomUUID } from 'node:crypto'
import { databaseInfo, first, publicRow, rows } from './db.js'
import { publicUserFields } from './auth.js'
import { getAiStatus } from './ai.js'
import { HttpError } from './validation.js'

const accessibleTeams = `($2::boolean OR EXISTS (
  SELECT 1 FROM team_members tm WHERE tm.team_id = t.id AND tm.user_id = $1
))`
const accessibleProjects = `($2::boolean OR EXISTS (
  SELECT 1 FROM team_members tm WHERE tm.team_id = p.team_id AND tm.user_id = $1
))`
export const evidenceFields = `e.id,d.project_id,e.deliverable_id,e.title,e.description,e.url,e.file_name,
  e.mime_type,octet_length(e.file_data)::int AS file_size,e.status,e.author_id,e.created_at,e.review_note`

export async function requireProject(db, user, id, lock = false) {
  const project = await first(db, `SELECT p.* FROM projects p WHERE ${accessibleProjects} AND p.id = $3
    ${lock ? 'FOR UPDATE' : ''}`, [user.id, user.role === 'instructor', id])
  if (!project) throw new HttpError(404, 'No se encontró este proyecto.')
  return project
}

export async function workspace(db, user) {
  const params = [user.id, user.role === 'instructor']
  const queries = [
    `SELECT p.*, count(k.id)::int AS total_tasks, count(k.id) FILTER (WHERE k.status = 'completed')::int AS completed_tasks,
        CASE WHEN count(k.id) > 0 THEN round(100.0 * count(k.id) FILTER (WHERE k.status = 'completed') / count(k.id))::int END AS progress
      FROM projects p LEFT JOIN tasks k ON k.project_id = p.id WHERE ${accessibleProjects}
      GROUP BY p.id ORDER BY p.created_at DESC, p.due_date, p.name`,
    `SELECT t.* FROM teams t WHERE ${accessibleTeams} ORDER BY t.name`,
    `SELECT m.* FROM team_members m JOIN teams t ON t.id = m.team_id WHERE ${accessibleTeams}
      ORDER BY m.responsibility, m.user_id`,
    `SELECT ${publicUserFields} FROM users u WHERE $2::boolean OR u.id = $1 OR EXISTS (
      SELECT 1 FROM team_members m JOIN team_members mine ON mine.team_id = m.team_id
      WHERE mine.user_id = $1 AND m.user_id = u.id
    ) OR EXISTS (
      SELECT 1 FROM activity a JOIN projects p ON p.id = a.project_id
      JOIN team_members mine ON mine.team_id = p.team_id
      WHERE mine.user_id = $1 AND a.user_id = u.id
    ) OR EXISTS (
      SELECT 1 FROM evidences e JOIN deliverables d ON d.id = e.deliverable_id
      JOIN projects p ON p.id = d.project_id JOIN team_members mine ON mine.team_id = p.team_id
      WHERE mine.user_id = $1 AND e.author_id = u.id
    ) OR EXISTS (
      SELECT 1 FROM task_comments c JOIN tasks k ON k.id = c.task_id
      JOIN projects p ON p.id = k.project_id JOIN team_members mine ON mine.team_id = p.team_id
      WHERE mine.user_id = $1 AND c.author_id = u.id
    ) OR EXISTS (
      SELECT 1 FROM evidence_reviews r JOIN evidences e ON e.id = r.evidence_id
      JOIN deliverables d ON d.id = e.deliverable_id JOIN projects p ON p.id = d.project_id
      JOIN team_members mine ON mine.team_id = p.team_id
      WHERE mine.user_id = $1 AND r.reviewer_id = u.id
    ) OR EXISTS (
      SELECT 1 FROM ai_drafts a JOIN projects p ON p.id = a.project_id
      JOIN team_members mine ON mine.team_id = p.team_id
      WHERE mine.user_id = $1 AND a.author_id = u.id
    ) ORDER BY name`,
    `SELECT k.* FROM tasks k JOIN projects p ON p.id = k.project_id WHERE ${accessibleProjects} ORDER BY k.created_at, k.id`,
    `SELECT c.*, k.project_id FROM task_comments c JOIN tasks k ON k.id = c.task_id
      JOIN projects p ON p.id = k.project_id WHERE ${accessibleProjects} ORDER BY c.created_at ASC`,
    `SELECT d.* FROM deliverables d JOIN projects p ON p.id = d.project_id WHERE ${accessibleProjects}
      ORDER BY d.due_date ASC NULLS LAST, d.title`,
    `SELECT ${evidenceFields} FROM evidences e JOIN deliverables d ON d.id = e.deliverable_id
      JOIN projects p ON p.id = d.project_id WHERE ${accessibleProjects} ORDER BY e.created_at DESC`,
    `SELECT a.* FROM activity a JOIN projects p ON p.id = a.project_id WHERE ${accessibleProjects}
      ORDER BY a.created_at DESC LIMIT 120`,
    `SELECT a.* FROM ai_drafts a JOIN projects p ON p.id = a.project_id WHERE ${accessibleProjects} ORDER BY a.created_at DESC`,
    `SELECT r.* FROM evidence_reviews r JOIN evidences e ON e.id = r.evidence_id
      JOIN deliverables d ON d.id = e.deliverable_id JOIN projects p ON p.id = d.project_id
      WHERE ${accessibleProjects} ORDER BY r.created_at DESC`,
  ]
  const [
    [projects, teams, members, users, tasks, taskComments, deliverables, evidences, activity, aiDrafts, evidenceReviews],
    dbInfo,
    aiStatus,
  ] = await Promise.all([
    Promise.all(queries.map(async sql => (await rows(db, sql, params)).map(publicRow))),
    databaseInfo(db),
    getAiStatus(db),
  ])
  for (const team of teams) {
    team.members = members.filter(member => member.teamId === team.id).map(({ userId, responsibility }) => ({ userId, responsibility }))
  }
  return { projects, teams, users, tasks, taskComments, deliverables, evidences, activity, aiDrafts, evidenceReviews, dbInfo, aiStatus }
}

export async function logActivity(db, user, projectId, kind, message, taskId = null, nextStatus = null) {
  await db.query(`INSERT INTO activity (id,project_id,user_id,kind,message,task_id,next_status)
    VALUES ($1,$2,$3,$4,$5,$6,$7)`, [randomUUID(), projectId, user.id, kind, message, taskId, nextStatus])
}
