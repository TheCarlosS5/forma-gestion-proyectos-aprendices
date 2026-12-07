# Diseño de API REST, Política de Rate Limiting y Plan Formal de Pruebas (QA)

**Proyecto:** Forma — Plataforma de Seguimiento de Proyectos ADSO  
**Autor:** Carlos Stiven Gutiérrez Ramírez · Ficha 3407799 · ADSO · SENA · Diciembre de 2026  

---

## 1. Diseño de la API REST (`/api`) — 30 rutas / 34 operaciones

Todas las rutas se sirven bajo el prefijo `/api`, cumplen el contrato OpenAPI 3.0.3 (`docs/api/openapi.json`), verifican cabecera `Origin` en métodos mutables (`POST`, `PATCH`, `PUT`, `DELETE`), rechazan cuerpos que no sean objetos JSON planos (`400`) y responden con `Cache-Control: no-store`.

### 1.1 Salud, Documentación, Sesión y Espacio de Trabajo (7 rutas / 7 operaciones)

| # | Método | Ruta | Acceso | Descripción / Cuerpo | Respuestas |
|---|---|---|---|---|---|
| 1 | `GET` | `/api/health` | Público | Verifica disponibilidad del API y estado de PostgreSQL (`connected`, `engine`, `external`, `version`). Protegido por `readLimiter`. | `200 { ok, status, db }` / `429` |
| 2 | `GET` | `/api/docs` | Público | Documentación interactiva HTML de los endpoints REST. | `200 text/html` |
| 3 | `GET` | `/api/openapi.json` | Público | Especificación formal OpenAPI 3.0.3 (sincronizada con `docs/api/openapi.json`). | `200 OpenAPI JSON` |
| 4 | `GET` | `/api/session` | Público | Obtiene el usuario autenticado (o sesión demo si `DEMO_MODE=true`). Protegido por `readLimiter`. | `200 { user, demo }` / `429` |
| 5 | `POST` | `/api/login` | Público | Inicia sesión con `{ email, password }`. Protegido por `loginIpLimiter` + `loginAccountLimiter` (resetea clave de cuenta al autenticar). | `200 { user, demo }` / `401` / `429 (Retry-After)` |
| 6 | `POST` | `/api/logout` | Autenticado | Elimina la sesión en `sessions` y limpia la cookie `forma_session`. | `204` |
| 7 | `GET` | `/api/workspace` | Autenticado | Retorna `projects`, `teams`, `users`, `tasks`, `taskComments`, `deliverables`, `evidences` (con `fileSize` en bytes), `evidenceReviews`, `activity`, `aiDrafts`, `dbInfo` y **`aiStatus`**. Protegido por `readLimiter`. | `200 Workspace` / `401` / `429` |

### 1.2 Usuarios y Equipos (5 rutas / 6 operaciones)

| # | Método | Ruta | Acceso | Cuerpo / Parámetros | Respuestas |
|---|---|---|---|---|---|
| 8 | `POST` | `/api/users` | Rol `instructor` | `{ name, email, role, password (>=12), color? }` | `201 User` / `403` / `409` / `429` |
| 9 | `PATCH` | `/api/users/:id` | Rol `instructor` | `{ name?, role?, color? }` | `200 User` / `403` / `404` / `429` |
| 10 | `POST` | `/api/teams` | Rol `instructor` | `{ name, description?, color?, members: [{ userId, responsibility }] }` | `201 Team` / `403` / `429` |
| 11 | `PATCH` | `/api/teams/:id` | Rol `instructor` | `{ name?, description?, color?, members? }` | `200 Team` / `403` / `404` / `429` |
| 11b | `DELETE` | `/api/teams/:id` | Rol `instructor` | Elimina equipo si no tiene proyectos asociados. | `204` / `403` / `409` / `429` |

### 1.3 Proyectos, Tareas y Comentarios (6 rutas / 9 operaciones)

| # | Método | Ruta | Acceso | Cuerpo / Parámetros | Respuestas |
|---|---|---|---|---|---|
| 12 | `POST` | `/api/projects` | Rol `instructor` | `{ name, description?, category?, teamId, dueDate?, color?, icon?, ficha?, sprint?, status? }` | `201 Project` / `403` / `429` |
| 13 | `PATCH` | `/api/projects/:id` | Rol `instructor` | Actualiza campos del proyecto y registra evento en `activity`. | `200 Project` / `403` / `404` / `429` |
| 13b | `DELETE` | `/api/projects/:id` | Rol `instructor` | Elimina el proyecto en cascada. | `204` / `403` / `404` / `429` |
| 14 | `POST` | `/api/tasks` | Miembro / `instructor` | `{ projectId, title, description?, status?, priority?, assigneeId?, dueDate?, blockedReason? }` | `201 Task` / `404` / `429` |
| 15 | `PATCH` | `/api/tasks/:id` | Miembro / `instructor` | Actualiza tarea o transición Kanban (`pending`, `in_progress`, `review`, `completed`). | `200 Task` / `404` / `429` |
| 15b | `DELETE` | `/api/tasks/:id` | Miembro / `instructor` | Elimina tarea y registra evento en `activity`. | `204` / `404` / `429` |
| 16 | `POST` | `/api/tasks/:id/comments` | Miembro / `instructor` | `{ body }` — Publica comentario en `task_comments`. | `201 Comment` / `404` / `429` |

### 1.4 Entregables y Evidencias (6 rutas / 7 operaciones)

| # | Método | Ruta | Acceso | Cuerpo / Parámetros | Respuestas |
|---|---|---|---|---|---|
| 17 | `POST` | `/api/deliverables` | Rol `instructor` | `{ projectId, title, description?, dueDate? }` | `201 Deliverable` / `403` / `429` |
| 18 | `PATCH` | `/api/deliverables/:id` | Rol `instructor` | `{ title?, description?, dueDate? }` | `200 Deliverable` / `403` / `404` / `429` |
| 18b | `DELETE` | `/api/deliverables/:id` | Rol `instructor` | Elimina entregable y sus evidencias en cascada. | `204` / `403` / `404` / `429` |
| 19 | `POST` | `/api/evidences` | Miembro / `instructor` | `multipart/form-data` (`deliverableId`, `title`, `description?`, `file`, máx. 10 MB, verificación de magic bytes) **o** JSON con `url` (`https://` público). Protegido por `uploadLimiter`. Retorna `Evidence` con `fileSize`. | `201 Evidence` / `400` / `413` / `429 (Retry-After)` |
| 20 | `GET` | `/api/evidences/:id/file` | Miembro / `instructor` | Descarga el binario desde PostgreSQL (`?inline=1` para vista previa segura de PDF, imagen o texto con CSP `default-src 'none'; frame-ancestors 'self'`). | `200 Binary` / `404` |
| 21 | `PATCH` | `/api/evidences/:id/review` | Rol `instructor` | `{ status: 'approved' \| 'changes_requested', reviewNote }` (nota obligatoria al pedir cambios). | `200 Evidence` / `403` / `429` |
| 22 | `DELETE` | `/api/evidences/:id` | Autor (no aprobada) / `instructor` | Elimina evidencia y registra en `activity`. | `204` / `403` / `409` / `429` |

### 1.5 Asistente IA y Chatbot Contextual (8 rutas / 8 operaciones)

| # | Método | Ruta | Acceso | Cuerpo / Parámetros | Respuestas |
|---|---|---|---|---|---|
| 23 | `GET` | `/api/ai/status` | Autenticado | Consulta proveedor activo, origen de clave, política de cooldown y modelos disponibles sin exponer secretos. | `200 AiStatus` |
| 24 | `POST` | `/api/ai/config` | Rol `instructor` | `{ apiKey?, model?, clear? }` — Cifra la clave con AES-256-GCM (`enc:v1:`) en `app_settings` o limpia configuración. Protegido por `aiConfigLimiter`. | `200 AiStatus` / `400` / `403` / `429 (Retry-After)` |
| 25 | `POST` | `/api/ai/models` | Rol `instructor` o clave propia | `{ apiKey?, model? }` (soporta `x-gemini-api-key`) — Lista modelos gratuitos compatibles desde Google AI Studio o lista por defecto. Protegido por `aiConfigLimiter`. | `200 { models, source }` / `403` / `429` |
| 26 | `POST` | `/api/ai/test` | Rol `instructor` o clave propia | `{ apiKey?, model? }` — Verifica conexión y latencia (`latencyMs`) contra Google AI Studio. Protegido por `aiConfigLimiter`. | `200 { ok, model, latencyMs, models }` / `400` / `429` / `502` |
| 27 | `POST` | `/api/ai/chat` | Miembro / `instructor` | `{ message, projectId?, history?, model? }` — Chatbot contextual por rol (`RoleChatbot`) con aislamiento anti-prompt-injection (`<contexto_bd_no_confiable>`). Protegido por `aiGenerateLimiter`. | `200 { reply, role, model }` / `429 (Retry-After)` / `502` |
| 28 | `POST` | `/api/ai` | Miembro / `instructor` | `{ projectId, kind: 'story' \| 'summary', prompt?, from?, to?, model? }` (soporta `x-gemini-api-key`). Protegido por `aiGenerateLimiter`. | `200 { text, model }` / `429 (Retry-After)` |
| 29 | `POST` | `/api/ai/drafts` | Miembro / `instructor` | `{ projectId, kind, text, prompt?, model? }` — Guarda borrador generado/editado. Protegido por `aiGenerateLimiter`. | `201 Draft` / `429` |
| 30 | `DELETE` | `/api/ai/drafts/:id` | Autor / `instructor` | Elimina un borrador guardado. | `204` / `403` / `404` |

> **Verificación de contrato:** `30` rutas únicas y `34` operaciones HTTP (`26` rutas de 1 operación + `4` rutas con 2 operaciones: `/teams/{id}`, `/projects/{id}`, `/tasks/{id}`, `/deliverables/{id}`), coincidiendo al 100% con `docs/api/openapi.json`.

---

## 2. Matriz de Políticas de Rate Limiting y Cooldowns (`server/rateLimit.js`)

El módulo `server/rateLimit.js` implementa **7 limitadores independientes** con almacenamiento en memoria acotado (`maxKeys = 5000`), limpieza automática de entradas expiradas y soporte para enfriamiento (*cooldown*) entre peticiones consecutivas.

### Cabeceras estándar devueltas
- En respuestas exitosas y `429`: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` (epoch en segundos).
- En respuestas `429 Too Many Requests`: `Retry-After` (segundos) y cuerpo JSON `{ error, code: 'RATE_LIMITED', retryAfter, limit, remaining: 0, resetAt }`.

| # | Limitador | Clave (`keyFn`) | Ventana (`windowMs`) | Máximo (`max`) | Cooldown (`cooldownMs`) | Rutas protegidas |
|---|---|---|---|---|---|---|
| 1 | `loginIpLimiter` | `req.ip` | `60 000 ms` (1 min) | `15` | `0 ms` | `POST /api/login` |
| 2 | `loginAccountLimiter` | `email` normalizado (fallback `req.ip`) | `300 000 ms` (5 min) | `8` | `0 ms` | `POST /api/login` (se reinicia con `resetKey(email)` al iniciar sesión) |
| 3 | `aiGenerateLimiter` | `req.user.id \|\| req.ip` | `60 000 ms` (1 min) | `12` (configurable vía `AI_RATE_LIMIT_MAX`) | `3 000 ms` (3 s, configurable vía `FORMA_AI_COOLDOWN_MS` / `AI_COOLDOWN_MS`) | `POST /api/ai`, `POST /api/ai/chat`, `POST /api/ai/drafts` |
| 4 | `aiConfigLimiter` | `req.user.id \|\| req.ip` | `60 000 ms` (1 min) | `8` | `2 000 ms` (2 s, acotado por `min(2000, policy.cooldownMs)`) | `POST /api/ai/config`, `POST /api/ai/models`, `POST /api/ai/test` |
| 5 | `uploadLimiter` | `req.user.id \|\| req.ip` | `300 000 ms` (5 min) | `10` | `0 ms` | `POST /api/evidences` |
| 6 | `writeLimiter` | `req.user.id \|\| req.ip` | `60 000 ms` (1 min) | `60` | `0 ms` | Rutas autenticadas mutables (`POST`, `PATCH`, `PUT`, `DELETE`) excepto `/ai*` y `/evidences` |
| 7 | `readLimiter` | `req.user.id \|\| req.ip` | `60 000 ms` (1 min) | `120` | `0 ms` | `GET /api/health`, `GET /api/session`, `GET /api/workspace` |

En el frontend, el hook `src/useCooldown.js` consume el campo `retryAfter` (o cabecera `Retry-After`) para bloquear controles durante el enfriamiento y mostrar la cuenta regresiva en tiempo real.

---

## 3. Plan Formal de Pruebas (QA)

### 3.1 Criterios de Entrada y Salida
- **Criterios de entrada:**
  - Esquema SQL (`server/schema.sql`) aplicado sin errores (14 tablas, 14 índices).
  - Contrato OpenAPI (`docs/api/openapi.json`) actualizado con 30 rutas y 34 operaciones.
  - Compilación limpia de producción (`npm.cmd run build`) sin errores de empaquetado.
- **Criterios de salida:**
  - `100%` de las pruebas de API (`npm.cmd run test:api`: `4/4`) aprobadas.
  - `100%` de las pruebas E2E en navegador (`npx playwright test`: `6/6`) aprobadas sin errores de consola ni desbordamiento horizontal.
  - Cero regresiones en aislamiento de equipos, control de roles (`RBAC`), cifrado `AES-256-GCM` y respuestas `429` con `Retry-After`.

### 3.2 Tipos de prueba y Acuerdos de Nivel de Servicio (SLAs)
| Tipo de prueba | Herramienta / Suite | Alcance | SLA objetivo |
|---|---|---|---|
| **Pruebas de API, Seguridad y Contrato** | `node --test` (`tests/api.test.mjs`) | Contrato OpenAPI, RBAC, aislamiento multi-equipo, `429 + Retry-After`, AES-256-GCM, magic bytes, CSP PDF, `DEMO_MODE=false` + `SEED_ADSO`. | Ejecución total `< 60 s`; `0` fallos. |
| **Pruebas E2E y Usabilidad Responsive** | Playwright 1.65.1 (`tests/workspace.spec.js`) | Flujos críticos en escritorio (`1280x800`) y móvil (`390x844`), tema Dark/Light, vista previa PDF inline, búsqueda `Ctrl+K`, Kanban y `RoleChatbot`. | Ejecución total `< 90 s`; `scrollWidth <= viewport`; `0` errores de consola. |
| **Compilación de Producción** | Vite 8.4.0 (`npm.cmd run build`) | Bundling de React 19.3.1, CSS OKLCH, fuentes variables y GSAP 3.15.1. | Build `< 5 s`; `0` errores. |

### 3.3 Matriz de 12 Casos de Prueba (`CP-01..CP-08`, `API-01..API-04`) y Trazabilidad

| ID | Caso de prueba | Tipo | RF / RNF trazados | Resultado observado |
|---|---|---|---|---|
| **CP-01** | Creación de proyecto, creación de tarea y transición en Kanban (menú + drag-and-drop) | Funcional E2E | `RF-12`, `RF-17`, `RF-19` | **Aprobado:** La tarea persiste tras recargar y actualiza el estado en PostgreSQL sin errores de consola. |
| **CP-02** | Navegación móvil (`390x844`) en Inicio, Proyectos, Tareas, Equipos, Evidencias y Asistente | Usabilidad / Responsive | `RNF-04`, `RF-15`, `RF-22`, `RF-28` | **Aprobado:** Todas las pantallas mantienen `scrollWidth <= 390 px` sin desplazamiento horizontal. |
| **CP-03** | Registro de cuenta de aprendiz, asignación a equipo, cierre de sesión explícito y control de permisos | Seguridad / RBAC | `RF-01`, `RF-02`, `RF-06`, `RF-08` | **Aprobado:** Al iniciar sesión como aprendiz se ocultan acciones administrativas y persiste el cierre de sesión. |
| **CP-04** | Carga de evidencia, revisión, asistente IA, edición de historia, conversión a tarea y comentario | Integración E2E | `RF-21`, `RF-25`, `RF-27`, `RF-33`, `RF-34` | **Aprobado:** Flujo completo de archivo, revisión, historia IA, conversión a tarea y comentario persistido. |
| **CP-05** | Cambio de tema Dark/Light OKLCH, vista previa PDF inline (`?inline=1`), búsqueda `Ctrl+K` y confirmación al eliminar borrador IA | Usabilidad / Seguridad E2E | `RNF-04`, `RF-26`, `RF-34` | **Aprobado:** Tema alterna correctamente, PDF se previsualiza inline y el diálogo de confirmación protege borradores. |
| **CP-06** | Registro de trabajo de proyecto, aislamiento de miembros, subida de archivo y descarga segura | Seguridad / E2E | `RF-10`, `RF-24`, `RNF-02` | **Aprobado:** Aislamiento estricto por equipo y descarga de evidencias validada en navegador. |
| **CP-07** | Validación de enfriamiento en UI (`useCooldown`) y retroalimentación de estado ante límites de IA | Usabilidad / Resiliencia | `RNF-02`, `RF-33` | **Aprobado:** Los controles respetan el temporizador de enfriamiento sin bloquear el resto de la interfaz. |
| **CP-08** | Interacción con `RoleChatbot` contextual según rol autenticado y selección de proyecto | Funcional / IA | `RF-33`, `RNF-02` | **Aprobado:** El chatbot responde con contexto filtrado por rol y proyecto activo. |
| **API-01** | Prueba funcional de API REST, contrato OpenAPI (`/api/docs`, `/api/openapi.json` con `>= 30` rutas), aislamiento y PostgreSQL en memoria | API / Contrato | `RF-01`–`RF-35`, `RNF-01`, `RNF-03`, `RNF-06` | **Aprobado (`tests/api.test.mjs` #1):** Validado contra PostgreSQL embebido `memory://`. |
| **API-02** | Arranque en modo producción (`DEMO_MODE=false`) con `ADMIN_EMAIL` / `ADMIN_PASSWORD` y login de ambos roles | Seguridad / Producción | `RF-01`, `RF-03`, `RF-06` | **Aprobado (`tests/api.test.mjs` #2):** Cuentas demo rechazadas (`401`), login real verificado (`200`). |
| **API-03** | Seguridad avanzada: CSRF `Origin`, rechazo de JSON array, cifrado `AES-256-GCM` (`enc:v1:`), cooldowns reales (`429 + Retry-After`), magic bytes, CSP PDF y CRUD completo | Seguridad / Rate Limit | `RNF-02`, `RF-24`, `RF-26` | **Aprobado (`tests/api.test.mjs` #3):** Todos los controles de seguridad y `429 + Retry-After` verificados. |
| **API-04** | Arranque con `DEMO_MODE=false` y `SEED_ADSO=true` sin errores de clave foránea y bloqueo de cuentas demo/ADSO | Integridad / Producción | `RNF-02`, `RNF-03` | **Aprobado (`tests/api.test.mjs` #4):** Cuentas demo/ADSO bloqueadas (`401`) y administrador real autenticado (`200`). |

---

## 4. Evidencia Real de Ejecución

Las siguientes suites se ejecutaron sobre el repositorio actual tras los cambios finales:

1. **Compilación de producción (`npm.cmd run build` — Vite 8.4.0):**
   - Resultado: **`dist/` generado sin errores** (`2191` módulos transformados; `dist/assets/index-*.js` `405.69 kB` / `127.82 kB` gzip; `dist/assets/index-*.css` `68.16 kB` / `15.34 kB` gzip).
2. **Suite de pruebas de API (`npm.cmd run test:api` — Node.js Test Runner):**
   - Resultado: **`4/4` pruebas aprobadas** (`pass 4`, `fail 0`, `skipped 0`, duración total `42.16 s`).
3. **Suite de pruebas E2E (`npx playwright test` — Playwright 1.65.1):**
   - Resultado: **`6/6` pruebas aprobadas** en `tests/workspace.spec.js` (escritorio `1280x800` y móvil `390x844`).

### Comandos de reproducción
```powershell
# Compilar frontend para producción
npm.cmd run build

# Pruebas de API REST, seguridad, rate limiting y modo producción (4/4)
npm.cmd run test:api

# Pruebas End-to-End en navegador real con Playwright (6/6)
npx playwright test
```
