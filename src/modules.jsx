import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, CalendarDays,
  Check, CircleAlert, ClipboardList, Code2, Copy, Eye, FileText, FolderKanban,
  FolderOpen, Globe, GraduationCap, Image, KeyRound, LayoutGrid, Leaf, Link2, ListTodo, MessageSquare,
  MoreHorizontal, Pencil, Plus, Search, Send, Settings2, Sparkles, Store, Trash2, UploadCloud,
  UserCog, UserRoundPlus, UsersRound, X,
} from 'lucide-react';
import { api } from './api.js';
import { useCooldown } from './useCooldown.js';
import './modules.css';

const STATUSES = [
  { value: 'pending', label: 'Pendiente', tint: 'neutral' },
  { value: 'in_progress', label: 'En proceso', tint: 'purple' },
  { value: 'review', label: 'En revisión', tint: 'amber' },
  { value: 'completed', label: 'Completado', tint: 'green' },
];

const PROJECT_STATUSES = { active: ['En curso', 'purple'], paused: ['En pausa', 'amber'], completed: ['Completado', 'green'] };
const EVIDENCE_STATUSES = { submitted: ['En revisión', 'amber'], approved: ['Aprobada', 'green'], changes_requested: ['Requiere cambios', 'rose'] };
const PRIORITIES = { low: ['Baja', 'neutral'], medium: ['Media', 'purple'], high: ['Alta', 'amber'] };
const SPRINTS = ['Sprint 1', 'Sprint 2', 'Sprint 3', 'Sprint 4'];
const TINTS = {
  purple: 'purple', violet: 'purple', lavender: 'purple', mint: 'green', teal: 'green', green: 'green',
  blue: 'blue', cyan: 'blue', sky: 'blue', orange: 'amber', amber: 'amber', yellow: 'amber',
  pink: 'rose', rose: 'rose', red: 'rose',
};
const PROJECT_ICONS = {
  code: Code2, terminal: Code2, globe: Globe, education: GraduationCap, school: GraduationCap,
  users: UsersRound, team: UsersRound, folder: FolderKanban, board: FolderKanban, eco: Leaf,
  storefront: Store, insights: Activity,
};
const EMPTY_ITEMS = [];

function tint(value, index = 0) {
  return TINTS[String(value || '').toLowerCase()] || ['purple', 'green', 'blue', 'amber', 'rose'][index % 5];
}

function personName(users, id) {
  return users.find(person => person.id === id)?.name;
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' }).format(date);
}

function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(date);
}

function dateValue(value) {
  return value?.slice(0, 10) || '';
}

function toDateInput(value) {
  return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-');
}

function searchable(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const PREVIEWABLE_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const BLOCKED_UPLOAD_EXTENSIONS = /\.(exe|bat|cmd|ps1|sh|msi|dll|vbs|com|scr|pif|hta)$/i;

function isPreviewable(item) {
  const mime = String(item.mimeType || '').toLowerCase();
  if (PREVIEWABLE_IMAGE_MIMES.has(mime)) return 'image';
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('text/') || mime === 'application/json' || /\.(txt|md|sql|json|csv|js|jsx|ts|tsx|css|html|yml|yaml|xml|env|log)$/i.test(item.fileName || '')) return 'text';
  return null;
}

function formatBytes(bytes) {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return '';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

function Button({ icon: Icon, variant = 'outline', children, className = '', type = 'button', ...props }) {
  return <button type={type} className={`mod-button mod-button--${variant} ${className}`} {...props}>
    {Icon && <Icon size={17} aria-hidden="true" />}{children}
  </button>;
}

function Heading({ title, description, action, children }) {
  return <header className="mod-heading">
    <div>{children}<h1>{title}</h1>{description && <p>{description}</p>}</div>
    {action && <div className="mod-actions">{action}</div>}
  </header>;
}

function Badge({ tone = 'neutral', children, dot = false }) {
  return <span className="mod-badge" data-tone={tone}>{dot && <i aria-hidden="true" />}{children}</span>;
}

function IconTile({ icon: Icon, tone = 'purple' }) {
  return <span className="mod-icon-tile" data-tone={tone}><Icon size={22} aria-hidden="true" /></span>;
}

function Avatar({ person, index = 0 }) {
  if (!person) return <span className="mod-avatar" data-tone="neutral" title="Sin asignar"><UsersRound size={14} aria-hidden="true" /></span>;
  const initials = person.initials || person.name.split(/\s+/).map(word => word[0]).slice(0, 2).join('').toUpperCase();
  return <span className="mod-avatar" data-tone={tint(person.color, index)} title={person.name}>{initials}</span>;
}

function Empty({ icon: Icon = FolderOpen, title, description, action }) {
  return <div className="mod-empty">
    <IconTile icon={Icon} /><h2>{title}</h2><p>{description}</p>{action}
  </div>;
}

function Field({ label, children, className = '' }) {
  const fieldId = useId();
  return <div className={`mod-field ${className}`}><label htmlFor={fieldId}>{label}</label>{children(fieldId)}</div>;
}

function SearchBox({ label, value, onChange }) {
  return <label className="mod-search">
    <Search size={18} aria-hidden="true" />
    <input type="search" aria-label={label} placeholder={label} value={value} onChange={event => onChange(event.target.value)} />
  </label>;
}

function FormDialog({ title, icon: Icon, description, submitLabel = 'Guardar cambios', close, onSubmit, extraFooter, afterForm, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const errorId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    dialog.querySelector('.mod-field input, .mod-field textarea, .mod-field select')?.focus();
    return () => dialog.close();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const result = await onSubmit(new FormData(event.currentTarget));
      close(result);
    } catch (failure) {
      setError(failure.message || 'No se pudieron guardar los cambios.');
    } finally {
      setBusy(false);
    }
  }

  return <dialog className="mod-dialog" ref={dialogRef} aria-labelledby={titleId}
    onClick={event => { if (event.target === dialogRef.current && !busy) close(); }}
    onCancel={event => {
      event.preventDefault();
      if (!busy) close();
    }}>
    <form onSubmit={submit} aria-describedby={error ? errorId : undefined}>
      <header>
        {Icon && <IconTile icon={Icon} />}
        <button className="mod-icon-button mod-dialog-close" type="button" onClick={close} disabled={busy} aria-label="Cerrar"><X size={20} /></button>
        <h2 id={titleId}>{title}</h2>
        {description && <p>{description}</p>}
      </header>
      <div className="mod-dialog-body">{children}</div>
      {error && <p className="mod-error" id={errorId} role="alert"><CircleAlert size={16} />{error}</p>}
      <footer>
        {extraFooter}
        <Button variant="text" onClick={close} disabled={busy}>Cancelar</Button>
        <Button variant="filled" type="submit" disabled={busy}>{busy ? 'Guardando…' : submitLabel}</Button>
      </footer>
    </form>
    {afterForm}
  </dialog>;
}

function ConfirmDialog({ title, description, confirmLabel = 'Eliminar', close, onConfirm }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function handleConfirm() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      close(true);
    } catch (failure) {
      setError(failure.message || 'No se pudo completar la acción.');
    } finally {
      setBusy(false);
    }
  }

  return <dialog className="mod-dialog mod-dialog--compact" ref={dialogRef} aria-labelledby={titleId}
    onClick={e => { if (e.target === dialogRef.current && !busy) close(); }}
    onCancel={e => { e.preventDefault(); if (!busy) close(); }}>
    <div className="mod-confirm">
      <header>
        <IconTile icon={Trash2} tone="rose" />
        <button className="mod-icon-button mod-dialog-close" type="button" onClick={close} disabled={busy} aria-label="Cerrar"><X size={20} /></button>
        <h2 id={titleId}>{title}</h2>
        <p>{description}</p>
      </header>
      {error && <p className="mod-error" role="alert"><CircleAlert size={16} />{error}</p>}
      <footer>
        <Button variant="text" onClick={close} disabled={busy}>Cancelar</Button>
        <Button variant="filled" className="mod-button--danger" onClick={handleConfirm} disabled={busy}>{busy ? 'Eliminando…' : confirmLabel}</Button>
      </footer>
    </div>
  </dialog>;
}

async function commit({ refresh, notify }, path, options, success) {
  const result = await api(path, options);
  await refresh?.();
  notify?.(success);
  return result;
}

function ProjectForm({ project, teams, close, onSubmit }) {
  return <FormDialog icon={FolderKanban} title={project ? 'Editar proyecto' : 'Nuevo proyecto'}
    description="Define el objetivo y asigna el equipo responsable." submitLabel={project ? 'Guardar cambios' : 'Crear proyecto'}
    close={close} onSubmit={form => onSubmit({
      name: form.get('name'), description: form.get('description'), category: form.get('category'),
      teamId: form.get('teamId'), dueDate: form.get('dueDate') || null,
      status: form.get('status') || 'active',
      ficha: form.get('ficha') || '',
      sprint: form.get('sprint') || 'Sprint 1',
    })}>
    <Field label="Nombre del proyecto">{id => <input id={id} name="name" defaultValue={project?.name} maxLength={130} required />}</Field>
    <Field label="Objetivo del proyecto">{id => <textarea id={id} name="description" defaultValue={project?.description} rows={3} maxLength={2500} />}</Field>
    <div className="mod-field-row">
      <Field label="Categoría">{id => <input id={id} name="category" defaultValue={project?.category} maxLength={80} placeholder="Ej. Gestión empresarial" />}</Field>
      <Field label="Fecha límite">{id => <input id={id} name="dueDate" type="date" defaultValue={dateValue(project?.dueDate)} />}</Field>
    </div>
    <div className="mod-field-row">
      <Field label="Ficha ADSO (opcional)">{id => <input id={id} name="ficha" defaultValue={project?.ficha} maxLength={40} placeholder="Ej. 2904112" />}</Field>
      <Field label="Sprint actual">{id => <select id={id} name="sprint" defaultValue={project?.sprint || 'Sprint 1'}>
        {SPRINTS.map(item => <option key={item} value={item}>{item}</option>)}
      </select>}</Field>
    </div>
    <Field label="Equipo responsable">{id => <select id={id} name="teamId" defaultValue={project?.teamId || ''} required>
      <option value="" disabled>Selecciona un equipo</option>
      {teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
    </select>}</Field>
    {project && <Field label="Estado">{id => <select id={id} name="status" defaultValue={project.status}>
      {Object.entries(PROJECT_STATUSES).map(([value, [label]]) => <option key={value} value={value}>{label}</option>)}
    </select>}</Field>}
  </FormDialog>;
}

function ProjectCard({ project, team, users, open, index }) {
  const [label, tone] = PROJECT_STATUSES[project.status] || PROJECT_STATUSES.active;
  const Icon = PROJECT_ICONS[project.icon] || [FolderKanban, Code2, Globe, GraduationCap][index % 4];
  const progress = Number(project.progress) || 0;
  const total = Number(project.totalTasks) || 0;
  return <button type="button" className="mod-project-card mod-card" onClick={open}>
    <span className="mod-card-top">
      <IconTile icon={Icon} tone={tint(project.color, index)} />
      <span className="mod-card-badges">
        {project.sprint && <Badge tone="neutral">{project.sprint}</Badge>}
        <Badge tone={tone} dot>{label}</Badge>
      </span>
    </span>
    <span className="mod-project-card-main">
      <strong>{project.name}</strong>
      {(project.category || project.ficha) && <span>{[project.category, project.ficha && `Ficha ${project.ficha}`].filter(Boolean).join(' · ')}</span>}
      <span className="mod-card-description">{project.description}</span>
    </span>
    <span className="mod-progress-top"><span>{total ? `${project.completedTasks || 0} de ${total} tareas` : 'Sin tareas'}</span>{total > 0 && <strong>{progress}%</strong>}</span>
    <span className="mod-progress" aria-hidden="true"><span style={{ width: `${progress}%` }} /></span>
    <span className="mod-project-card-footer">
      <span className="mod-avatar-stack">
        {team?.members?.slice(0, 3).map((member, avatarIndex) => <Avatar key={member.userId} person={users.find(person => person.id === member.userId)} index={avatarIndex} />)}
        {team?.members?.length > 3 && <span className="mod-avatar" data-tone="neutral">+{team.members.length - 3}</span>}
      </span>
      <span className="mod-meta">{project.dueDate && <><CalendarDays size={15} />{formatDate(project.dueDate)}</>}</span>
      <ArrowUpRight size={16} className="mod-open-icon" aria-hidden="true" />
    </span>
  </button>;
}

function ProjectList(props) {
  const { data, user, navigate, intent } = props;
  const { projects = [], teams = [], users = [] } = data;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [create, setCreate] = useState(false);

  const categories = useMemo(() => [...new Set(projects.map(p => p.category).filter(Boolean))].sort(), [projects]);
  const visible = useMemo(() => {
    const list = projects.filter(project =>
      (filter === 'all' || project.status === filter)
      && (!categoryFilter || project.category === categoryFilter)
      && searchable(`${project.name} ${project.description} ${project.category} ${project.ficha}`).includes(searchable(query))
    );
    if (sortBy === 'progress') return [...list].sort((a, b) => (b.progress || 0) - (a.progress || 0));
    if (sortBy === 'due') return [...list].sort((a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')));
    if (sortBy === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name, 'es'));
    return list;
  }, [projects, filter, categoryFilter, sortBy, query]);

  const canCreate = user?.role === 'instructor';
  const newProject = () => teams.length ? setCreate(true) : navigate('equipos', null, 'nuevo');
  useEffect(() => {
    if (!canCreate || intent !== 'nuevo') return;
    if (teams.length) setCreate(true);
    else navigate('equipos', null, 'nuevo');
  }, [canCreate, intent, teams.length, navigate]);

  function closeProject(project) {
    setCreate(false);
    if (project?.id) navigate('proyectos', project.id);
    else if (intent === 'nuevo') navigate('proyectos');
  }

  return <section className="mod-page">
    <Heading title="Proyectos" description="Organiza y acompaña el avance de tus proyectos formativos."
      action={canCreate && <Button variant="filled" icon={Plus} onClick={newProject}>{teams.length ? 'Nuevo proyecto' : 'Crear equipo primero'}</Button>} />
    <div className="mod-toolbar">
      <SearchBox label="Buscar proyectos" value={query} onChange={setQuery} />
      <div className="mod-chips" aria-label="Filtrar proyectos">
        {[['all', 'Todos'], ...Object.entries(PROJECT_STATUSES).map(([key, [label]]) => [key, label])].map(([value, label]) =>
          <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{filter === value && <Check size={15} />}{label}</button>)}
      </div>
      {categories.length > 1 && (
        <select className="mod-control" aria-label="Filtrar por categoría" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
          <option value="">Todas las categorías</option>
          {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
        </select>
      )}
      <select className="mod-control" aria-label="Ordenar proyectos" value={sortBy} onChange={e => setSortBy(e.target.value)}>
        <option value="recent">Más recientes</option>
        <option value="due">Fecha límite</option>
        <option value="progress">Mayor avance</option>
        <option value="name">Alfabético</option>
      </select>
    </div>
    {visible.length ? <div className="mod-card-grid">
      {visible.map((project, index) => <ProjectCard key={project.id} project={project}
        team={teams.find(team => team.id === project.teamId)} users={users} index={index} open={() => navigate('proyectos', project.id)} />)}
    </div> : <Empty title={projects.length ? 'Sin coincidencias' : 'Aún no hay proyectos'}
      description={projects.length ? 'Prueba otro término o cambia los filtros.' : 'Los proyectos aparecerán aquí cuando estén disponibles.'} />}
    {create && <ProjectForm teams={teams} close={closeProject}
      onSubmit={body => commit(props, '/projects', { method: 'POST', body }, 'Proyecto creado')} />}
  </section>;
}

function ProjectDetail(props) {
  const { projectId, data, navigate, user, notify } = props;
  const [tab, setTab] = useState('tasks');
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const project = data.projects?.find(item => item.id === projectId);

  if (!project) return <section className="mod-page">
    <Heading title="Proyecto" />
    <Empty title="Proyecto no disponible" description="Consulta los proyectos de tu espacio." action={<Button onClick={() => navigate('proyectos')}>Ver proyectos</Button>} />
  </section>;

  const team = data.teams?.find(item => item.id === project.teamId);
  const projectActivity = (data.activity || []).filter(item => item.projectId === project.id);
  const [label, tone] = PROJECT_STATUSES[project.status] || PROJECT_STATUSES.active;
  const isInstructor = user?.role === 'instructor';

  return <section className="mod-page">
    <Heading title={project.name} description={project.description} action={<>
      {isInstructor && <Button icon={Pencil} onClick={() => setEditing(true)}>Editar proyecto</Button>}
      {isInstructor && <Button icon={Trash2} onClick={() => setConfirmDelete(true)}>Eliminar</Button>}
      <Button variant="filled" icon={Sparkles} onClick={() => navigate('asistente', project.id)}>Asistente IA</Button>
    </>}>
      <Button variant="text" icon={ArrowLeft} className="mod-back" onClick={() => navigate('proyectos')}>Todos los proyectos</Button>
    </Heading>
    <div className="mod-project-overview mod-card">
      {isInstructor ? (
        <select className="mod-inline-select" aria-label="Estado del proyecto" value={project.status} disabled={statusBusy}
          onChange={async e => {
            if (statusBusy) return;
            setStatusBusy(true);
            try {
              await commit(props, `/projects/${project.id}`, { method: 'PATCH', body: { status: e.target.value } }, 'Estado del proyecto actualizado');
            } catch (failure) {
              notify?.(failure.message || 'No se pudo actualizar el estado del proyecto.', 'error');
            } finally {
              setStatusBusy(false);
            }
          }}>
          {Object.entries(PROJECT_STATUSES).map(([value, [statusLabel]]) => <option key={value} value={value}>{statusLabel}</option>)}
        </select>
      ) : <Badge tone={tone} dot>{label}</Badge>}
      {project.category && <span className="mod-meta"><LayoutGrid size={16} />{project.category}</span>}
      {project.ficha && <span className="mod-meta"><GraduationCap size={16} />Ficha {project.ficha}</span>}
      {project.sprint && <span className="mod-meta"><Activity size={16} />{project.sprint}</span>}
      {team && <span className="mod-meta"><UsersRound size={16} />{team.name}</span>}
      {project.dueDate && <span className="mod-meta"><CalendarDays size={16} />{formatDate(project.dueDate)}</span>}
      <strong>{project.totalTasks ? `${project.progress}% de avance` : 'Sin tareas'}</strong>
    </div>
    {team?.members?.length > 0 && (
      <div className="mod-team-strip" aria-label="Integrantes del equipo">
        {team.members.map((member, index) => {
          const person = data.users.find(u => u.id === member.userId);
          return <span className="mod-member-pill" key={member.userId}>
            <Avatar person={person} index={index} />
            <span><strong>{person?.name || 'Integrante'}</strong>{member.responsibility && <small>{member.responsibility}</small>}</span>
          </span>;
        })}
      </div>
    )}
    <nav className="mod-tabs" aria-label="Contenido del proyecto">
      {[['tasks', 'Tablero de tareas', ListTodo], ['evidence', 'Entregables y evidencias', FileText], ['activity', `Actividad (${projectActivity.length})`, Activity]].map(([value, title, Icon]) =>
        <button key={value} type="button" aria-current={tab === value ? 'page' : undefined} onClick={() => setTab(value)}><Icon size={17} />{title}</button>)}
    </nav>
    {tab === 'tasks' && <Tasks {...props} embedded />}
    {tab === 'evidence' && <Evidence {...props} embedded />}
    {tab === 'activity' && (
      <div className="mod-card mod-activity-tab">
        {projectActivity.length ? projectActivity.map((event, idx) => {
          const actor = data.users.find(u => u.id === event.userId);
          return <div className="mod-activity-row" key={event.id}>
            <Avatar person={actor} index={idx} />
            <div><strong>{actor?.name || 'Usuario'}</strong> <span>{event.message}</span></div>
            <time dateTime={event.createdAt}>{formatDateTime(event.createdAt)}</time>
          </div>;
        }) : <p className="mod-deliverable-empty">Aún no hay actividad registrada en este proyecto.</p>}
      </div>
    )}
    {editing && <ProjectForm project={project} teams={data.teams || []} close={() => setEditing(false)}
      onSubmit={body => commit(props, `/projects/${project.id}`, { method: 'PATCH', body }, 'Proyecto actualizado')} />}
    {confirmDelete && <ConfirmDialog title="Eliminar proyecto"
      description={`Se eliminará «${project.name}» junto con sus tareas, entregables, evidencias y borradores de la base de datos.`}
      close={() => setConfirmDelete(false)}
      onConfirm={async () => {
        await commit(props, `/projects/${project.id}`, { method: 'DELETE' }, 'Proyecto eliminado');
        navigate('proyectos');
      }} />}
  </section>;
}

export function Projects(props) {
  return props.projectId ? <ProjectDetail key={props.projectId} {...props} /> : <ProjectList {...props} />;
}

function TeamForm({ team, users, close, onSubmit }) {
  const [members, setMembers] = useState(team?.members || []);
  const id = useId();
  const [candidate, setCandidate] = useState('');

  function add() {
    if (!candidate) return;
    setMembers(current => [...current, { userId: candidate, responsibility: '' }]);
    setCandidate('');
  }

  return <FormDialog icon={UsersRound} title={team ? 'Editar equipo' : 'Nuevo equipo'}
    description="Organiza a los integrantes y sus responsabilidades." submitLabel={team ? 'Guardar cambios' : 'Crear equipo'} close={close}
    onSubmit={form => onSubmit({
      name: form.get('name'), description: form.get('description'), color: form.get('color'),
      members: members.map(member => ({ ...member, responsibility: form.get(`responsibility-${member.userId}`) || '' })),
    })}>
    <div className="mod-field-row">
      <Field label="Nombre del equipo">{fieldId => <input id={fieldId} name="name" defaultValue={team?.name} maxLength={120} required />}</Field>
      <Field label="Color">{fieldId => <select id={fieldId} name="color" defaultValue={team?.color || 'violet'}>
        <option value="violet">Violeta</option><option value="green">Verde</option><option value="blue">Azul</option>
        <option value="orange">Naranja</option><option value="rose">Rosa</option>
      </select>}</Field>
    </div>
    <Field label="Descripción">{fieldId => <textarea id={fieldId} name="description" defaultValue={team?.description} maxLength={1500} rows={2} />}</Field>
    <div className="mod-field">
      <label htmlFor={id}>Integrantes</label>
      <div className="mod-member-add">
        <select id={id} value={candidate} onChange={event => setCandidate(event.target.value)}>
          <option value="">Selecciona una persona</option>
          {users.filter(person => !members.some(member => member.userId === person.id))
            .map(person => <option key={person.id} value={person.id}>{person.name} · {person.role === 'instructor' ? 'Instructor' : 'Aprendiz'}</option>)}
        </select>
        <Button icon={Plus} onClick={add} disabled={!candidate}>Añadir</Button>
      </div>
    </div>
    {members.map(member => {
      const name = personName(users, member.userId) || 'Integrante';
      return <div className="mod-member-form" key={member.userId}>
        <Field label={`Responsabilidad de ${name}`}>{fieldId => <input id={fieldId} name={`responsibility-${member.userId}`}
          defaultValue={member.responsibility} maxLength={120} placeholder="Ej. Desarrollo" />}</Field>
        <button type="button" className="mod-icon-button" aria-label={`Quitar a ${name}`} onClick={() => setMembers(current => current.filter(item => item.userId !== member.userId))}><X size={18} /></button>
      </div>;
    })}
  </FormDialog>;
}

function AccountForm({ close, onSubmit }) {
  return <FormDialog icon={UserRoundPlus} title="Crear cuenta" description="Crea el acceso de una persona para añadirla a un equipo."
    submitLabel="Crear cuenta" close={close} onSubmit={form => onSubmit(Object.fromEntries(form))}>
    <Field label="Nombre completo">{id => <input id={id} name="name" autoComplete="off" maxLength={120} required />}</Field>
    <Field label="Correo electrónico">{id => <input id={id} name="email" type="email" autoComplete="off" maxLength={254} required />}</Field>
    <Field label="Rol">{id => <select id={id} name="role" defaultValue="learner">
      <option value="learner">Aprendiz</option><option value="instructor">Instructor</option>
    </select>}</Field>
    <Field label="Contraseña (mínimo 12 caracteres)">{id => <input id={id} name="password" type="password"
      autoComplete="new-password" minLength={12} maxLength={256} required />}</Field>
  </FormDialog>;
}

function AccountDirectoryDialog({ users, currentUser, close, onUpdateUser }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  async function toggleRole(person) {
    setBusyId(person.id);
    setError('');
    try {
      await onUpdateUser(person.id, { role: person.role === 'instructor' ? 'learner' : 'instructor' });
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusyId('');
    }
  }

  return <dialog className="mod-dialog" ref={dialogRef} aria-labelledby={titleId} onCancel={e => { e.preventDefault(); close(); }}>
    <div className="mod-confirm">
      <header>
        <IconTile icon={UserCog} />
        <button className="mod-icon-button mod-dialog-close" type="button" onClick={close} aria-label="Cerrar"><X size={20} /></button>
        <h2 id={titleId}>Cuentas registradas ({users.length})</h2>
        <p>Administra los roles de instructores y aprendices almacenados en PostgreSQL.</p>
      </header>
      {error && <p className="mod-error" role="alert"><CircleAlert size={16} />{error}</p>}
      <div className="mod-directory-list">
        {users.map((person, index) => (
          <div className="mod-directory-row" key={person.id}>
            <Avatar person={person} index={index} />
            <div>
              <strong>{person.name}</strong>
              <small>{person.email}</small>
            </div>
            <Badge tone={person.role === 'instructor' ? 'purple' : 'blue'}>{person.role === 'instructor' ? 'Instructor' : 'Aprendiz'}</Badge>
            {person.id !== currentUser?.id && (
              <Button variant="text" disabled={busyId === person.id} onClick={() => toggleRole(person)}>
                {person.role === 'instructor' ? 'Pasar a aprendiz' : 'Hacer instructor'}
              </Button>
            )}
          </div>
        ))}
      </div>
      <footer><Button variant="filled" onClick={close}>Cerrar</Button></footer>
    </div>
  </dialog>;
}

export function Teams(props) {
  const { data, user, navigate, intent } = props;
  const { teams = [], users = [], projects = [], tasks = [], evidences = [] } = data;
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);
  const [deletingTeam, setDeletingTeam] = useState(null);
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [managingAccounts, setManagingAccounts] = useState(false);
  const canEdit = user?.role === 'instructor';
  useEffect(() => {
    if (canEdit && intent === 'nuevo') setEditing({});
  }, [canEdit, intent]);

  function closeTeam() {
    setEditing(null);
    if (intent === 'nuevo') navigate('equipos');
  }

  const visible = teams.filter(team => searchable(`${team.name} ${team.description} ${team.members?.map(member => personName(users, member.userId)).join(' ')}`).includes(searchable(query)));
  return <section className="mod-page">
    <Heading title="Equipos" description="Consulta quién participa y cómo se reparten las responsabilidades."
      action={canEdit && <>
        <Button icon={UserCog} onClick={() => setManagingAccounts(true)}>Cuentas ({users.length})</Button>
        <Button icon={UserRoundPlus} onClick={() => setCreatingAccount(true)}>Crear cuenta</Button>
        <Button variant="filled" icon={Plus} onClick={() => setEditing({})}>Nuevo equipo</Button>
      </>} />
    <div className="mod-toolbar"><SearchBox label="Buscar equipos o integrantes" value={query} onChange={setQuery} /></div>
    {visible.length ? <div className="mod-card-grid">
      {visible.map((team, index) => {
        const associated = projects.filter(project => project.teamId === team.id);
        const associatedIds = new Set(associated.map(p => p.id));
        const teamTasks = tasks.filter(t => associatedIds.has(t.projectId));
        const doneTasks = teamTasks.filter(t => t.status === 'completed').length;
        const approvedEvs = evidences.filter(e => associatedIds.has(e.projectId) && e.status === 'approved').length;

        return <article className="mod-team-card mod-card" key={team.id}>
          <div className="mod-card-top">
            <IconTile icon={UsersRound} tone={tint(team.color, index)} />
            {canEdit && <div className="mod-inline-actions">
              <Button variant="text" onClick={() => setEditing(team)}>Editar</Button>
              {associated.length === 0 && <button type="button" className="mod-icon-button" aria-label={`Eliminar ${team.name}`} onClick={() => setDeletingTeam(team)}><Trash2 size={16} /></button>}
            </div>}
          </div>
          <h2>{team.name}</h2>
          {team.description && <p>{team.description}</p>}
          <div className="mod-team-kpis">
            <span><strong>{associated.length}</strong> proyectos</span>
            <span><strong>{doneTasks}/{teamTasks.length}</strong> tareas</span>
            <span><strong>{approvedEvs}</strong> aprobadas</span>
          </div>
          <ul className="mod-members">
            {team.members?.length ? team.members.map((member, memberIndex) => {
              const person = users.find(item => item.id === member.userId);
              return <li key={member.userId}>
                <Avatar person={person} index={memberIndex} />
                <span><strong>{person?.name || 'Integrante'}</strong><small>{[
                  person && (person.role === 'instructor' ? 'Instructor' : 'Aprendiz'),
                  member.responsibility,
                ].filter(Boolean).join(' · ')}</small></span>
              </li>;
            }) : <li><span>Sin integrantes asignados.</span></li>}
          </ul>
          <div className="mod-team-projects">
            {associated.length ? associated.map(project => <button type="button" key={project.id} onClick={() => navigate('proyectos', project.id)}>
              <FolderKanban size={15} />{project.name}<ArrowUpRight size={14} />
            </button>) : <span className="mod-meta">Sin proyectos asignados</span>}
          </div>
        </article>;
      })}
    </div> : <Empty icon={UsersRound} title={teams.length ? 'Sin coincidencias' : 'Aún no hay equipos'}
      description={teams.length ? 'Busca por nombre del equipo o de un integrante.' : 'Aquí podrás ver los equipos de tu espacio.'} />}
    {editing && <TeamForm team={editing.id ? editing : null} users={users} close={closeTeam} onSubmit={body =>
      commit(props, editing.id ? `/teams/${editing.id}` : '/teams', { method: editing.id ? 'PATCH' : 'POST', body },
        editing.id ? 'Equipo actualizado' : 'Equipo creado')} />}
    {deletingTeam && <ConfirmDialog title="Eliminar equipo"
      description={`¿Seguro que deseas eliminar «${deletingTeam.name}»?`}
      close={() => setDeletingTeam(null)}
      onConfirm={() => commit(props, `/teams/${deletingTeam.id}`, { method: 'DELETE' }, 'Equipo eliminado')} />}
    {creatingAccount && <AccountForm close={() => setCreatingAccount(false)}
      onSubmit={body => commit(props, '/users', { method: 'POST', body }, 'Cuenta creada')} />}
    {managingAccounts && <AccountDirectoryDialog users={users} currentUser={user} close={() => setManagingAccounts(false)}
      onUpdateUser={(id, body) => commit(props, `/users/${id}`, { method: 'PATCH', body }, 'Rol de cuenta actualizado')} />}
  </section>;
}

function TaskForm({ task, projects, users, teams, comments = [], initialProject, close, onSubmit, onDelete, onAddComment }) {
  const [projectId, setProjectId] = useState(task?.projectId || initialProject || '');
  const [commentBody, setCommentBody] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentError, setCommentError] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const project = projects.find(item => item.id === projectId);
  const team = teams.find(item => item.id === project?.teamId);
  const assignees = users.filter(person => team?.members?.some(member => member.userId === person.id));
  const taskComments = comments.filter(c => c.taskId === task?.id);

  async function submitComment() {
    if (!commentBody.trim() || commentBusy || !onAddComment) return;
    setCommentBusy(true);
    setCommentError('');
    try {
      await onAddComment(task.id, commentBody.trim());
      setCommentBody('');
    } catch (failure) {
      setCommentError(failure.message || 'No se pudo publicar el comentario.');
    } finally {
      setCommentBusy(false);
    }
  }

  async function confirmDeleteTask() {
    if (deleteBusy || !onDelete) return;
    setDeleteBusy(true);
    setCommentError('');
    try {
      await onDelete(task);
      close();
    } catch (failure) {
      setCommentError(failure.message || 'No se pudo eliminar la tarea.');
      setConfirmDel(false);
    } finally {
      setDeleteBusy(false);
    }
  }

  return <FormDialog icon={ListTodo} title={task ? 'Editar tarea' : 'Nueva tarea'}
    submitLabel={task ? 'Guardar cambios' : 'Crear tarea'} close={close}
    extraFooter={task && onDelete && (confirmDel
      ? <Button variant="outline" className="mod-button--danger-text" disabled={deleteBusy} onClick={confirmDeleteTask}>
          {deleteBusy ? 'Eliminando…' : 'Confirmar eliminación'}
        </Button>
      : <Button variant="text" icon={Trash2} onClick={() => setConfirmDel(true)}>Eliminar</Button>)}
    onSubmit={form => {
      const details = {
        title: form.get('title'), description: form.get('description'), status: form.get('status'),
        priority: form.get('priority'), assigneeId: form.get('assigneeId') || null,
        dueDate: form.get('dueDate') || null, blockedReason: form.get('blockedReason'),
      };
      return onSubmit(task ? details : { ...details, projectId });
    }}
    afterForm={task && (
      <section className="mod-task-comments" aria-label="Comentarios de la tarea">
        <h3><MessageSquare size={15} /> Comentarios ({taskComments.length})</h3>
        {taskComments.length > 0 && (
          <ul className="mod-comment-list">
            {taskComments.map(c => (
              <li key={c.id}>
                <div><strong>{personName(users, c.authorId) || 'Usuario'}</strong><time>{formatDateTime(c.createdAt)}</time></div>
                <p>{c.body}</p>
              </li>
            ))}
          </ul>
        )}
        {commentError && <p className="mod-error" role="alert">{commentError}</p>}
        <div className="mod-comment-compose">
          <input type="text" aria-label="Escribir un avance o comentario" placeholder="Escribe un avance o comentario…" value={commentBody}
            onChange={e => setCommentBody(e.target.value)} maxLength={2000}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void submitComment(); } }} />
          <Button icon={Send} onClick={submitComment} disabled={!commentBody.trim() || commentBusy}>Enviar</Button>
        </div>
      </section>
    )}>
    {!task && <Field label="Proyecto">{id => <select id={id} value={projectId} onChange={event => setProjectId(event.target.value)} required>
      <option value="" disabled>Selecciona un proyecto</option>
      {projects.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select>}</Field>}
    <Field label="Título">{id => <input id={id} name="title" defaultValue={task?.title} maxLength={180} required />}</Field>
    <Field label="Descripción">{id => <textarea id={id} name="description" defaultValue={task?.description} rows={3} maxLength={8000} />}</Field>
    <div className="mod-field-row">
      <Field label="Estado">{id => <select id={id} name="status" defaultValue={task?.status || 'pending'}>
        {STATUSES.map(status => <option key={status.value} value={status.value}>{status.label}</option>)}
      </select>}</Field>
      <Field label="Prioridad">{id => <select id={id} name="priority" defaultValue={task?.priority || 'medium'}>
        {Object.entries(PRIORITIES).map(([value, [label]]) => <option key={value} value={value}>{label}</option>)}
      </select>}</Field>
    </div>
    <div className="mod-field-row">
      <Field label="Responsable">{id => <select id={id} key={projectId} name="assigneeId" defaultValue={task?.assigneeId || ''}>
        <option value="">Sin asignar</option>
        {assignees.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
      </select>}</Field>
      <Field label="Fecha límite">{id => <input id={id} name="dueDate" type="date" defaultValue={dateValue(task?.dueDate)} />}</Field>
    </div>
    <Field label="Bloqueo (opcional)">{id => <input id={id} name="blockedReason" defaultValue={task?.blockedReason} maxLength={600} placeholder="Describe qué impide avanzar" />}</Field>
  </FormDialog>;
}

function TaskMenu({ task, update, edit, remove, busy }) {
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  const trigger = useRef(null);
  const popoverId = useId();
  useEffect(() => {
    if (!open) return undefined;
    menu.current?.querySelector('button')?.focus();
    const closeOutside = event => {
      if (!menu.current?.parentElement?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = event => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  return <div className="mod-task-menu">
    <button ref={trigger} type="button" className="mod-icon-button" aria-label={`Opciones de ${task.title}`}
      aria-expanded={open} aria-controls={open ? popoverId : undefined} disabled={busy}
      onClick={() => setOpen(current => !current)}><MoreHorizontal size={21} /></button>
    {open && <div className="mod-popover" ref={menu} id={popoverId}
      onBlur={event => { if (!event.currentTarget.parentElement.contains(event.relatedTarget)) setOpen(false); }}>
      <button type="button" onClick={() => { setOpen(false); edit(); }}>Editar tarea</button>
      <span>Mover a</span>
      {STATUSES.filter(status => status.value !== task.status).map(status => <button type="button" key={status.value} onClick={() => {
        setOpen(false);
        update(status.value);
      }}><i data-tone={status.tint} aria-hidden="true" />{status.label}</button>)}
      <button type="button" className="mod-popover-danger" onClick={() => { setOpen(false); remove(); }}><Trash2 size={14} />Eliminar</button>
    </div>}
  </div>;
}

export function Tasks(props) {
  const { data, projectId, embedded, navigate, status: initialStatus } = props;
  const { tasks = [], taskComments = [], projects = [], users = [], teams = [] } = data;
  const [selectedProject, setSelectedProject] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [blockedOnly, setBlockedOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState(() => STATUSES.some(s => s.value === initialStatus) ? initialStatus : 'pending');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [dragging, setDragging] = useState('');
  const [destination, setDestination] = useState('');
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const filter = projectId || selectedProject;
  const today = toDateInput(new Date());

  const activeTeam = filter ? teams.find(t => t.id === projects.find(p => p.id === filter)?.teamId) : null;
  const assignableUsers = activeTeam
    ? users.filter(u => activeTeam.members?.some(m => m.userId === u.id))
    : users;

  const filtered = tasks.filter(task =>
    (!filter || task.projectId === filter)
    && (!priorityFilter || task.priority === priorityFilter)
    && (!assigneeFilter || (assigneeFilter === 'unassigned' ? !task.assigneeId : task.assigneeId === assigneeFilter))
    && (!blockedOnly || Boolean(task.blockedReason))
    && searchable(`${task.title} ${task.description}`).includes(searchable(query))
  );
  const hasActiveFilters = Boolean(selectedProject || priorityFilter || assigneeFilter || blockedOnly || query.trim());
  const canCreate = Boolean(projects.length);

  async function moveTask(taskId, status) {
    const task = tasks.find(item => item.id === taskId);
    if (!task || task.status === status || busyId) return;
    setBusyId(taskId);
    setError('');
    try {
      await commit(props, `/tasks/${task.id}`, { method: 'PATCH', body: { status } }, `Tarea movida a ${STATUSES.find(item => item.value === status).label.toLowerCase()}`);
    } catch (failure) {
      setError(failure.message || 'No se pudo mover la tarea.');
    } finally {
      setBusyId('');
    }
  }

  const create = <Button variant="filled" icon={Plus} disabled={!canCreate} onClick={() => setEditing({})}>Nueva tarea</Button>;
  return <section className={embedded ? 'mod-embedded' : 'mod-page'}>
    {!embedded && <Heading title={projectId ? projects.find(project => project.id === projectId)?.name || 'Tareas' : 'Tareas'}
      description="Organiza el trabajo y consulta el estado de cada actividad." action={create}>
      {projectId && <Button variant="text" icon={ArrowLeft} className="mod-back" onClick={() => navigate('proyectos', projectId)}>Volver al proyecto</Button>}
    </Heading>}
    <div className="mod-toolbar">
      <SearchBox label="Buscar tareas" value={query} onChange={setQuery} />
      {!projectId && <select className="mod-control" aria-label="Filtrar por proyecto" value={selectedProject} onChange={event => setSelectedProject(event.target.value)}>
        <option value="">Todos los proyectos</option>
        {projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
      </select>}
      <select className="mod-control" aria-label="Filtrar por prioridad" value={priorityFilter} onChange={event => setPriorityFilter(event.target.value)}>
        <option value="">Todas las prioridades</option>
        {Object.entries(PRIORITIES).map(([val, [lbl]]) => <option key={val} value={val}>Prioridad {lbl.toLowerCase()}</option>)}
      </select>
      <select className="mod-control" aria-label="Filtrar por responsable" value={assigneeFilter} onChange={event => setAssigneeFilter(event.target.value)}>
        <option value="">Todos los responsables</option>
        <option value="unassigned">Sin asignar</option>
        {assignableUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
      </select>
      <div className="mod-chips">
        <button type="button" aria-pressed={blockedOnly} onClick={() => setBlockedOnly(v => !v)}>
          <CircleAlert size={15} /> Bloqueadas
        </button>
      </div>
      {hasActiveFilters && <Button variant="text" onClick={() => {
        setSelectedProject('');
        setPriorityFilter('');
        setAssigneeFilter('');
        setBlockedOnly(false);
        setQuery('');
      }}>Limpiar filtros</Button>}
      <select className="mod-control mod-status-filter" aria-label="Columna del tablero" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
        {STATUSES.map(status => <option key={status.value} value={status.value}>{status.label}</option>)}
      </select>
      {embedded && <div className="mod-toolbar-action">{create}</div>}
    </div>
    {error && <p className="mod-error" role="alert"><CircleAlert size={17} />{error}</p>}
    {!canCreate ? <Empty icon={ListTodo} title="Aún no hay proyectos" description="Necesitas un proyecto para organizar sus tareas."
      action={<Button onClick={() => navigate('proyectos')}>Ver proyectos</Button>} />
      : <div className="mod-board">
        {STATUSES.map(status => {
          const column = filtered.filter(task => task.status === status.value);
          return <section key={status.value} className={`mod-column ${statusFilter === status.value ? 'mod-column-mobile' : ''}`}
            data-destination={destination === status.value || undefined} aria-label={status.label}
            onDragOver={event => {
              if (!dragging) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
              setDestination(status.value);
            }}
            onDragLeave={event => {
              if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setDestination('');
            }}
            onDrop={event => {
              event.preventDefault();
              setDestination('');
              setDragging('');
              if (dragging) moveTask(dragging, status.value);
            }}>
            <header><span data-tone={status.tint} /><h2>{status.label}</h2><span className="mod-column-count">{column.length}</span></header>
            <div className="mod-column-list">
              {column.map(task => {
                const [priority, tone] = PRIORITIES[task.priority] || PRIORITIES.medium;
                const person = users.find(item => item.id === task.assigneeId);
                const commentCount = taskComments.filter(c => c.taskId === task.id).length;
                const overdue = task.dueDate && task.dueDate.slice(0, 10) < today && task.status !== 'completed';
                return <article className="mod-task-card" key={task.id} draggable={!busyId} data-dragging={dragging === task.id || undefined}
                  onDragStart={event => {
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', task.id);
                    setDragging(task.id);
                  }}
                  onDragEnd={() => { setDragging(''); setDestination(''); }}>
                  <div className="mod-task-top">
                    <div className="mod-task-badges">
                      <Badge tone={tone}>{priority}</Badge>
                      {overdue && <Badge tone="rose">Vencida</Badge>}
                    </div>
                    <TaskMenu task={task} edit={() => setEditing(task)} remove={() => setDeleting(task)} busy={busyId === task.id} update={statusValue => moveTask(task.id, statusValue)} />
                  </div>
                  <button type="button" className="mod-task-title" onClick={() => setEditing(task)}>{task.title}</button>
                  {!projectId && <p>{projects.find(project => project.id === task.projectId)?.name}</p>}
                  {task.blockedReason && <span className="mod-task-blocked" title={task.blockedReason}><CircleAlert size={14} /> Bloqueada</span>}
                  <footer>
                    <span className="mod-meta">
                      {task.dueDate && <><CalendarDays size={14} />{formatDate(task.dueDate)}</>}
                      {commentCount > 0 && <span className="mod-comment-pill" title="Comentarios"><MessageSquare size={13} />{commentCount}</span>}
                    </span>
                    <Avatar person={person} />
                  </footer>
                </article>;
              })}
              {!column.length && <p className="mod-column-empty">Sin tareas</p>}
            </div>
          </section>;
        })}
      </div>}
    {editing && <TaskForm task={editing.id ? editing : null} projects={projects} users={users} teams={teams} comments={taskComments} initialProject={filter}
      close={() => setEditing(null)}
      onSubmit={body => commit(props, editing.id ? `/tasks/${editing.id}` : '/tasks',
        { method: editing.id ? 'PATCH' : 'POST', body }, editing.id ? 'Tarea actualizada' : 'Tarea creada')}
      onDelete={task => commit(props, `/tasks/${task.id}`, { method: 'DELETE' }, 'Tarea eliminada')}
      onAddComment={(taskId, body) => commit(props, `/tasks/${taskId}/comments`, { method: 'POST', body: { body } }, 'Comentario publicado')} />}
    {deleting && <ConfirmDialog title="Eliminar tarea" description={`¿Seguro que deseas eliminar «${deleting.title}»?`}
      close={() => setDeleting(null)}
      onConfirm={() => commit(props, `/tasks/${deleting.id}`, { method: 'DELETE' }, 'Tarea eliminada')} />}
  </section>;
}

function DeliverableForm({ deliverable, projects, initialProject, close, onSubmit }) {
  return <FormDialog icon={ClipboardList} title={deliverable ? 'Editar entregable' : 'Nuevo entregable'}
    description="Define qué debe entregar el equipo y cuándo."
    submitLabel={deliverable ? 'Guardar cambios' : 'Crear entregable'} close={close} onSubmit={form => onSubmit({
      projectId: form.get('projectId') || deliverable?.projectId,
      title: form.get('title'), dueDate: form.get('dueDate') || null, description: form.get('description'),
    })}>
    {!deliverable && <Field label="Proyecto">{id => <select id={id} name="projectId" defaultValue={initialProject} required>
      <option value="" disabled>Selecciona un proyecto</option>
      {projects.map(project => <option value={project.id} key={project.id}>{project.name}</option>)}
    </select>}</Field>}
    <Field label="Nombre del entregable">{id => <input id={id} name="title" defaultValue={deliverable?.title} maxLength={160} required />}</Field>
    <Field label="Descripción">{id => <textarea id={id} name="description" defaultValue={deliverable?.description} rows={3} maxLength={3000} />}</Field>
    <Field label="Fecha límite">{id => <input id={id} name="dueDate" type="date" defaultValue={dateValue(deliverable?.dueDate)} />}</Field>
  </FormDialog>;
}

function EvidenceForm({ projects, deliverables, initialProject, initialDeliverable, close, onSubmit }) {
  const [projectId, setProjectId] = useState(initialProject || '');
  const [deliverableId, setDeliverableId] = useState(initialDeliverable || '');
  const [source, setSource] = useState('file');
  const [fileName, setFileName] = useState('');
  return <FormDialog icon={UploadCloud} title="Subir evidencia" description="Adjunta el material de un entregable para que pueda revisarse."
    submitLabel="Enviar evidencia" close={close} onSubmit={form => {
      if (source === 'file') {
        const file = form.get('file');
        if (!file || !(file instanceof File) || file.size === 0) throw new Error('Selecciona un archivo válido que no esté vacío.');
        if (file.size > 10 * 1024 * 1024) throw new Error('El archivo supera el límite permitido de 10 MB.');
        if (BLOCKED_UPLOAD_EXTENSIONS.test(file.name)) throw new Error('Tipo de archivo ejecutable no permitido por seguridad.');
        return onSubmit(form);
      }
      const rawUrl = String(form.get('url') || '').trim();
      if (!rawUrl.startsWith('https://')) throw new Error('El enlace debe comenzar por https://');
      return onSubmit(Object.fromEntries(form));
    }}>
    <Field label="Proyecto">{id => <select id={id} name="projectId" value={projectId} onChange={event => {
      setProjectId(event.target.value);
      setDeliverableId('');
    }} required>
      <option value="" disabled>Selecciona un proyecto</option>
      {projects.map(project => <option value={project.id} key={project.id}>{project.name}</option>)}
    </select>}</Field>
    <Field label="Entregable">{id => <select id={id} name="deliverableId" value={deliverableId}
      onChange={event => setDeliverableId(event.target.value)} required>
      <option value="" disabled>Selecciona un entregable</option>
      {deliverables.filter(item => item.projectId === projectId).map(item => <option value={item.id} key={item.id}>{item.title}</option>)}
    </select>}</Field>
    <Field label="Título">{id => <input id={id} name="title" maxLength={160} required />}</Field>
    <Field label="Descripción">{id => <textarea id={id} name="description" rows={2} maxLength={3000} />}</Field>
    <fieldset className="mod-source">
      <legend>Tipo de evidencia</legend>
      <div className="mod-source-options">
        <label><input type="radio" name="source" value="file" checked={source === 'file'} onChange={() => { setSource('file'); setFileName(''); }} /><FileText size={17} />Archivo</label>
        <label><input type="radio" name="source" value="url" checked={source === 'url'} onChange={() => setSource('url')} /><Link2 size={17} />Enlace de GitHub</label>
      </div>
    </fieldset>
    {source === 'file' ? <label className="mod-upload">
      <UploadCloud size={24} />
      <strong>{fileName || 'Selecciona un archivo'}</strong>
      <span>Documentos, imágenes u otros archivos de hasta 10 MB</span>
      <input name="file" aria-label="Seleccionar archivo" type="file" required onChange={event => setFileName(event.target.files?.[0]?.name || '')} />
    </label> : <Field label="Enlace de GitHub">{id => <input id={id} name="url" type="url" maxLength={2000} placeholder="https://github.com/…" required />}</Field>}
  </FormDialog>;
}

function ReviewForm({ item, close, onSubmit }) {
  const [choice, setChoice] = useState(item.status === 'changes_requested' ? 'changes_requested' : 'approved');
  return <FormDialog icon={ClipboardList} title="Revisar evidencia" description={item.title} close={close}
    submitLabel="Guardar revisión" onSubmit={form => onSubmit({ status: choice, reviewNote: form.get('reviewNote') })}>
    <Field label="Resultado de la revisión">{id => <select id={id} value={choice} onChange={event => setChoice(event.target.value)}>
      <option value="approved">Aprobar</option><option value="changes_requested">Solicitar cambios</option>
    </select>}</Field>
    <Field label={choice === 'changes_requested' ? 'Observaciones requeridas' : 'Observaciones (opcional)'}>
      {id => <textarea id={id} name="reviewNote" rows={4} maxLength={3000} defaultValue={item.reviewNote} required={choice === 'changes_requested'} />}
    </Field>
  </FormDialog>;
}

function PreviewDialog({ item, close }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const mode = isPreviewable(item);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(mode !== null);
  const src = `/api/evidences/${item.id}/file?inline=1`;

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    if (mode !== 'text') return undefined;
    let active = true;
    fetch(src, { credentials: 'same-origin' })
      .then(async res => {
        if (!res.ok) throw new Error('No se pudo cargar la vista previa.');
        return res.text();
      })
      .then(content => { if (active) setText(content); })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [mode, src]);

  return <dialog className="mod-dialog mod-dialog--wide" ref={dialogRef} aria-labelledby={titleId} onCancel={e => { e.preventDefault(); close(); }}>
    <div className="mod-confirm">
      <header>
        <IconTile icon={Eye} tone="blue" />
        <button className="mod-icon-button mod-dialog-close" type="button" onClick={close} aria-label="Cerrar"><X size={20} /></button>
        <h2 id={titleId}>{item.title}</h2>
        <p>{[item.fileName, formatBytes(item.fileSize)].filter(Boolean).join(' · ')}</p>
      </header>
      <div className="mod-preview-box">
        {mode === 'image' && (
          <>
            {loading && <p className="mod-meta">Cargando imagen…</p>}
            {error ? <p className="mod-error" role="alert">{error}</p> : (
              <img src={src} alt={item.title} className="mod-preview-image"
                onLoad={() => setLoading(false)}
                onError={() => { setLoading(false); setError('No se pudo cargar la imagen.'); }} />
            )}
          </>
        )}
        {mode === 'pdf' && (
          <>
            {loading && <p className="mod-meta">Cargando documento PDF…</p>}
            {error ? <p className="mod-error" role="alert">{error}</p> : (
              <iframe src={src} title={item.title} className="mod-preview-pdf"
                onLoad={() => setLoading(false)}
                onError={() => { setLoading(false); setError('No se pudo mostrar el PDF en línea.'); }} />
            )}
          </>
        )}
        {mode === 'text' && (loading ? <p className="mod-meta">Cargando contenido…</p> : error ? <p className="mod-error" role="alert">{error}</p> : <pre className="mod-preview-code">{text}</pre>)}
      </div>
      <footer>
        <a className="mod-button mod-button--outline" href={`/api/evidences/${item.id}/file`}><ArrowDownToLine size={16} />Descargar</a>
        <Button variant="filled" onClick={close}>Cerrar</Button>
      </footer>
    </div>
  </dialog>;
}

function EvidenceItem({ item, user, users, reviews, canReview, openReview, openPreview, onDelete }) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const [label, tone] = EVIDENCE_STATUSES[item.status] || EVIDENCE_STATUSES.submitted;
  const Icon = item.url ? Link2 : item.mimeType?.startsWith('image/') ? Image : FileText;
  const author = personName(users, item.authorId);
  const previewMode = !item.url && isPreviewable(item);
  const canDelete = canReview || (item.authorId === user?.id && item.status !== 'approved');

  return <article className="mod-evidence-item">
    <IconTile icon={Icon} tone={item.url ? 'blue' : 'purple'} />
    <div className="mod-evidence-info">
      <h3>{item.title}</h3>
      {(author || item.createdAt) && <span>{[author, formatDate(item.createdAt), item.fileName, formatBytes(item.fileSize)].filter(Boolean).join(' · ')}</span>}
      {item.description && <p>{item.description}</p>}
      {item.reviewNote && <p className="mod-review-note"><strong>Observaciones</strong> {item.reviewNote}</p>}
      {reviews.length > 0 && <details className="mod-review-history" onToggle={event => setHistoryOpen(event.currentTarget.open)}>
        <summary>Historial de revisión ({reviews.length})</summary>
        {historyOpen && <ul>
          {reviews.map(review => <li key={review.id}>
            <strong>{EVIDENCE_STATUSES[review.status]?.[0] || review.status}</strong>{' · '}
            {[personName(users, review.reviewerId), formatDate(review.createdAt)].filter(Boolean).join(' · ')}
            {review.reviewNote && <p>{review.reviewNote}</p>}
          </li>)}
        </ul>}
      </details>}
    </div>
    <Badge tone={tone} dot>{label}</Badge>
    <div className="mod-evidence-actions">
      {previewMode && <Button variant="text" icon={Eye} onClick={openPreview}>Ver</Button>}
      {item.url
        ? <a className="mod-button mod-button--text" href={item.url} target="_blank" rel="noreferrer"><ArrowUpRight size={16} />Abrir enlace</a>
        : <a className="mod-button mod-button--text" href={`/api/evidences/${item.id}/file`}><ArrowDownToLine size={16} />Descargar</a>}
      {canReview && <Button onClick={openReview}>Revisar</Button>}
      {canDelete && <button type="button" className="mod-icon-button" aria-label={`Eliminar evidencia ${item.title}`} onClick={onDelete}><Trash2 size={15} /></button>}
    </div>
  </article>;
}

export function Evidence(props) {
  const { data, user, projectId, embedded, navigate } = props;
  const { projects = [], deliverables = [], evidences = [], evidenceReviews = [], users = [] } = data;
  const [projectFilter, setProjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState(null);
  const currentProject = projectId || projectFilter;
  const canReview = user?.role === 'instructor';
  const openUpload = deliverable => setDialog({ type: 'upload', deliverable });
  const matchedDeliverables = deliverables.filter(item => !currentProject || item.projectId === currentProject);

  const visible = matchedDeliverables.filter(item => {
    const itemEvidences = evidences.filter(e => e.deliverableId === item.id);
    const matchesStatus = statusFilter === 'all' || itemEvidences.some(e => e.status === statusFilter);
    const matchesQuery = !query || searchable(item.title).includes(searchable(query))
      || itemEvidences.some(evidence => searchable(`${evidence.title} ${evidence.description}`).includes(searchable(query)));
    return matchesStatus && matchesQuery;
  });

  const actions = <>
    {canReview && <Button icon={Plus} onClick={() => setDialog({ type: 'deliverable' })} disabled={!projects.length}>Nuevo entregable</Button>}
    <Button variant="filled" icon={UploadCloud} onClick={() => openUpload()} disabled={!matchedDeliverables.length}>Subir evidencia</Button>
  </>;

  return <section className={embedded ? 'mod-embedded' : 'mod-page'}>
    {!embedded && <Heading title="Evidencias" description="Consulta entregables, comparte archivos y revisa las entregas de cada proyecto." action={actions}>
      {projectId && <Button variant="text" icon={ArrowLeft} className="mod-back" onClick={() => navigate('proyectos', projectId)}>Volver al proyecto</Button>}
    </Heading>}
    <div className="mod-toolbar">
      <SearchBox label="Buscar evidencias o entregables" value={query} onChange={setQuery} />
      {!projectId && <select className="mod-control" aria-label="Filtrar evidencias por proyecto" value={projectFilter} onChange={event => setProjectFilter(event.target.value)}>
        <option value="">Todos los proyectos</option>
        {projects.map(project => <option value={project.id} key={project.id}>{project.name}</option>)}
      </select>}
      <div className="mod-chips" aria-label="Filtrar por estado de evidencia">
        {[['all', 'Todas'], ...Object.entries(EVIDENCE_STATUSES).map(([k, [lbl]]) => [k, lbl])].map(([val, lbl]) => (
          <button key={val} type="button" aria-pressed={statusFilter === val} onClick={() => setStatusFilter(val)}>{lbl}</button>
        ))}
      </div>
      {embedded && <div className="mod-toolbar-action">{actions}</div>}
    </div>
    {visible.length ? <div className="mod-deliverables">
      {visible.map(item => {
        const files = evidences.filter(evidence => evidence.deliverableId === item.id && (statusFilter === 'all' || evidence.status === statusFilter));
        return <section className="mod-card mod-deliverable" key={item.id}>
          <header>
            <IconTile icon={ClipboardList} tone="green" />
            <div>
              <h2>{item.title}</h2>
              <span className="mod-meta">
                {!projectId && projects.find(project => project.id === item.projectId)?.name}
                {item.dueDate && <><CalendarDays size={15} />{formatDate(item.dueDate)}</>}
              </span>
              {item.description && <p>{item.description}</p>}
            </div>
            <div className="mod-inline-actions">
              <Button icon={Plus} variant="text" onClick={() => openUpload(item)}>Añadir evidencia</Button>
              {canReview && <button type="button" className="mod-icon-button" aria-label={`Editar entregable ${item.title}`} onClick={() => setDialog({ type: 'edit-deliverable', item })}><Pencil size={15} /></button>}
              {canReview && <button type="button" className="mod-icon-button" aria-label={`Eliminar entregable ${item.title}`} onClick={() => setDialog({ type: 'delete-deliverable', item })}><Trash2 size={15} /></button>}
            </div>
          </header>
          {files.length ? files.map(ev => <EvidenceItem key={ev.id} item={ev} user={user} users={users} canReview={canReview}
            reviews={evidenceReviews.filter(review => review.evidenceId === ev.id)}
            openReview={() => setDialog({ type: 'review', item: ev })}
            openPreview={() => setDialog({ type: 'preview', item: ev })}
            onDelete={() => setDialog({ type: 'delete-evidence', item: ev })} />) : <p className="mod-deliverable-empty">Todavía no se han enviado evidencias.</p>}
        </section>;
      })}
    </div> : <Empty icon={FileText} title={matchedDeliverables.length ? 'Sin coincidencias' : 'Aún no hay entregables'}
      description={matchedDeliverables.length ? 'Prueba otra búsqueda o cambia el filtro.' : 'Las evidencias se agrupan por entregable del proyecto.'} />}
    {dialog?.type === 'deliverable' && <DeliverableForm projects={projects} initialProject={currentProject || projects[0]?.id || ''}
      close={() => setDialog(null)} onSubmit={body => commit(props, '/deliverables', { method: 'POST', body }, 'Entregable creado')} />}
    {dialog?.type === 'edit-deliverable' && <DeliverableForm deliverable={dialog.item} projects={projects}
      close={() => setDialog(null)} onSubmit={body => commit(props, `/deliverables/${dialog.item.id}`, { method: 'PATCH', body }, 'Entregable actualizado')} />}
    {dialog?.type === 'delete-deliverable' && <ConfirmDialog title="Eliminar entregable"
      description={`Se eliminará «${dialog.item.title}» y todas sus evidencias asociadas.`}
      close={() => setDialog(null)}
      onConfirm={() => commit(props, `/deliverables/${dialog.item.id}`, { method: 'DELETE' }, 'Entregable eliminado')} />}
    {dialog?.type === 'upload' && <EvidenceForm projects={projects} deliverables={deliverables} close={() => setDialog(null)}
      initialProject={dialog.deliverable?.projectId || currentProject || matchedDeliverables[0]?.projectId}
      initialDeliverable={dialog.deliverable?.id || matchedDeliverables[0]?.id}
      onSubmit={body => commit(props, '/evidences', { method: 'POST', body }, 'Evidencia enviada a revisión')} />}
    {dialog?.type === 'review' && <ReviewForm item={dialog.item} close={() => setDialog(null)}
      onSubmit={body => commit(props, `/evidences/${dialog.item.id}/review`, { method: 'PATCH', body }, 'Revisión guardada')} />}
    {dialog?.type === 'preview' && <PreviewDialog item={dialog.item} close={() => setDialog(null)} />}
    {dialog?.type === 'delete-evidence' && <ConfirmDialog title="Eliminar evidencia"
      description={`¿Seguro que deseas eliminar «${dialog.item.title}»?`}
      close={() => setDialog(null)}
      onConfirm={() => commit(props, `/evidences/${dialog.item.id}`, { method: 'DELETE' }, 'Evidencia eliminada')} />}
  </section>;
}

function AssistantTaskForm({ draft, projectId, close, onSubmit }) {
  return <FormDialog icon={ListTodo} title="Crear tarea desde la historia" submitLabel="Crear tarea" close={close}
    onSubmit={form => onSubmit({ projectId, title: form.get('title'), description: form.get('description'), status: 'pending', priority: 'medium' })}>
    <Field label="Título">{id => <input id={id} name="title" maxLength={140} required />}</Field>
    <Field label="Descripción y criterios de aceptación">{id => <textarea id={id} name="description" defaultValue={draft} rows={7} maxLength={8000} required />}</Field>
  </FormDialog>;
}

export function Assistant(props) {
  const { data, user, projectId, intent, navigate, notify } = props;
  const { projects = EMPTY_ITEMS, aiDrafts = EMPTY_ITEMS, tasks = EMPTY_ITEMS, deliverables = EMPTY_ITEMS, aiStatus } = data;
  const [activeProject, setActiveProject] = useState(projectId || projects[0]?.id || '');
  const [kind, setKind] = useState('story');
  const [prompt, setPrompt] = useState('');
  const [from, setFrom] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return toDateInput(date);
  });
  const [to, setTo] = useState(() => toDateInput(new Date()));
  const [draft, setDraft] = useState('');
  const [model, setModel] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [configError, setConfigError] = useState('');
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [deletingDraft, setDeletingDraft] = useState(null);
  const [confirmClearKey, setConfirmClearKey] = useState(false);
  const cooldown = useCooldown();

  // Google AI Studio free API key state (browser or workspace-wide)
  const [showAiConfig, setShowAiConfig] = useState(() => intent === 'config');
  const [browserKey, setBrowserKey] = useState(() => localStorage.getItem('forma_gemini_key') || '');
  const [keyInput, setKeyInput] = useState(() => localStorage.getItem('forma_gemini_key') || '');
  const [discoveredModels, setDiscoveredModels] = useState(EMPTY_ITEMS);
  const [selectedModel, setSelectedModel] = useState(() => {
    const stored = localStorage.getItem('forma_gemini_model');
    if (stored && stored !== 'local-template') return stored;
    if (aiStatus?.model && aiStatus.model !== 'local-template') return aiStatus.model;
    return 'gemini-2.5-flash-lite';
  });
  const [configFeedback, setConfigFeedback] = useState('');

  useEffect(() => {
    if (intent === 'config') setShowAiConfig(true);
  }, [intent]);

  const source = projectId || activeProject || projects[0]?.id || '';
  const saved = aiDrafts.filter(item => item.projectId === source && item.kind === kind);
  const availableModels = discoveredModels.length
    ? discoveredModels
    : (aiStatus?.models?.length ? aiStatus.models : ['gemini-2.5-flash-lite', 'gemini-2.0-flash-lite']);
  const activeEngineLabel = browserKey
    ? `Google AI Studio (este navegador) · ${selectedModel}`
    : aiStatus?.configured
      ? `${aiStatus.provider === 'gemini' ? 'Google AI Studio' : 'Proveedor IA'} (${aiStatus.source === 'workspace' ? 'espacio' : 'entorno'}) · ${aiStatus.model}`
      : 'Plantilla contextual local (sin clave externa)';

  const projectTasks = tasks.filter(t => t.projectId === source);
  const projectBlockers = projectTasks.filter(t => t.blockedReason && t.status !== 'completed');
  const projectDeliverables = deliverables.filter(d => d.projectId === source);

  function resetDraft() {
    setDraft('');
    setModel('');
    setError('');
  }

  function aiHeaders() {
    return browserKey ? { 'x-gemini-api-key': browserKey } : undefined;
  }

  function saveBrowserKey() {
    const trimmed = keyInput.trim();
    if (trimmed.length < 15) {
      setConfigError('Ingresa una API Key válida de Google AI Studio (mínimo 15 caracteres).');
      return;
    }
    localStorage.setItem('forma_gemini_key', trimmed);
    localStorage.setItem('forma_gemini_model', selectedModel);
    window.dispatchEvent(new Event('forma-ai-key-change'));
    setBrowserKey(trimmed);
    setConfigError('');
    setConfigFeedback(`Clave guardada en este navegador (${selectedModel}).`);
    notify?.('Google AI Studio activado en este navegador');
  }

  function clearBrowserKey() {
    localStorage.removeItem('forma_gemini_key');
    localStorage.removeItem('forma_gemini_model');
    window.dispatchEvent(new Event('forma-ai-key-change'));
    setBrowserKey('');
    setKeyInput('');
    setConfigError('');
    setConfigFeedback('Se quitó la clave del navegador.');
    notify?.('Clave del navegador eliminada');
  }

  async function saveWorkspaceKey() {
    if (busy) return;
    const trimmed = keyInput.trim();
    if (trimmed && trimmed.length < 15) {
      setConfigError('La API Key de Google AI Studio debe tener al menos 15 caracteres.');
      return;
    }
    setBusy('config');
    setConfigError('');
    setConfigFeedback('');
    try {
      await commit(props, '/ai/config', {
        method: 'POST',
        body: { apiKey: trimmed, model: selectedModel },
      }, 'Google AI Studio guardado en PostgreSQL para el espacio');
      setConfigFeedback(`Configuración guardada en el espacio (${selectedModel}).`);
    } catch (failure) {
      setConfigError(failure.message || 'No se pudo guardar la configuración.');
    } finally {
      setBusy('');
    }
  }

  async function clearWorkspaceKey() {
    setBusy('config');
    setConfigError('');
    setConfigFeedback('');
    try {
      await commit(props, '/ai/config', { method: 'POST', body: { clear: true } }, 'Se restauró el modo de plantilla local');
      clearBrowserKey();
      setConfigFeedback('Espacio restaurado a plantilla local.');
    } catch (failure) {
      setConfigError(failure.message || 'No se pudo limpiar la configuración.');
    } finally {
      setBusy('');
    }
  }

  async function testConnection() {
    if (busy || cooldown.active) return;
    const trimmed = keyInput.trim();
    if (trimmed && trimmed.length < 15) {
      setConfigError('La API Key debe tener al menos 15 caracteres.');
      return;
    }
    setBusy('test');
    setConfigError('');
    setConfigFeedback('');
    try {
      const result = await api('/ai/test', {
        method: 'POST',
        headers: trimmed ? undefined : aiHeaders(),
        body: { apiKey: trimmed, model: selectedModel },
      });
      if (Array.isArray(result.models) && result.models.length) {
        setDiscoveredModels(result.models);
      }
      if (result.model) {
        setSelectedModel(result.model);
        localStorage.setItem('forma_gemini_model', result.model);
        window.dispatchEvent(new Event('forma-ai-key-change'));
      }
      setConfigFeedback(`Conexión exitosa con ${result.model} (${result.latencyMs} ms). Solo modelos de texto gratuitos.`);
      notify?.('Conexión verificada con Google AI Studio');
      cooldown.start(2);
    } catch (failure) {
      if (failure.status === 429 && failure.retryAfter) cooldown.start(failure.retryAfter);
      setConfigError(failure.message || 'No se pudo conectar con Google AI Studio.');
    } finally {
      setBusy('');
    }
  }

  async function generate(event) {
    event.preventDefault();
    if (busy || cooldown.active) return;
    if (kind === 'summary') {
      const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
      if (!Number.isFinite(days) || days < 0 || days > 365) {
        setError('Selecciona un periodo válido de hasta 366 días.');
        return;
      }
    }
    setBusy('generate');
    setError('');
    try {
      const result = await api('/ai', {
        method: 'POST',
        headers: aiHeaders(),
        body: { projectId: source, kind, prompt, from, to, model: (browserKey || aiStatus?.provider === 'gemini') ? selectedModel : undefined },
      });
      setDraft(result.text);
      setModel(result.model || '');
      notify?.('Borrador generado');
      const cdSec = Number(aiStatus?.rateLimits?.cooldownSeconds);
      if (cdSec > 0) cooldown.start(cdSec);
    } catch (failure) {
      if (failure.status === 429 && failure.retryAfter) cooldown.start(failure.retryAfter);
      setError(failure.message || 'No se pudo generar el borrador.');
    } finally {
      setBusy('');
    }
  }

  async function save() {
    if (busy) return;
    setBusy('save');
    setError('');
    try {
      await commit(props, '/ai/drafts', {
        method: 'POST',
        body: { projectId: source, kind, text: draft, prompt: kind === 'story' ? prompt : `${from} a ${to}`, model: model || 'local-template' },
      }, 'Borrador guardado');
    } catch (failure) {
      setError(failure.message || 'No se pudo guardar el borrador.');
    } finally {
      setBusy('');
    }
  }

  async function removeDraft(item) {
    setBusy('delete');
    setError('');
    try {
      await commit(props, `/ai/drafts/${item.id}`, { method: 'DELETE' }, 'Borrador eliminado');
    } catch (failure) {
      setError(failure.message || 'No se pudo eliminar el borrador.');
    } finally {
      setBusy('');
    }
  }

  async function copyDraft() {
    if (!draft) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Portapapeles no disponible en este navegador.');
      await navigator.clipboard.writeText(draft);
      notify?.('Texto copiado al portapapeles');
    } catch {
      notify?.('No se pudo copiar automáticamente; selecciona el texto manualmente.', 'error');
    }
  }

  return <section className="mod-page">
    <Heading title="Asistente IA" description="Redacta historias de usuario y resúmenes a partir del contexto real en PostgreSQL.">
      {projectId && <Button variant="text" icon={ArrowLeft} className="mod-back" onClick={() => navigate('proyectos', projectId)}>Volver al proyecto</Button>}
    </Heading>
    {!projects.length ? <Empty icon={Sparkles} title="Elige un proyecto para empezar" description="El asistente utiliza el objetivo y la actividad de cada proyecto."
      action={<Button onClick={() => navigate('proyectos')}>Ver proyectos</Button>} /> : <>
      <section className="mod-card mod-ai-banner" aria-label="Motor de inteligencia artificial">
        <div className="mod-ai-status">
          <IconTile icon={KeyRound} tone={(browserKey || aiStatus?.configured) ? 'green' : 'purple'} />
          <div>
            <strong>Motor activo: {activeEngineLabel}</strong>
            <span>Conecta una API Key gratuita de Google AI Studio o trabaja sin costo con la plantilla local.</span>
          </div>
        </div>
        <Button icon={Settings2} variant={showAiConfig ? 'filled' : 'outline'} onClick={() => setShowAiConfig(v => !v)}>
          {showAiConfig ? 'Ocultar configuración' : 'Configurar Google AI Studio'}
        </Button>
      </section>

      {showAiConfig && (
        <section className="mod-card mod-ai-config" aria-label="Configuración de Google AI Studio">
          <div className="mod-ai-steps">
            <span>1. Obtén tu clave gratuita en <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio <ArrowUpRight size={14} /></a></span>
            <span>2. Pega la clave (AIza…) y elige un modelo gratuito</span>
            <span>3. Prueba la conexión antes de guardar</span>
          </div>
          <div className="mod-field-row">
            <Field label="API Key de Google AI Studio (gratuita)">{id => (
              <input id={id} type="password" value={keyInput} onChange={e => setKeyInput(e.target.value)}
                placeholder="AIzaSy..." autoComplete="off" maxLength={200} />
            )}</Field>
            <Field label="Modelo Gemini de texto gratuito (Lite)">{id => (
              <select id={id} value={selectedModel} onChange={e => setSelectedModel(e.target.value)}>
                {availableModels.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            )}</Field>
          </div>
          {configFeedback && <span className="mod-success-pill"><Check size={15} />{configFeedback}</span>}
          {configError && <p className="mod-error" role="alert"><CircleAlert size={16} />{configError}</p>}
          <div className="mod-ai-config-actions">
            <Button icon={Sparkles} onClick={testConnection} disabled={Boolean(busy) || cooldown.active}>
              {busy === 'test' ? 'Probando…' : cooldown.active ? `Espera ${cooldown.remaining}s` : 'Probar conexión'}
            </Button>
            <Button variant="filled" onClick={saveBrowserKey} disabled={Boolean(busy)}>Usar en este navegador</Button>
            {user?.role === 'instructor' && (
              <Button onClick={saveWorkspaceKey} disabled={Boolean(busy) || (!keyInput.trim() && aiStatus?.source !== 'workspace')}>
                {busy === 'config' ? 'Guardando…' : 'Guardar para todo el espacio'}
              </Button>
            )}
            {(browserKey || (user?.role === 'instructor' && aiStatus?.source === 'workspace')) && (
              <Button variant="text" onClick={() => user?.role === 'instructor' && aiStatus?.source === 'workspace' ? setConfirmClearKey(true) : clearBrowserKey()} disabled={Boolean(busy)}>
                Usar plantilla local
              </Button>
            )}
          </div>
        </section>
      )}

      <div className="mod-assistant">
        <form className="mod-card mod-assistant-form" onSubmit={generate}>
          <div className="mod-card-title"><IconTile icon={Sparkles} /><div><h2>Generar borrador</h2><p>Configura qué quieres redactar.</p></div></div>
          <Field label="Proyecto">{id => <select id={id} value={source} disabled={Boolean(busy || projectId)}
            onChange={event => { setActiveProject(event.target.value); resetDraft(); }}>
            {projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
          </select>}</Field>
          <div className="mod-context-pill">
            <span>Contexto conectado: <strong>{projectTasks.length}</strong> tareas · <strong>{projectBlockers.length}</strong> bloqueos · <strong>{projectDeliverables.length}</strong> entregables</span>
          </div>
          <div className="mod-chips" aria-label="Tipo de borrador">
            {[['story', 'Historia de usuario', ListTodo], ['summary', 'Resumen de avance', FileText]].map(([value, label, Icon]) =>
              <button type="button" key={value} disabled={Boolean(busy)} aria-pressed={kind === value}
                onClick={() => { if (kind !== value) { setKind(value); resetDraft(); } }}><Icon size={17} />{label}</button>)}
          </div>
          {kind === 'story' ? <Field label="Contexto adicional (opcional)">{id => <textarea id={id} value={prompt} rows={5} maxLength={1500}
            placeholder="Ej. Necesitamos que el equipo pueda identificar qué entregas vencen esta semana." onChange={event => setPrompt(event.target.value)} />}</Field> :
            <div className="mod-field-row">
              <Field label="Desde">{id => <input id={id} type="date" value={from} max={to || undefined} onChange={event => setFrom(event.target.value)} required />}</Field>
              <Field label="Hasta">{id => <input id={id} type="date" value={to} min={from || undefined} onChange={event => setTo(event.target.value)} required />}</Field>
            </div>}
          <Button type="submit" variant="filled" icon={Sparkles} disabled={Boolean(busy) || cooldown.active}>
            {busy === 'generate' ? 'Generando…' : cooldown.active ? `Disponible en ${cooldown.remaining}s` : 'Generar borrador'}
          </Button>
        </form>
        <section className="mod-card mod-assistant-result" aria-label="Borrador generado">
          <div className="mod-card-title"><IconTile icon={FileText} tone="blue" /><div><h2>Borrador</h2><p>Revisa el contenido y edítalo antes de guardarlo.</p></div></div>
          {draft || model ? <>
            <Field label="Contenido del borrador">{id => <textarea id={id} className="mod-draft-text" value={draft} rows={11}
              onChange={event => setDraft(event.target.value)} maxLength={15000} />}</Field>
            {model && <span className="mod-meta">{model === 'local-template' ? 'Plantilla local enriquecida' : model}</span>}
            <div className="mod-draft-actions">
              <Button icon={Copy} onClick={copyDraft} disabled={!draft.trim() || Boolean(busy)}>Copiar</Button>
              {kind === 'story' && <Button icon={ArrowRight} disabled={!draft.trim() || Boolean(busy)} onClick={() => setShowTaskForm(true)}>Convertir en tarea</Button>}
              <Button variant="filled" icon={Bookmark} onClick={save} disabled={!draft.trim() || Boolean(busy)}>{busy === 'save' ? 'Guardando…' : 'Guardar borrador'}</Button>
            </div>
          </> : <div className="mod-assistant-placeholder" role="status"><Sparkles size={26} />
            <p>{busy === 'generate' ? 'Preparando tu borrador…' : 'El texto generado aparecerá aquí.'}</p></div>}
        </section>
      </div>
      {error && <p className="mod-error" role="alert"><CircleAlert size={17} />{error}</p>}
      {saved.length > 0 && <section className="mod-card mod-draft-list">
        <h2>Borradores guardados ({saved.length})</h2>
        {saved.map(item => (
          <div className="mod-draft-row" key={item.id}>
            <button type="button" className="mod-draft-open" onClick={() => { setDraft(item.text); setModel(item.model || 'Guardado'); if (item.prompt) setPrompt(item.prompt); setError(''); }} disabled={Boolean(busy)}>
              <FileText size={18} />
              <span className="mod-draft-preview">
                <strong>{item.text.split('\n').find(line => line.trim())}</strong>
                {item.prompt && <small>Prompt: {item.prompt}</small>}
              </span>
              <span className="mod-meta">{formatDate(item.createdAt)}</span>
              <ArrowUpRight size={16} />
            </button>
            {(user?.role === 'instructor' || item.authorId === user?.id) && (
              <button type="button" className="mod-icon-button" aria-label="Eliminar borrador" disabled={Boolean(busy)} onClick={() => setDeletingDraft(item)}>
                <Trash2 size={15} />
              </button>
            )}
          </div>
        ))}
      </section>}
    </>}
    {showTaskForm && <AssistantTaskForm draft={draft} projectId={source} close={() => setShowTaskForm(false)}
      onSubmit={body => commit(props, '/tasks', { method: 'POST', body }, 'Historia convertida en tarea')} />}
    {deletingDraft && <ConfirmDialog title="Eliminar borrador"
      description="Se eliminará este borrador guardado de la base de datos."
      close={() => setDeletingDraft(null)}
      onConfirm={() => removeDraft(deletingDraft)} />}
    {confirmClearKey && <ConfirmDialog title="Restaurar plantilla local"
      description="Se eliminará la API Key compartida de Google AI Studio guardada en el espacio."
      confirmLabel="Restaurar"
      close={() => setConfirmClearKey(false)}
      onConfirm={clearWorkspaceKey} />}
  </section>;
}
