import { randomUUID } from 'node:crypto'
import { first, publicRow } from './db.js'
import { HttpError, bad, choice, colorField, dateField, field, iconField, idField, mergePatch, optionalId, requireInstructor } from './validation.js'
import { logActivity, requireProject } from './workspace.js'

const statuses = ['pending', 'in_progress', 'review', 'completed']
const statusLabels = { pending: 'Pendiente', in_progress: 'En proceso', review: 'En revisión', completed: 'Completado' }

async function existingTeam(db, id, lock = '') {
  const team = await first(db, 'SELECT * FROM teams WHERE id = $1 ' + lock, [id])
  if (!team) throw new HttpError(404, 'No se encontró este equipo.')
  return team
}

function teamMembers(input) {
  if (!Array.isArray(input) || input.length > 50) bad('Introduce una lista válida de integrantes.')
  const members = input.map(item => {
    if (!item || typeof item !== 'object') bad('Selecciona un integrante válido.')
    return {
      userId: field(item, 'userId', 80, { required: true }),
      responsibility: field(item, 'responsibility', 120),
    }
  })
  if (new Set(members.map(member => member.userId)).size !== members.length) bad('Hay integrantes repetidos.')
  return members
}

async function saveMembers(db, teamId, members) {
  await db.query('DELETE FROM team_members WHERE team_id = $1', [teamId])
  for (const member of members) {
    const row = await first(db, `INSERT INTO team_members (team_id,user_id,responsibility)
      SELECT $1,id,$3 FROM users WHERE id = $2 RETURNING user_id`, [teamId, member.userId, member.responsibility])
    if (!row) bad('Uno de los integrantes no existe.')
  }
  await db.query(`UPDATE tasks k SET assignee_id = NULL, updated_at = now()
    FROM projects p WHERE k.project_id = p.id AND p.team_id = $1 AND k.assignee_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM team_members m WHERE m.team_id = p.team_id AND m.user_id = k.assignee_id)`, [teamId])
}

function projectFields(input) {
  return [
    field(input, 'name', 130, { required: true }), field(input, 'description', 2500),
    field(input, 'category', 80, { fallback: 'Formación' }),
    idField(input, 'teamId', { required: true }), dateField(input, 'dueDate'),
    colorField(input, 'color', 'violet'), iconField(input, 'icon', 'folder'),
    choice(input, 'status', ['active', 'paused', 'completed'], 'active'),
    field(input, 'ficha', 40),
    field(input, 'sprint', 40, { fallback: 'Sprint 1' }),
  ]
}

function taskFields(input) {
  return [
    field(input, 'title', 180, { required: true }), field(input, 'description', 8000),
    choice(input, 'status', statuses, 'pending'), choice(input, 'priority', ['low', 'medium', 'high'], 'medium'),
    optionalId(input, 'assigneeId'), dateField(input, 'dueDate'), field(input, 'blockedReason', 600),
  ]
}

async function validateAssignee(db, teamId, assigneeId) {
  if (assigneeId && !await first(db, 'SELECT user_id FROM team_members WHERE team_id = $1 AND user_id = $2', [teamId, assigneeId])) {
    bad('Selecciona a un integrante del equipo.')
  }
}

function forEditing(row, updates) {
  return mergePatch(publicRow(row), updates)
}

function assertProjectWritable(project, user) {
  if (project.status === 'completed' && user.role !== 'instructor') {
    throw new HttpError(409, 'Este proyecto está completado; solo un instructor puede modificar sus tareas.')
  }
}

export function registerProjectRoutes(api, db) {
  api.post('/teams', requireInstructor, async (req, res) => {
    const team = await db.transaction(async tx => {
      const id = randomUUID()
      const input = req.body || {}
      const members = teamMembers(input.members ?? [])
      const row = await first(tx, 'INSERT INTO teams (id, name, description, color) VALUES ($1,$2,$3,$4) RETURNING *', [
        id, field(input, 'name', 120, { required: true }), field(input, 'description', 1500),
        colorField(input, 'color', 'violet'),
      ])
      await saveMembers(tx, id, members)
      return { ...publicRow(row), members }
    })
    res.status(201).json(team)
  })

  api.patch('/teams/:id', requireInstructor, async (req, res) => {
    const team = await db.transaction(async tx => {
      const current = await existingTeam(tx, req.params.id, 'FOR UPDATE')
      const input = mergePatch(current, req.body || {})
      const row = await first(tx, 'UPDATE teams SET name=$2,description=$3,color=$4 WHERE id=$1 RETURNING *', [
        current.id, field(input, 'name', 120, { required: true }), field(input, 'description', 1500),
        colorField(input, 'color', current.color || 'violet'),
      ])
      if (input.members !== undefined) {
        await saveMembers(tx, current.id, teamMembers(input.members))
      }
      const members = (await tx.query('SELECT user_id,responsibility FROM team_members WHERE team_id = $1 ORDER BY responsibility,user_id', [current.id])).rows.map(publicRow)
      return { ...publicRow(row), members }
    })
    res.json(team)
  })

  api.delete('/teams/:id', requireInstructor, async (req, res) => {
    await db.transaction(async tx => {
      await existingTeam(tx, req.params.id, 'FOR UPDATE')
      const linked = await first(tx, 'SELECT id, name FROM projects WHERE team_id = $1 LIMIT 1', [req.params.id])
      if (linked) throw new HttpError(409, `No se puede eliminar: el equipo tiene asignado el proyecto «${linked.name}».`)
      await tx.query('DELETE FROM teams WHERE id = $1', [req.params.id])
    })
    res.status(204).end()
  })

  api.post('/projects', requireInstructor, async (req, res) => {
    const input = projectFields(req.body || {})
    const project = await db.transaction(async tx => {
      await existingTeam(tx, input[3], 'FOR SHARE')
      const row = await first(tx, `INSERT INTO projects (id,name,description,category,team_id,due_date,color,icon,status,ficha,sprint)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`, [randomUUID(), ...input])
      await logActivity(tx, req.user, row.id, 'project', 'Creó el proyecto «' + row.name + '»')
      return { ...publicRow(row), progress: null, totalTasks: 0, completedTasks: 0 }
    })
    res.status(201).json(project)
  })

  api.patch('/projects/:id', requireInstructor, async (req, res) => {
    const project = await db.transaction(async tx => {
      const current = await requireProject(tx, req.user, req.params.id, true)
      const input = projectFields(forEditing(current, req.body))
      await existingTeam(tx, input[3], 'FOR SHARE')
      const row = await first(tx, `UPDATE projects SET name=$2,description=$3,category=$4,team_id=$5,
        due_date=$6,color=$7,icon=$8,status=$9,ficha=$10,sprint=$11 WHERE id=$1 RETURNING *`, [current.id, ...input])
      if (current.team_id !== row.team_id) {
        await tx.query(`UPDATE tasks SET assignee_id=NULL,updated_at=now()
          WHERE project_id=$1 AND assignee_id IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM team_members m WHERE m.team_id=$2 AND m.user_id=tasks.assignee_id
          )`, [row.id, row.team_id])
      }
      await logActivity(tx, req.user, row.id, 'project', 'Actualizó el proyecto «' + row.name + '»')
      return publicRow(row)
    })
    res.json(project)
  })

  api.delete('/projects/:id', requireInstructor, async (req, res) => {
    await db.transaction(async tx => {
      const current = await requireProject(tx, req.user, req.params.id, true)
      await tx.query('DELETE FROM projects WHERE id = $1', [current.id])
    })
    res.status(204).end()
  })

  api.post('/tasks', async (req, res) => {
    const input = req.body || {}
    const projectId = idField(input, 'projectId', { required: true })
    const fields = taskFields(input)
    const task = await db.transaction(async tx => {
      const project = await requireProject(tx, req.user, projectId, true)
      assertProjectWritable(project, req.user)
      await existingTeam(tx, project.team_id, 'FOR SHARE')
      await validateAssignee(tx, project.team_id, fields[4])
      const row = await first(tx, `INSERT INTO tasks (id,project_id,title,description,status,priority,assignee_id,due_date,blocked_reason)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`, [randomUUID(), project.id, ...fields])
      await logActivity(tx, req.user, row.project_id, 'task', 'Creó «' + row.title + '»', row.id, row.status)
      return publicRow(row)
    })
    res.status(201).json(task)
  })

  api.patch('/tasks/:id', async (req, res) => {
    const task = await db.transaction(async tx => {
      const taskRef = await first(tx, 'SELECT project_id FROM tasks WHERE id = $1', [req.params.id])
      if (!taskRef) throw new HttpError(404, 'No se encontró este recurso.')
      const project = await requireProject(tx, req.user, taskRef.project_id, true)
      assertProjectWritable(project, req.user)
      await existingTeam(tx, project.team_id, 'FOR SHARE')
      const previous = await first(tx, 'SELECT * FROM tasks WHERE id = $1 FOR UPDATE', [req.params.id])
      if (!previous) throw new HttpError(404, 'No se encontró este recurso.')
      const fields = taskFields(forEditing(previous, req.body))
      await validateAssignee(tx, project.team_id, fields[4])
      const row = await first(tx, `UPDATE tasks SET title=$2,description=$3,status=$4,priority=$5,
        assignee_id=$6,due_date=$7,blocked_reason=$8,updated_at=now() WHERE id=$1 RETURNING *`, [previous.id, ...fields])
      const changed = previous.status !== row.status
      const message = changed ? 'Movió «' + row.title + '» a ' + statusLabels[row.status] : 'Actualizó «' + row.title + '»'
      await logActivity(tx, req.user, row.project_id, 'task', message, row.id, changed ? row.status : null)
      return publicRow(row)
    })
    res.json(task)
  })

  api.delete('/tasks/:id', async (req, res) => {
    await db.transaction(async tx => {
      const taskRef = await first(tx, 'SELECT project_id FROM tasks WHERE id = $1', [req.params.id])
      if (!taskRef) throw new HttpError(404, 'No se encontró este recurso.')
      const project = await requireProject(tx, req.user, taskRef.project_id, true)
      assertProjectWritable(project, req.user)
      const task = await first(tx, 'SELECT id, project_id, title, assignee_id FROM tasks WHERE id = $1 FOR UPDATE', [req.params.id])
      if (!task) throw new HttpError(404, 'No se encontró este recurso.')
      if (req.user.role !== 'instructor' && task.assignee_id !== req.user.id) {
        throw new HttpError(403, 'Solo un instructor o la persona responsable puede eliminar esta tarea.')
      }
      await logActivity(tx, req.user, task.project_id, 'task', 'Eliminó la tarea «' + task.title + '»')
      await tx.query('DELETE FROM tasks WHERE id = $1', [task.id])
    })
    res.status(204).end()
  })

  api.post('/tasks/:id/comments', async (req, res) => {
    const input = req.body || {}
    const body = field(input, 'body', 2000, { required: true })
    const comment = await db.transaction(async tx => {
      const task = await first(tx, 'SELECT id, project_id, title FROM tasks WHERE id = $1', [req.params.id])
      if (!task) throw new HttpError(404, 'No se encontró este recurso.')
      const project = await requireProject(tx, req.user, task.project_id, true)
      assertProjectWritable(project, req.user)
      const row = await first(tx, `INSERT INTO task_comments (id,task_id,author_id,body)
        VALUES ($1,$2,$3,$4) RETURNING *`, [randomUUID(), task.id, req.user.id, body])
      await logActivity(tx, req.user, task.project_id, 'task', 'Comentó en «' + task.title + '»', task.id)
      return { ...publicRow(row), projectId: task.project_id }
    })
    res.status(201).json(comment)
  })
}
