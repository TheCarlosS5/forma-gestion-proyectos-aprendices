import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bot, Moon, RefreshCw, RotateCcw, Send, Sparkles, Sun, X } from 'lucide-react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import { api, onUnauthorized } from './api.js'
import { Projects, Teams, Tasks, Evidence, Assistant } from './modules.jsx'
import { useCooldown } from './useCooldown.js'
import './app.css'

gsap.registerPlugin(useGSAP)

const routes = [
  { id: 'inicio', label: 'Inicio', icon: 'space_dashboard' },
  { id: 'proyectos', label: 'Proyectos', icon: 'folder_open', page: Projects },
  { id: 'tareas', label: 'Tareas', icon: 'view_kanban', page: Tasks },
  { id: 'equipos', label: 'Equipos', icon: 'group', page: Teams },
  { id: 'evidencias', label: 'Evidencias', icon: 'fact_check', page: Evidence },
  { id: 'asistente', label: 'Asistente IA', icon: 'auto_awesome', page: Assistant },
]

const demoPassword = 'FormaDemo2026!'
const demoEmail = (role) => role === 'learner' ? 'aprendiz@forma.demo' : 'instructor@forma.demo'
const dateShort = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })
const dateLong = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })
const activityDate = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

function Icon({ name, filled = false, className = '' }) {
  return <span aria-hidden="true" className={`material-symbols-outlined ${filled ? 'icon-filled' : ''} ${className}`}>{name}</span>
}

function Logo() {
  return <div className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></div>
}

function routeHref(route, projectId, params) {
  const path = route === 'inicio' ? '/' : `/${route}`
  const search = typeof params === 'string'
    ? new URLSearchParams({ intent: params })
    : params && typeof params === 'object'
      ? new URLSearchParams(Object.entries(params).filter(([, v]) => v))
      : null
  const qs = search?.toString()
  return `#${path}${projectId ? `/${encodeURIComponent(projectId)}` : ''}${qs ? `?${qs}` : ''}`
}

function readRoute() {
  const [path, query] = window.location.hash.slice(1).split('?')
  const [section, projectId] = path.split('/').filter(Boolean)
  const route = routes.some((entry) => entry.id === section) ? section : 'inicio'
  let decodedProject = null
  try {
    if (projectId) decodedProject = decodeURIComponent(projectId)
  } catch {
    decodedProject = null
  }
  const params = new URLSearchParams(query)
  return { route, projectId: decodedProject, intent: params.get('intent'), status: params.get('status') }
}

function asDate(value) {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value)
}

function displayDate(value, formatter = dateShort) {
  if (!value) return 'Sin fecha'
  const date = asDate(value)
  return Number.isNaN(date.getTime()) ? 'Sin fecha' : formatter.format(date)
}

function localDay() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

function toneFor(color = '', icon = '') {
  const value = String(color).toLowerCase()
  if (/green|emerald|mint|teal|verde/.test(value) || icon === 'eco') return 'green'
  if (/orange|amber|peach|naranja/.test(value) || icon === 'storefront') return 'orange'
  if (/blue|sky|cyan|azul/.test(value)) return 'cyan'
  return 'purple'
}

const projectIcons = {
  eco: 'eco', sprout: 'eco', leaf: 'eco', school: 'school', book: 'school', education: 'school',
  storefront: 'storefront', store: 'storefront', shopping_bag: 'shopping_bag',
  code: 'code', terminal: 'terminal', design_services: 'design_services', palette: 'design_services',
  insights: 'insights', public: 'public', globe: 'public', rocket: 'rocket_launch', rocket_launch: 'rocket_launch',
  devices: 'devices', storage: 'storage', groups: 'group', users: 'group', lightbulb: 'lightbulb',
}

function ProjectMark({ project }) {
  const icon = projectIcons[project.icon] || 'folder_open'
  return <span className={`feature-icon tone-${toneFor(project.color, icon)}`}><Icon name={icon} /></span>
}

function Avatar({ user, size = '' }) {
  const initials = user?.initials || (user?.name ?? '?').split(' ').slice(0, 2).map((part) => part[0]).join('')
  return <span aria-hidden="true" className={`avatar tone-${toneFor(user?.color)} ${size}`}>{initials}</span>
}

function SectionLink({ route, children, projectId }) {
  return <a className="section-link" href={routeHref(route, projectId)}>{children}<Icon name="arrow_forward" /></a>
}

function Metrics({ projects, tasks, nextDeliveries }) {
  const totalTasks = tasks.length
  const completed = tasks.filter((task) => task.status === 'completed').length
  const pendingReview = tasks.filter((task) => task.status === 'review').length
  const active = projects.filter((project) => project.status === 'active').length
  const metrics = [
    { label: 'Proyectos activos', value: active, icon: 'folder_open', tone: 'purple', route: 'proyectos', note: `${projects.length} en total` },
    { label: 'Tareas completadas', value: completed, icon: 'task_alt', tone: 'green', route: 'tareas', params: { status: 'completed' }, note: `de ${totalTasks} tareas` },
    { label: 'Tareas en revisión', value: pendingReview, icon: 'pending_actions', tone: 'orange', route: 'tareas', params: { status: 'review' }, note: 'Por validar' },
    { label: 'Próximas entregas', value: nextDeliveries.length, icon: 'event_upcoming', tone: 'cyan', route: 'evidencias', note: 'Desde hoy' },
  ]

  return <section className="metric-grid" aria-label="Indicadores del espacio de trabajo">
    {metrics.map((metric) => <a className="metric-card gsap-card" href={routeHref(metric.route, null, metric.params)} key={metric.label}>
      <div className="metric-top"><span className={`feature-icon tone-${metric.tone}`}><Icon name={metric.icon} /></span><Icon name="north_east" className="metric-arrow" /></div>
      <span className="metric-label">{metric.label}</span>
      <div className="metric-bottom"><strong>{metric.value}</strong><span>{metric.note}</span></div>
    </a>)}
  </section>
}

function TaskStatusChart({ tasks, evidences }) {
  const total = tasks.length
  const segments = [
    { key: 'completed', label: 'Completado', color: 'var(--green)', count: tasks.filter((t) => t.status === 'completed').length },
    { key: 'review', label: 'En revisión', color: 'var(--orange)', count: tasks.filter((t) => t.status === 'review').length },
    { key: 'in_progress', label: 'En proceso', color: 'var(--accent)', count: tasks.filter((t) => t.status === 'in_progress').length },
    { key: 'pending', label: 'Pendiente', color: 'var(--md-sys-color-outline)', count: tasks.filter((t) => t.status === 'pending').length },
  ]
  const radius = 42
  const circumference = 2 * Math.PI * radius
  let offset = 0
  const completionPct = total ? Math.round((segments[0].count / total) * 100) : 0
  const approvedEvidences = evidences.filter((e) => e.status === 'approved').length

  return <section className="overview-panel chart-panel gsap-panel" aria-labelledby="chart-title">
    <div className="overview-head">
      <div><h2 id="chart-title">Distribución de tareas</h2><p>Estado en tiempo real desde PostgreSQL</p></div>
      <SectionLink route="tareas">Abrir Kanban</SectionLink>
    </div>
    <div className="chart-body">
      <div className="donut-wrap">
        <svg viewBox="0 0 110 110" className="donut-svg" role="img" aria-label={`Progreso general: ${completionPct}% completado`}>
          <circle cx="55" cy="55" r={radius} fill="none" stroke="var(--md-sys-color-surface-container-highest)" strokeWidth="12" />
          {total > 0 && segments.map((seg) => {
            if (!seg.count) return null
            const dash = (seg.count / total) * circumference
            const dashArray = `${dash} ${circumference - dash}`
            const dashOffset = -offset
            offset += dash
            return <circle key={seg.key} cx="55" cy="55" r={radius} fill="none" stroke={seg.color} strokeWidth="12"
              strokeDasharray={dashArray} strokeDashoffset={dashOffset} strokeLinecap="butt"
              transform="rotate(-90 55 55)" />
          })}
        </svg>
        <div className="donut-center">
          <strong>{completionPct}%</strong>
          <span>avance</span>
        </div>
      </div>
      <div className="chart-legend">
        {segments.map((seg) => (
          <a key={seg.key} className="legend-row" href={routeHref('tareas')}>
            <span className="legend-dot" style={{ background: seg.color }} />
            <span className="legend-label">{seg.label}</span>
            <strong>{seg.count}</strong>
          </a>
        ))}
        <div className="legend-foot">
          <span>Evidencias aprobadas: <strong>{approvedEvidences}</strong> de {evidences.length}</span>
        </div>
      </div>
    </div>
  </section>
}

function ProjectOverview({ projects, teams }) {
  const teamMap = new Map(teams.map((team) => [team.id, team]))
  const shownProjects = [...projects]
    .sort((a, b) => Number(b.status === 'active') - Number(a.status === 'active'))
    .slice(0, 5)

  return <section className="overview-panel gsap-panel" aria-labelledby="overview-title">
    <div className="overview-head">
      <div><h2 id="overview-title">Avance de proyectos</h2><p>Progreso de las tareas por proyecto</p></div>
      <SectionLink route="proyectos">Ver todos</SectionLink>
    </div>
    <div className="project-overview-list">
      {shownProjects.length ? shownProjects.map((project) => {
        const percent = Math.max(0, Math.min(100, Number(project.progress) || 0))
        const countLabel = project.totalTasks ? `${project.completedTasks} de ${project.totalTasks} tareas` : 'Sin tareas'
        const teamName = teamMap.get(project.teamId)?.name
        const subtitle = [teamName, project.category, project.sprint].filter(Boolean).join(' · ') || 'Proyecto formativo'
        return <a className="project-overview-row" href={routeHref('proyectos', project.id)} key={project.id}>
          <ProjectMark project={project} />
          <div className="project-overview-title"><h3>{project.name}</h3><span>{subtitle}</span></div>
          <div className={`overview-progress tone-${toneFor(project.color, project.icon)}`}>
            <div><span>{countLabel}</span>{project.totalTasks > 0 && <strong>{percent}%</strong>}</div>
            <progress value={percent} max="100" aria-label={`Avance de ${project.name}`} />
          </div>
          <Icon name="chevron_right" className="project-arrow" />
        </a>
      }) : <p className="empty-line">Los proyectos que tengas asignados aparecerán aquí.</p>}
    </div>
  </section>
}

function DeliveryOverview({ deliveries, projectMap }) {
  return <section className="overview-panel gsap-panel" aria-labelledby="deliveries-title">
    <div className="overview-head">
      <div><h2 id="deliveries-title">Próximas entregas</h2><p>Ordenadas por fecha límite</p></div>
      <SectionLink route="evidencias">Ver todas</SectionLink>
    </div>
    <div className="delivery-overview-list">
      {deliveries.length ? deliveries.slice(0, 5).map((delivery) => {
        const date = asDate(delivery.dueDate)
        const [day, month] = dateShort.formatToParts(date).filter(({ type }) => type === 'day' || type === 'month').map(({ value }) => value)
        return <a className="delivery-overview-row" href={routeHref('evidencias', delivery.projectId)} key={delivery.id}>
          <div className="delivery-date"><strong>{day}</strong><span>{month.replace('.', '')}</span></div>
          <div className="delivery-text"><h3>{delivery.title}</h3><span>{projectMap.get(delivery.projectId)?.name}</span></div>
        </a>
      }) : <p className="empty-line">No hay entregas previstas.</p>}
    </div>
  </section>
}

function ActivityOverview({ activity, projects, users }) {
  const [expanded, setExpanded] = useState(false)
  const [kindFilter, setKindFilter] = useState('all')
  const people = new Map(users.map((user) => [user.id, user]))
  const filtered = useMemo(() => {
    const base = kindFilter === 'all' ? activity : activity.filter((e) => e.kind === kindFilter)
    return [...base].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  }, [activity, kindFilter])

  return <section className="overview-panel activity-panel gsap-panel" aria-labelledby="activity-title">
    <div className="overview-head">
      <div><h2 id="activity-title">Actividad reciente</h2><p>Actualizaciones registradas en la base de datos</p></div>
      <div className="activity-controls">
        <div className="activity-pills" role="group" aria-label="Filtrar actividad">
          {[['all', 'Todo'], ['task', 'Tareas'], ['evidence', 'Evidencias'], ['review', 'Revisiones'], ['project', 'Proyectos'], ['deliverable', 'Entregables']].map(([key, label]) => (
            <button key={key} type="button" className="pill-filter" aria-pressed={kindFilter === key} onClick={() => setKindFilter(key)}>{label}</button>
          ))}
        </div>
        {filtered.length > 5 && <button className="section-link" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>{expanded ? 'Ver menos' : 'Ver más'}<Icon name={expanded ? 'expand_less' : 'expand_more'} /></button>}
      </div>
    </div>
    <div className="activity-list">
      {filtered.length ? filtered.slice(0, expanded ? undefined : 5).map((event) => <a href={routeHref('proyectos', event.projectId)} className="activity-row" key={event.id}>
        <Avatar user={people.get(event.userId)} />
        <div><span className="activity-message">{event.message}</span><small>{[people.get(event.userId)?.name, projects.get(event.projectId)?.name].filter(Boolean).join(' · ')}</small></div>
        <time dateTime={event.createdAt}>{displayDate(event.createdAt, activityDate)}</time>
      </a>) : <p className="empty-line">No hay movimientos registrados para este filtro.</p>}
    </div>
  </section>
}

function Dashboard({ data, user }) {
  const [teamFilter, setTeamFilter] = useState('')
  const dashRef = useRef(null)

  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.gsap-card', {
        y: 10,
        opacity: 0,
        duration: 0.24,
        stagger: 0.04,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })
      gsap.from('.gsap-panel', {
        y: 12,
        opacity: 0,
        duration: 0.28,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })
    })
  }, { scope: dashRef })

  const visibleProjects = useMemo(() => (
    teamFilter ? data.projects.filter((project) => project.teamId === teamFilter) : data.projects
  ), [data.projects, teamFilter])
  const projectIds = useMemo(() => new Set(visibleProjects.map((p) => p.id)), [visibleProjects])
  const visibleTasks = useMemo(() => data.tasks.filter((t) => projectIds.has(t.projectId)), [data.tasks, projectIds])
  const visibleDeliverables = useMemo(() => data.deliverables.filter((d) => projectIds.has(d.projectId)), [data.deliverables, projectIds])
  const visibleEvidences = useMemo(() => data.evidences.filter((e) => projectIds.has(e.projectId)), [data.evidences, projectIds])
  const visibleActivity = useMemo(() => data.activity.filter((a) => projectIds.has(a.projectId)), [data.activity, projectIds])

  const projectMap = new Map(data.projects.map((project) => [project.id, project]))
  const today = localDay()
  const nextDeliveries = visibleDeliverables.filter((item) => item.dueDate && item.dueDate.slice(0, 10) >= today)
    .sort((a, b) => String(a.dueDate).localeCompare(b.dueDate))
  const firstName = user.name.trim().split(/\s+/)[0]

  return <div className="dashboard" ref={dashRef}>
    <section className="welcome-banner" aria-labelledby="dashboard-title">
      <div className="welcome-art" aria-hidden="true" />
      <div className="welcome-content">
        <p className="welcome-date"><Icon name="calendar_today" />{dateLong.format(new Date())}</p>
        <h1 id="dashboard-title">Hola, {firstName}.</h1>
        <p className="welcome-copy">Consulta el avance de tus proyectos formativos, gestiona el tablero Kanban y genera borradores asistidos con Google AI Studio.</p>
        <div className="welcome-actions">
          {user.role === 'instructor'
            ? <a className="btn btn-primary hero-button" href={routeHref('proyectos', null, 'nuevo')}><Icon name="add" /> Nuevo proyecto</a>
            : <a className="btn btn-primary hero-button" href={routeHref('proyectos')}>Ver proyectos <Icon name="arrow_forward" /></a>}
          <a className="btn btn-tonal hero-button" href={routeHref('asistente')}><Icon name="auto_awesome" /> Asistente IA</a>
          {data.teams.length > 1 && (
            <select className="dashboard-team-filter" aria-label="Filtrar tablero por equipo" value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)}>
              <option value="">Todos los equipos ({data.teams.length})</option>
              {data.teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
            </select>
          )}
        </div>
      </div>
    </section>
    <Metrics projects={visibleProjects} tasks={visibleTasks} nextDeliveries={nextDeliveries} />
    <div className="dashboard-overview">
      <ProjectOverview projects={visibleProjects} teams={data.teams} />
      <TaskStatusChart tasks={visibleTasks} evidences={visibleEvidences} />
    </div>
    <div className="dashboard-bottom">
      <DeliveryOverview deliveries={nextDeliveries} projectMap={projectMap} />
      <ActivityOverview activity={visibleActivity} projects={projectMap} users={data.users} />
    </div>
  </div>
}

function Login({ demo, onLogin }) {
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const cooldown = useCooldown()
  async function submit(email, password) {
    if (busy || cooldown.active) return
    const trimmedEmail = String(email || '').trim()
    if (!trimmedEmail || !String(password || '').trim()) {
      setNotice('Ingresa tu correo electrónico y contraseña.')
      return
    }
    setBusy(true)
    setNotice('')
    try {
      await onLogin(trimmedEmail, password)
    } catch (error) {
      if (error.status === 429 && error.retryAfter) cooldown.start(error.retryAfter)
      setNotice(error.message)
    } finally {
      setBusy(false)
    }
  }

  return <div className="session-screen">
    <main className="login-card">
      <div className="brand"><Logo /><span>Forma<small>Seguimiento ADSO</small></span></div>
      <h1>Iniciar sesión</h1>
      <p>Accede a tus proyectos formativos, tablero Kanban y evidencias.</p>
      <form className="login-form" onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        void submit(form.get('email'), form.get('password'))
      }}>
        <label>Correo electrónico<input type="email" name="email" autoComplete="username" maxLength={254} required /></label>
        <label>Contraseña<input type="password" name="password" autoComplete="current-password" maxLength={256} required /></label>
        {notice && <p className="app-error" role="alert">{notice}{cooldown.active ? ` (${cooldown.remaining}s)` : ''}</p>}
        <button className="btn btn-primary" disabled={busy || cooldown.active}>
          {busy ? 'Ingresando…' : cooldown.active ? `Espera ${cooldown.remaining}s` : 'Ingresar'}
        </button>
      </form>
      {demo && <div className="login-demo"><span>Explorar la demostración</span>
        <button className="btn btn-outline" type="button" disabled={busy || cooldown.active} onClick={() => submit(demoEmail('instructor'), demoPassword)}>Instructor</button>
        <button className="btn btn-outline" type="button" disabled={busy || cooldown.active} onClick={() => submit(demoEmail('learner'), demoPassword)}>Aprendiz</button>
      </div>}
    </main>
  </div>
}

function SideNavigation({ current, menuOpen, dbInfo, onNavigate, onClose }) {
  const dbLabel = dbInfo ? `${dbInfo.engine}` : 'PostgreSQL'
  const navRef = useRef(null)
  useEffect(() => {
    if (menuOpen) navRef.current?.querySelector('a')?.focus()
  }, [menuOpen])
  return <>
    {menuOpen && <button type="button" className="mobile-backdrop" aria-label="Cerrar navegación" onClick={onClose} />}
    <aside ref={navRef} className={`side-navigation ${menuOpen ? 'side-navigation-open' : ''}`}
      role={menuOpen ? 'dialog' : undefined} aria-modal={menuOpen ? 'true' : undefined}
      aria-label="Navegación principal">
      <a className="brand" href={routeHref('inicio')} onClick={onNavigate}><Logo /><span>Forma<small>Gestión de proyectos</small></span></a>
      <div className="navigation-group">
        <span className="navigation-caption">Espacio de trabajo</span>
        <nav>
          {routes.slice(0, -1).map((item) => <a key={item.id} className="nav-link" href={routeHref(item.id)} aria-current={current === item.id ? 'page' : undefined} onClick={onNavigate}><Icon name={item.icon} filled={current === item.id} /><span>{item.label}</span></a>)}
        </nav>
      </div>
      <div className="navigation-group navigation-assistant">
        <nav><a className="nav-link" href={routeHref('asistente')} aria-current={current === 'asistente' ? 'page' : undefined} onClick={onNavigate}><Icon name="auto_awesome" filled={current === 'asistente'} /><span>Asistente IA</span></a></nav>
      </div>
      <div className="side-footer" title={dbInfo ? `${dbInfo.engine} · BD: ${dbInfo.database} · v${dbInfo.version}` : 'Base de datos PostgreSQL'}>
        <span className="db-dot" aria-hidden="true" />
        <span>{dbLabel}</span>
      </div>
    </aside>
  </>
}

function CompactNavigation({ current }) {
  const items = routes.filter((item) => ['inicio', 'proyectos', 'equipos', 'evidencias'].includes(item.id))
  return <nav className="compact-navigation" aria-label="Destinos principales">
    {items.map((item) => <a key={item.id} href={routeHref(item.id)} aria-current={current === item.id ? 'page' : undefined}>
      <span><Icon name={item.icon} filled={current === item.id} /></span>{item.label}
    </a>)}
  </nav>
}

function SearchDialog({ data, onSelect, dialogRef }) {
  const [query, setQuery] = useState('')
  const terms = query.trim().toLocaleLowerCase('es')
  const matches = [
    ...data.projects.map((project) => ({ id: project.id, name: project.name, type: 'Proyecto', icon: 'folder_open', route: 'proyectos', projectId: project.id })),
    ...data.tasks.map((task) => ({ id: task.id, name: task.title, type: 'Tarea', icon: 'task_alt', route: 'tareas', projectId: task.projectId })),
    ...data.teams.map((team) => ({ id: team.id, name: team.name, type: 'Equipo', icon: 'group', route: 'equipos' })),
    ...data.deliverables.map((del) => ({ id: del.id, name: del.title, type: 'Entregable', icon: 'fact_check', route: 'evidencias', projectId: del.projectId })),
  ].filter((entry) => entry.name.toLocaleLowerCase('es').includes(terms)).slice(0, 10)

  return <dialog className="workspace-search" ref={dialogRef} aria-label="Buscar en el espacio" onClose={() => setQuery('')} onClick={(event) => {
    if (event.target === event.currentTarget) event.currentTarget.close()
  }}>
    <div className="search-box">
      <div className="search-input-row"><Icon name="search" /><input aria-label="Buscar proyectos, tareas o equipos" placeholder="Buscar proyectos, tareas, entregables o equipos…" value={query} onChange={(event) => setQuery(event.target.value)} autoFocus /><button type="button" className="icon-button" aria-label="Cerrar búsqueda" onClick={() => dialogRef.current.close()}><Icon name="close" /></button></div>
      <div className="search-result-list">
        {matches.map((entry) => <button type="button" className="search-result" key={`${entry.route}-${entry.id}`} onClick={() => {
          dialogRef.current.close()
          onSelect(entry.route, entry.projectId)
        }}><Icon name={entry.icon} /><span>{entry.name}</span><small>{entry.type}</small></button>)}
        {!matches.length && <p className="empty-line">No se encontraron resultados.</p>}
      </div>
    </div>
  </dialog>
}

const INSTRUCTOR_SUGGESTIONS = [
  '¿Qué evidencias están pendientes por revisar?',
  '¿Qué tareas están bloqueadas o vencidas?',
  'Dame el resumen de avance por proyecto y ficha',
  'Guía rápida para evaluar la rúbrica',
]

const LEARNER_SUGGESTIONS = [
  '¿Cuáles son mis tareas pendientes o bloqueadas?',
  '¿Qué evidencias requieren cambios o vencen pronto?',
  '¿Cómo redacto mi próxima historia de usuario Scrum?',
  '¿Qué entregas próximas tengo en mis equipos?',
]

function welcomeChatMessage(user) {
  const first = user.name.trim().split(/\s+/)[0]
  if (user.role === 'instructor') {
    return {
      id: 'welcome',
      role: 'assistant',
      text: `Hola ${first}. Soy tu Copiloto de Instructor: tengo acceso al estado global de los equipos, evidencias por revisar y bloqueos activos en PostgreSQL. ¿Qué quieres consultar?`,
      model: 'role-context',
    }
  }
  return {
    id: 'welcome',
    role: 'assistant',
    text: `Hola ${first}. Soy tu Tutor de Aprendiz: te ayudo únicamente con tus proyectos asignados, tareas pendientes, correcciones de evidencias y redacción Scrum. ¿En qué avanzamos?`,
    model: 'role-context',
  }
}

function RoleChatbot({ open, user, projectId, projectName, aiStatus, onClose, onOpenSettings }) {
  const [messages, setMessages] = useState(() => [welcomeChatMessage(user)])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [failedPrompt, setFailedPrompt] = useState('')
  const [browserConfig, setBrowserConfig] = useState(() => ({
    key: localStorage.getItem('forma_gemini_key') || '',
    model: localStorage.getItem('forma_gemini_model') || '',
  }))
  const cooldown = useCooldown()
  const abortRef = useRef(null)
  const listRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    const syncKey = () => {
      setBrowserConfig({
        key: localStorage.getItem('forma_gemini_key') || '',
        model: localStorage.getItem('forma_gemini_model') || '',
      })
    }
    window.addEventListener('storage', syncKey)
    window.addEventListener('forma-ai-key-change', syncKey)
    return () => {
      window.removeEventListener('storage', syncKey)
      window.removeEventListener('forma-ai-key-change', syncKey)
    }
  }, [])

  useEffect(() => {
    abortRef.current?.abort()
    setMessages([welcomeChatMessage(user)])
    setInput('')
    setError('')
    setFailedPrompt('')
    cooldown.reset()
  }, [user.id, user.role])

  useEffect(() => {
    if (open) {
      inputRef.current?.focus()
    }
  }, [open])

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages, busy])

  const suggestions = user.role === 'instructor' ? INSTRUCTOR_SUGGESTIONS : LEARNER_SUGGESTIONS
  const browserKey = browserConfig.key
  const browserModel = browserConfig.model
  const engineLabel = browserKey
    ? `Google AI Studio (${browserModel || 'gemini-2.5-flash-lite'})`
    : aiStatus?.configured
      ? `${aiStatus.provider === 'gemini' ? 'Google AI Studio' : 'IA'} (${aiStatus.model})`
      : 'Asistente local por rol'

  async function sendText(rawText) {
    const text = rawText.trim()
    if (!text || busy || cooldown.active) return
    const userMsg = { id: `u-${Date.now()}`, role: 'user', text }
    const history = messages.filter(m => m.id !== 'welcome').slice(-8).map(m => ({ role: m.role, text: m.text }))

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setMessages(prev => [...prev, userMsg])
    setInput('')
    setBusy(true)
    setError('')
    setFailedPrompt('')

    try {
      const result = await api('/ai/chat', {
        method: 'POST',
        signal: controller.signal,
        headers: browserKey ? { 'x-gemini-api-key': browserKey } : undefined,
        body: {
          message: text,
          projectId: projectId || undefined,
          model: browserModel || undefined,
          history,
        },
      })
      setMessages(prev => [...prev, { id: `a-${Date.now()}`, role: 'assistant', text: result.reply, model: result.model }])
      const cdSec = Number(aiStatus?.rateLimits?.cooldownSeconds)
      if (cdSec > 0) cooldown.start(cdSec)
    } catch (failure) {
      if (failure.name === 'AbortError') return
      setMessages(prev => prev.filter(m => m.id !== userMsg.id))
      setFailedPrompt(text)
      if (failure.status === 429 && failure.retryAfter) cooldown.start(failure.retryAfter)
      setError(failure.message || 'No se pudo obtener respuesta del chatbot.')
    } finally {
      if (abortRef.current === controller) setBusy(false)
    }
  }

  return (
    <aside className={`chat-panel ${open ? 'chat-panel--open' : ''}`} aria-label="Chatbot por rol" aria-hidden={!open}>
      <header className="chat-header">
        <div className="chat-title-row">
          <span className="chat-role-icon" data-role={user.role}><Bot size={18} aria-hidden="true" /></span>
          <div>
            <h2>{user.role === 'instructor' ? 'Copiloto Instructor' : 'Tutor Aprendiz'}</h2>
            <small>{projectName ? `Ámbito: ${projectName}` : user.role === 'instructor' ? 'Vista global de fichas y equipos' : 'Ámbito limitado a tus proyectos'}</small>
          </div>
        </div>
        <div className="chat-header-actions">
          <button type="button" className="icon-button" title="Reiniciar conversación" aria-label="Reiniciar conversación"
            onClick={() => { setMessages([welcomeChatMessage(user)]); setError(''); setFailedPrompt(''); }}>
            <RotateCcw size={16} aria-hidden="true" />
          </button>
          <button type="button" className="icon-button" title="Cerrar chatbot" aria-label="Cerrar chatbot" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="chat-engine-bar">
        <span>{engineLabel}</span>
        <button type="button" className="chat-config-link" onClick={onOpenSettings}>API Key</button>
      </div>

      <div className="chat-messages" ref={listRef} role="log" aria-live="polite">
        {messages.map(msg => (
          <div key={msg.id} className={`chat-bubble chat-bubble--${msg.role}`}>
            <p>{msg.text}</p>
            {msg.role === 'assistant' && msg.model && msg.model !== 'role-context' && (
              <small>{msg.model === 'local-assistant' ? 'Respuesta local · PostgreSQL' : msg.model}</small>
            )}
          </div>
        ))}
        {busy && <div className="chat-bubble chat-bubble--assistant chat-bubble--typing">Consultando contexto del rol…</div>}
        {error && (
          <div className="app-error chat-error" role="alert">
            <span>{error}{cooldown.active ? ` (${cooldown.remaining}s)` : ''}</span>
            {failedPrompt && !cooldown.active && (
              <button type="button" className="chat-config-link" onClick={() => void sendText(failedPrompt)}>Reintentar</button>
            )}
          </div>
        )}
      </div>

      <div className="chat-suggestions" aria-label="Preguntas sugeridas según tu rol">
        {suggestions.map(item => (
          <button key={item} type="button" className="chat-chip" disabled={busy || cooldown.active} onClick={() => void sendText(item)}>
            {item}
          </button>
        ))}
      </div>

      <form className="chat-composer" onSubmit={e => { e.preventDefault(); void sendText(input); }}>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={cooldown.active
            ? `Disponible en ${cooldown.remaining}s…`
            : user.role === 'instructor' ? 'Pregunta sobre revisiones, bloqueos o equipos…' : 'Pregunta sobre tus tareas, entregas o Scrum…'}
          aria-label="Mensaje para el chatbot"
          maxLength={1500}
          disabled={busy}
        />
        <button type="submit" className="btn btn-primary chat-send" disabled={busy || cooldown.active || !input.trim()}
          aria-label={cooldown.active ? `Disponible en ${cooldown.remaining} segundos` : 'Enviar mensaje'}>
          {cooldown.active ? <span>{cooldown.remaining}s</span> : <Send size={16} aria-hidden="true" />}
        </button>
      </form>
    </aside>
  )
}

function TopBar({ current, user, demo, syncing, theme, chatOpen, onToggleChat, onToggleTheme, onRefresh, onOpenMenu, onSearch, onLogout, onSwitch }) {
  const profile = useRef(null)
  useEffect(() => {
    function closeOnOutside(event) {
      if (profile.current?.open && !profile.current.contains(event.target)) profile.current.open = false
    }
    function closeOnEscape(event) {
      if (profile.current?.open && event.key === 'Escape') {
        profile.current.open = false
        profile.current.querySelector('summary')?.focus()
      }
    }
    document.addEventListener('pointerdown', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [])
  return <header className="top-bar">
    <div className="top-context"><button type="button" className="icon-button menu-toggle" aria-label="Abrir navegación" onClick={onOpenMenu}><Icon name="menu" /></button>
      <span className="breadcrumb-root">Espacio de trabajo</span><Icon className="breadcrumb-chevron" name="chevron_right" /><strong>{current.label}</strong>
    </div>
    <div className="top-actions">
      <button type="button" className={`chat-trigger ${chatOpen ? 'is-active' : ''}`} aria-expanded={chatOpen} onClick={onToggleChat}>
        <Sparkles size={15} aria-hidden="true" />
        <span>{user.role === 'instructor' ? 'Copiloto IA' : 'Tutor IA'}</span>
      </button>
      <button type="button" className="icon-button" title={theme === 'light' ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro'} aria-label="Cambiar tema visual" onClick={onToggleTheme}>
        {theme === 'light' ? <Moon size={17} aria-hidden="true" /> : <Sun size={17} aria-hidden="true" />}
      </button>
      <button type="button" className={`icon-button ${syncing ? 'is-syncing' : ''}`} title="Sincronizar con PostgreSQL" aria-label="Sincronizar datos" onClick={onRefresh} disabled={syncing}>
        <RefreshCw size={17} aria-hidden="true" />
      </button>
      <button type="button" className="search-trigger" onClick={onSearch} aria-label="Buscar en el espacio">
        <Icon name="search" /><span>Buscar</span><kbd>Ctrl K</kbd>
      </button>
      <details className="profile-menu" ref={profile}>
        <summary aria-label={`Cuenta de ${user.name}`}><Avatar user={user} /><span className="profile-label">{user.name}<small>{user.role === 'instructor' ? 'Instructor' : 'Aprendiz'}</small></span><Icon name="expand_more" /></summary>
        <div className="profile-popover">
          {demo && <button type="button" onClick={() => { profile.current.open = false; onSwitch(user.role === 'instructor' ? 'learner' : 'instructor') }}><Icon name="switch_account" />{user.role === 'instructor' ? 'Entrar como aprendiz' : 'Entrar como instructor'}</button>}
          <button type="button" onClick={() => { profile.current.open = false; onLogout() }}><Icon name="logout" />Cerrar sesión</button>
        </div>
      </details>
    </div>
  </header>
}

export default function App() {
  const [location, setLocation] = useState(readRoute)
  const [session, setSession] = useState(null)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [notice, setNotice] = useState(null)
  const [syncing, setSyncing] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('forma_theme') === 'light' ? 'light' : 'dark')
  const menuButton = useRef(null)
  const searchDialog = useRef(null)
  const main = useRef(null)
  const lastRefreshAt = useRef(0)
  const refreshAbortRef = useRef(null)

  const notify = useCallback((message, tone = 'info') => {
    if (!message) {
      setNotice(null)
      return
    }
    setNotice(typeof message === 'string' ? { text: message, tone } : message)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('forma_theme', theme)
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (metaTheme) metaTheme.setAttribute('content', theme === 'light' ? '#f7f6fa' : '#14121b')
  }, [theme])

  const navigate = useCallback((route, projectId, intentOrParams) => {
    window.location.hash = routeHref(route, projectId, intentOrParams)
    setMenuOpen(false)
  }, [])

  const refresh = useCallback(async () => {
    refreshAbortRef.current?.abort()
    const controller = new AbortController()
    refreshAbortRef.current = controller
    setSyncing(true)
    try {
      const workspace = await api('/workspace', { signal: controller.signal })
      setData(workspace)
      lastRefreshAt.current = Date.now()
      return workspace
    } finally {
      if (refreshAbortRef.current === controller) setSyncing(false)
    }
  }, [])

  useEffect(() => {
    return onUnauthorized(() => {
      setSession(prev => ({ ...prev, user: null }))
      setData(null)
      notify('Tu sesión expiró. Inicia sesión nuevamente.', 'error')
    })
  }, [notify])

  const boot = useCallback(async () => {
    setError('')
    try {
      const result = await api('/session')
      if (result.user) await refresh()
      setSession(result)
    } catch (failure) {
      setError(failure.message)
    }
  }, [refresh])

  useEffect(() => { void boot() }, [boot])
  useEffect(() => {
    function change() {
      setLocation(readRoute())
      setMenuOpen(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])

  useEffect(() => {
    if (!session?.user) return undefined
    const onFocus = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastRefreshAt.current > 1500) {
        void refresh().catch(() => {})
      }
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)
    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [session?.user, refresh])

  useEffect(() => {
    const listener = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && searchDialog.current) {
        event.preventDefault()
        if (!searchDialog.current.open) searchDialog.current.showModal()
      }
      if (event.key === 'Escape' && menuOpen) {
        setMenuOpen(false)
        menuButton.current?.focus()
      }
      if (event.key === 'Escape' && chatOpen) {
        setChatOpen(false)
        document.querySelector('.chat-trigger')?.focus()
      }
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [menuOpen, chatOpen])

  useEffect(() => {
    if (!notice) return undefined
    const timeout = window.setTimeout(() => setNotice(null), 6000)
    return () => window.clearTimeout(timeout)
  }, [notice])

  const current = routes.find((entry) => entry.id === location.route)
  useEffect(() => { document.title = `${current.label} · Forma` }, [current])

  async function login(email, password) {
    const { user } = await api('/login', { method: 'POST', body: { email, password } })
    const workspace = await api('/workspace')
    setData(workspace)
    setSession((previous) => ({ ...previous, user }))
    navigate('inicio')
  }

  async function logout() {
    try {
      await api('/logout', { method: 'POST' })
      setSession((previous) => ({ ...previous, user: null }))
      setData(null)
      navigate('inicio')
    } catch (failure) {
      notify(failure.message, 'error')
    }
  }

  if (error && !session) return <main className="session-screen"><div className="login-card"><div className="brand"><Logo /><span>Forma</span></div><h1>El espacio no está disponible</h1><p role="alert">{error}</p><button className="btn btn-primary" onClick={boot}>Volver a intentar</button></div></main>
  if (!session || (session.user && !data)) return <main className="session-screen" aria-busy="true"><div className="session-loading"><Logo /><span>Cargando Forma…</span></div></main>
  if (!session.user) return <Login demo={session.demo} onLogin={login} />

  const Page = current.page
  const activeProjectName = location.projectId ? data.projects.find(p => p.id === location.projectId)?.name || '' : ''
  return <div className={`app-shell ${chatOpen ? 'app-shell--chat-open' : ''}`}>
    <a className="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); main.current?.focus() }}>Ir al contenido</a>
    <SideNavigation current={current.id} menuOpen={menuOpen} dbInfo={data.dbInfo} onNavigate={() => setMenuOpen(false)} onClose={() => { setMenuOpen(false); menuButton.current?.focus() }} />
    <div className="app-body">
      <TopBar current={current} user={session.user} demo={session.demo} syncing={syncing} theme={theme} chatOpen={chatOpen}
        onToggleChat={() => setChatOpen(v => !v)}
        onToggleTheme={() => setTheme(t => t === 'light' ? 'dark' : 'light')}
        onRefresh={() => void refresh().then(() => notify('Datos actualizados desde PostgreSQL')).catch((f) => notify(f.message, 'error'))}
        onOpenMenu={(event) => { menuButton.current = event.currentTarget; setMenuOpen(!menuOpen) }}
        onSearch={() => searchDialog.current.showModal()} onLogout={logout}
        onSwitch={(role) => { void login(demoEmail(role), demoPassword).catch((failure) => notify(failure.message, 'error')) }} />
      <main className="app-main" id="main-content" tabIndex={-1} ref={main}>
        {Page ? <Page key={`${location.route}-${location.projectId ?? ''}`} data={data} user={session.user} {...location} navigate={navigate} refresh={refresh} notify={notify} /> : <Dashboard data={data} user={session.user} />}
      </main>
    </div>
    <RoleChatbot open={chatOpen} user={session.user} projectId={location.projectId} projectName={activeProjectName} aiStatus={data.aiStatus}
      onClose={() => setChatOpen(false)} onOpenSettings={() => { setChatOpen(false); navigate('asistente', location.projectId, 'config'); }} />
    <CompactNavigation current={current.id} />
    <SearchDialog data={data} onSelect={navigate} dialogRef={searchDialog} />
    {notice && (
      <div className={`app-notice ${notice.tone === 'error' ? 'app-notice--error' : ''}`} role={notice.tone === 'error' ? 'alert' : 'status'}>
        <span>{notice.text}</span>
        <button className="icon-button" type="button" aria-label="Cerrar aviso" onClick={() => setNotice(null)}><Icon name="close" /></button>
      </div>
    )}
  </div>
}
