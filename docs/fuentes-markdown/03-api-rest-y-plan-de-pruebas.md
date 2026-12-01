# Diseño de API REST y Plan de Pruebas

## 1. Diseño de la API REST (`/api`)

Todas las rutas se sirven bajo el prefijo `/api`, verifican cabecera `Origin` en métodos mutables (`POST`, `PATCH`, `PUT`, `DELETE`) y responden JSON con `Cache-Control: no-store`.

### 1.1 Salud, Sesión y Espacio de Trabajo

| Método | Ruta | Acceso | Descripción | Respuesta |
|---|---|---|---|---|
| `GET` | `/api/health` | Público | Verifica disponibilidad del API y estado de PostgreSQL (`db`). | `200 { ok, db }` |
| `GET` | `/api/docs` | Público | Documentación interactiva HTML de los endpoints REST. | `200 text/html` |
| `GET` | `/api/openapi.json` | Público | Especificación formal OpenAPI 3.0.3 (también en `docs/api/openapi.json`). | `200 OpenAPI JSON` |
| `GET` | `/api/session` | Público | Obtiene el usuario autenticado (o sesión demo si `DEMO_MODE=true`). | `200 { user, demo }` |
| `POST` | `/api/login` | Público | Inicia sesión con `{ email, password }`; límite de 20 intentos/min por IP. | `200 { user, demo }` / `401` / `429` |
| `POST` | `/api/logout` | Autenticado | Elimina la sesión en `sessions` y limpia la cookie `forma_session`. | `204` |
| `GET` | `/api/workspace` | Autenticado | Retorna proyectos, equipos, usuarios, tareas, comentarios, entregables, evidencias, revisiones, actividad, borradores IA y `dbInfo`. | `200 Workspace` |

### 1.2 Usuarios y Equipos

| Método | Ruta | Acceso | Cuerpo / Parámetros | Respuesta |
|---|---|---|---|---|
| `POST` | `/api/users` | Instructor | `{ name, email, role, password (>=12), color? }` | `201 User` / `409` |
| `PATCH` | `/api/users/:id` | Instructor | `{ name?, role?, color? }` | `200 User` / `404` |
| `POST` | `/api/teams` | Instructor | `{ name, description?, color?, members: [{ userId, responsibility }] }` | `201 Team` |
| `PATCH` | `/api/teams/:id` | Instructor | `{ name?, description?, color?, members? }` | `200 Team` / `404` |
| `DELETE` | `/api/teams/:id` | Instructor | Elimina equipo si no tiene proyectos asociados. | `204` / `409` |

### 1.3 Proyectos, Tareas y Comentarios

| Método | Ruta | Acceso | Cuerpo / Parámetros | Respuesta |
|---|---|---|---|---|
| `POST` | `/api/projects` | Instructor | `{ name, description?, category?, teamId, dueDate?, ficha?, sprint?, status? }` | `201 Project` |
| `PATCH` | `/api/projects/:id` | Instructor | Actualiza campos del proyecto y registra actividad. | `200 Project` / `404` |
| `DELETE` | `/api/projects/:id` | Instructor | Elimina el proyecto en cascada. | `204` / `404` |
| `POST` | `/api/tasks` | Miembro / Instructor | `{ projectId, title, description?, status?, priority?, assigneeId?, dueDate?, blockedReason? }` | `201 Task` |
| `PATCH` | `/api/tasks/:id` | Miembro / Instructor | Actualiza tarea o estado Kanban (`pending`, `in_progress`, `review`, `completed`). | `200 Task` |
| `DELETE` | `/api/tasks/:id` | Miembro / Instructor | Elimina tarea y registra evento en `activity`. | `204` / `404` |
| `POST` | `/api/tasks/:id/comments` | Miembro / Instructor | `{ body }` — Publica comentario en `task_comments`. | `201 Comment` |

### 1.4 Entregables y Evidencias

| Método | Ruta | Acceso | Cuerpo / Parámetros | Respuesta |
|---|---|---|---|---|
| `POST` | `/api/deliverables` | Instructor | `{ projectId, title, description?, dueDate? }` | `201 Deliverable` |
| `PATCH` | `/api/deliverables/:id` | Instructor | `{ title?, description?, dueDate? }` | `200 Deliverable` |
| `DELETE` | `/api/deliverables/:id` | Instructor | Elimina entregable y sus evidencias en cascada. | `204` |
| `POST` | `/api/evidences` | Miembro / Instructor | `multipart/form-data` (`deliverableId`, `title`, `description?`, `file`) **o** JSON con `url` (`https://`). Máx. 10 MB. | `201 Evidence` / `400` / `413` |
| `GET` | `/api/evidences/:id/file` | Miembro / Instructor | Descarga el binario desde PostgreSQL (`?inline=1` para vista previa segura). | `200 Binary` / `404` |
| `PATCH` | `/api/evidences/:id/review` | Instructor | `{ status: 'approved' \| 'changes_requested', reviewNote }` (nota obligatoria al pedir cambios). | `200 Evidence` / `403` |
| `DELETE` | `/api/evidences/:id` | Autor (no aprobada) / Instructor | Elimina evidencia y registra en `activity`. | `204` / `403` |

### 1.5 Asistente IA (Google AI Studio / OpenAI / Plantilla local)

| Método | Ruta | Acceso | Cuerpo / Parámetros | Respuesta |
|---|---|---|---|---|
| `GET` | `/api/ai/status` | Autenticado | Consulta proveedor, origen y modelos Gemini gratuitos sin exponer claves. | `200 AiStatus` |
| `POST` | `/api/ai/config` | Instructor | `{ apiKey?, model?, clear? }` — Guarda o limpia clave en `app_settings`. | `200 AiStatus` / `403` |
| `POST` | `/api/ai/test` | Autenticado | `{ apiKey?, model? }` — Verifica conexión y latencia contra Google AI Studio. | `200 { ok, model, latencyMs }` |
| `POST` | `/api/ai` | Miembro / Instructor | `{ projectId, kind: 'story' \| 'summary', prompt?, from?, to?, model? }` (soporta `x-gemini-api-key`). | `200 { text, model }` |
| `POST` | `/api/ai/drafts` | Miembro / Instructor | `{ projectId, kind, text, prompt?, model? }` | `201 Draft` |
| `DELETE` | `/api/ai/drafts/:id` | Autor / Instructor | Elimina un borrador guardado. | `204` / `403` |

---

## 2. Plan de pruebas (Funcionales, Seguridad, API y Usabilidad)

### Estrategia de verificación
Las pruebas se ejecutan de forma automatizada contra un servidor real (Express + Vite + PostgreSQL en memoria `PGLITE_DIR=memory://` para aislamiento total) utilizando **Playwright** en [tests/workspace.spec.js](../../tests/workspace.spec.js).

### Matriz de casos de prueba y trazabilidad (`RF` / `HU`)

| ID | Caso de prueba | Tipo | RF / HU verificados | Resultado observado |
|---|---|---|---|---|
| **CP-01** | Creación de proyecto, creación de tarea y transición en Kanban (menú + drag-and-drop) | Funcional E2E | `RF-12`, `RF-17`, `RF-19`, `HU-12`, `HU-17`, `HU-18` | **Aprobado:** La tarea persiste tras recargar y actualiza el estado en PostgreSQL sin errores de consola. |
| **CP-02** | Navegación móvil (`390x844`) en Inicio, Proyectos, Tareas, Equipos, Evidencias y Asistente | Usabilidad / Responsive | `RNF-04`, `RF-15`, `RF-22`, `RF-28`, `HU-15`, `HU-22` | **Aprobado:** Todas las pantallas mantienen `scrollWidth <= 390 px` sin desplazamiento horizontal. |
| **CP-03** | Registro de cuenta de aprendiz, asignación a equipo, cierre de sesión y control de permisos | Seguridad / Roles | `RF-01`, `RF-02`, `RF-06`, `RF-08`, `HU-01`, `HU-02`, `HU-07`, `HU-09` | **Aprobado:** Al iniciar sesión como aprendiz se ocultan las acciones de instructor y persiste el cierre de sesión. |
| **CP-04** | Carga de evidencia, revisión por instructor, asistente IA, conversión a tarea y comentario | Integración E2E | `RF-21`, `RF-25`, `RF-27`, `RF-33`, `RF-34`, `HU-21`, `HU-24`, `HU-26`, `HU-29`, `HU-32` | **Aprobado:** Flujo completo de archivo, revisión, historia IA, conversión a tarea y comentario persistido. |
| **CP-05** | Aislamiento de equipo, descarga/vista previa, comentarios, borradores IA y eliminación CRUD | API / Seguridad | `RF-10`, `RF-14`, `RF-20`, `RF-24`, `RF-28`, `RNF-02` | **Aprobado:** Usuario externo bloqueado (`404`/`403`), aprendiz bloqueado al aprobar (`403`) y CRUD `201`/`200`/`204`. |
| **API-01** | Prueba independiente de API REST, OpenAPI (`/api/docs`, `/api/openapi.json`) y BD en memoria | API / Contrato | `RF-01`–`RF-35`, `RNF-01`, `RNF-03`, `RNF-06` | **Aprobado:** Validado con `npm.cmd run test:api` sin depender de navegador. |
| **API-PROD-01** | Arranque en modo producción (`DEMO_MODE=false`) con `ADMIN_EMAIL` / `ADMIN_PASSWORD` y login de ambos roles | Seguridad / Producción | `RF-01`, `RF-03`, `RF-06`, `HU-01`, `HU-07` | **Aprobado:** Cuentas demo rechazadas (`401`), login de instructor y aprendiz reales verificado (`200`). |

### Resultados verificados de pruebas de usabilidad por pantalla

| Pantalla / Ruta | Viewport | `scrollWidth` observado | Validación de interacción y accesibilidad | Estado |
|---|---|---|---|---|
| `/` (Dashboard) | `390 x 844` / `1280 x 800` | `<= 390 px` / `<= 1280 px` | Gráfico SVG legible, filtro por equipo y tarjetas navegables. | Aprobado |
| `/#/proyectos` | `390 x 844` / `1280 x 800` | `<= 390 px` / `<= 1280 px` | Búsqueda, chips de estado, categoría y ordenamiento accesibles. | Aprobado |
| `/#/tareas` (Kanban) | `390 x 844` / `1280 x 800` | `<= 390 px` / `<= 1280 px` | Selector móvil de columna y drag-and-drop en escritorio operativos. | Aprobado |
| `/#/equipos` | `390 x 844` / `1280 x 800` | `<= 390 px` / `<= 1280 px` | Tarjetas de equipo, KPIs y modales con foco automático y `Escape`. | Aprobado |
| `/#/evidencias` | `390 x 844` / `1280 x 800` | `390 px` / `<= 1280 px` | Botones de entregable y filtros envueltos sin desbordamiento horizontal. | Aprobado |
| `/#/asistente` | `390 x 844` / `1280 x 800` | `<= 390 px` / `<= 1280 px` | Generación, edición, copia y guardado de borradores con feedback de estado. | Aprobado |

### Comandos de ejecución
```powershell
# Compilar frontend para producción
npm.cmd run build

# Pruebas funcionales de API y modo producción (sin navegador)
npm.cmd run test:api

# Ejecutar pruebas E2E y de API con Playwright
$env:FORMA_BROWSER_PATH="$env:LOCALAPPDATA\BraveSoftware\Brave-Browser\Application\brave.exe"
npm.cmd test
```

### Validación con Postman y OpenAPI
- Especificación OpenAPI `3.0.3` completa (`28` rutas / `32` operaciones, esquema de seguridad `cookieAuth`, cuerpos de petición y esquemas de respuesta) en [openapi.json](../api/openapi.json), `/api/openapi.json` y `/api/docs`.
- Colección secuencial importable en [Forma_API.postman_collection.json](../api/Forma_API.postman_collection.json) organizada en 6 carpetas con encadenamiento automático de IDs (`pm.collectionVariables`), limpieza de registros y cierre de sesión (`POST /api/logout`) al final.

### Alcance de integraciones externas
- **Proveedores IA externos (OpenAI / Gemini):** La integración REST en `server/ai.js` está implementada y lista para usar mediante `AI_API_KEY` o `GEMINI_API_KEY`; en pruebas locales se validó el modo de plantilla contextual sin clave externa.
- **Despliegue Docker:** La configuración de `docker-compose.yml` con `DEMO_MODE=false` pasó `docker compose --env-file .env.production.example config`; su arranque en vivo requiere tener el motor Docker iniciado o desplegar en servidor externo.

---

## 3. Despliegue en Servidor (Sprint 4)

El proyecto incluye configuración lista para despliegue reproducible en servidor mediante **Docker** y **Docker Compose**:

1. **Contenedor de aplicación (`Dockerfile`):** Construcción multi-etapa con Node 22 Alpine que compila `dist/` (`vite build`) y ejecuta Express sirviendo la API y los archivos estáticos en el puerto `3001`, con `HEALTHCHECK` sobre `/api/health`.
2. **Orquestación con PostgreSQL real (`docker-compose.yml`):** Levanta un servidor **PostgreSQL 17** (`postgres:17-alpine`) con volumen persistente (`forma_pg_data`) y conecta automáticamente **Forma** mediante `DATABASE_URL`.
3. **Comando de despliegue en servidor:**
   ```bash
   docker compose up -d --build
   ```
   También puede desplegarse directamente sin Docker en cualquier servidor Node.js >= 22.12 + PostgreSQL ejecutando `npm ci`, `npm run build`, `npm run db:setup` y `npm start`.

