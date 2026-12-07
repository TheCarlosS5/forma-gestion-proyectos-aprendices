# Arquitectura de Software, Modelo Entidad-Relación, UML y PostgreSQL

**Proyecto:** Forma — Plataforma de Seguimiento de Proyectos ADSO  
**Autor:** Carlos Stiven Gutiérrez Ramírez · Ficha 3407799 · ADSO · SENA · Diciembre de 2026  

---

## 1. Arquitectura de software en tres capas

![Diagrama de Arquitectura en 3 capas](../diagramas/01-arquitectura.png)

**Forma** implementa una arquitectura cliente-servidor desacoplada en **tres capas**, diseñada para desarrollo ágil con Vite 8.4.0 y despliegue unificado en producción sobre Node.js (`>= 22.12`) + Express 5.3.0:

```mermaid
flowchart LR
    U["Navegador Web (Coordinador / Aprendiz)"] -->|"HTTPS / Cookie HttpOnly + SameSite=Lax"| FE["Capa de Presentación<br/>React 19.3.1 + Vite 8.4.0 (src/)<br/>M3 Expressive OKLCH · GSAP 3.15.1 · RoleChatbot · useCooldown"]
    FE -->|"JSON & multipart/form-data (/api/*)"| BE["Capa de Lógica, Seguridad y API REST<br/>Node.js >= 22.12 + Express 5.3.0 (server/)<br/>rateLimit.js · crypto.js (AES-256-GCM) · auth.js · evidences.js · ai.js"]
    BE -->|"SQL parametrizado ($1..$n) + Transacciones ACID"| DB[("Capa de Datos (14 tablas · 14 índices)<br/>PostgreSQL 19.0 embebido (@electric-sql/pglite)<br/>o PostgreSQL 17+ externo (pg / docker-compose.yml)")]
    BE -->|"TLS 1.3 + Anti-Prompt-Injection"| AI["Proveedor IA Externo (Opcional)<br/>Google AI Studio (Gemini) / OpenAI-compatible"]
```

### 1.1 Responsabilidad por capa y módulos nuevos

1. **Capa de Presentación (`src/`):**
   - **Sistema de diseño M3 Expressive OKLCH (`src/app.css`):** Paleta perceptual en espacio `oklch()` con soporte nativo para tema oscuro y claro (`color-scheme: dark | light`), tokens `--md-sys-color-*` (superficies tonales, primario, secundario, terciario, error e info), tipografía variable (`Inter Variable` y `Manrope Variable`) y escala de radios M3 (`--radius-xs` a `--radius-xl`).
   - **Animaciones accesibles con GSAP 3.15.1 (`src/App.jsx`):** Integración mediante `@gsap/react` (`useGSAP`) con `gsap.matchMedia()` respetando `(prefers-reduced-motion: no-preference)` para transiciones de tarjetas, paneles y modales sin penalizar la accesibilidad motriz.
   - **Iconografía:** `lucide-react` 1.84.0 combinado con `Forma Material Symbols` (`woff2`).
   - **Componentes y hooks clave:**
     - `src/App.jsx`: Enrutamiento por hash, sesión, barra superior con búsqueda global (`Ctrl+K`), panel analítico SVG, cambio de tema Dark/Light y **`RoleChatbot`** (asistente contextual flotante adaptado al rol del usuario autenticado).
     - `src/modules.jsx` y `src/modules-extra.jsx`: Módulos independientes para **Proyectos**, **Tareas (Kanban + comentarios)**, **Equipos y Cuentas**, **Entregables y Evidencias (vista previa inline de PDF, imágenes y texto)** y **Asistente IA**.
     - `src/useCooldown.js`: Hook reactivo (`remaining`, `active`, `start(seconds)`, `reset()`) que sincroniza los temporizadores de enfriamiento del cliente con las cabeceras `Retry-After` y respuestas `429` del backend.
     - `src/api.js`: Cliente HTTP unificado (`credentials: 'same-origin'`) con manejo homogéneo de errores, `Retry-After` y soporte JSON/`FormData`.

2. **Capa de Lógica, Seguridad y Controladores (`server/`):**
   - `server/index.js`: Servidor Express 5.3.0, cabeceras de seguridad (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`), protección CSRF por validación estricta de `Origin`, montaje de limitadores de tasa y rutas de sesión/usuarios.
   - `server/rateLimit.js`: Motor centralizado de control de tráfico con **7 limitadores** (`loginIpLimiter`, `loginAccountLimiter`, `aiGenerateLimiter`, `aiConfigLimiter`, `uploadLimiter`, `writeLimiter`, `readLimiter`), soporte para ventanas deslizantes, **cooldowns** entre solicitudes consecutivas, limpieza periódica de memoria con límite `maxKeys = 5000`, y emisión estándar de cabeceras `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` y `Retry-After` ante respuestas HTTP `429`.
   - `server/crypto.js`: Cifrado autenticado **AES-256-GCM** con prefijo versionado `enc:v1:<iv>:<tag>:<ciphertext>` y derivación de clave `scryptSync` (`forma-settings-aes256gcm-v1`) para proteger secretos persistidos en `app_settings` (como claves API de IA).
   - `server/auth.js`: Hashing `scrypt` con sal aleatoria, comparación en tiempo constante (`timingSafeEqual`) y sesiones persistentes en PostgreSQL mediante tokens opacos (`sha256`).
   - `server/evidences.js`: Carga segura con **Multer 2.5.0** en memoria (límite 10 MB), sanitización de nombres de archivo, bloqueo de extensiones ejecutables, verificación de **magic bytes** (`%PDF-`, PNG, JPEG, GIF, WEBP), validación de URLs HTTPS públicas (bloqueo SSRF de IPs privadas/locales) y vista previa inline (`?inline=1`) con CSP restrictiva (`default-src 'none'; frame-ancestors 'self'`).
   - `server/ai.js`: Generación de historias/resúmenes, descubrimiento dinámico de modelos (`POST /api/ai/models`), prueba de latencia (`POST /api/ai/test`) y chat contextual (`POST /api/ai/chat`) con aislamiento **anti-prompt-injection** (`<contexto_bd_no_confiable>`).
   - `server/workspace.js`, `server/projects.js`, `server/validation.js`, `server/docs.js`: Agregación de espacio de trabajo (`aiStatus`, `fileSize`), controladores transaccionales, validación estricta y especificación OpenAPI 3.0.3 (`docs/api/openapi.json`).

3. **Capa de Datos (`server/db.js`, `server/schema.sql`, `server/seed.js`):**
   - Motor dual transparente compatible con **PostgreSQL 14–19**:
     - **Embebido:** **PostgreSQL 19.0** mediante `@electric-sql/pglite` (persistencia en `.data/postgres` o `memory://` para pruebas).
     - **Externo / Contenedor:** **PostgreSQL 17** (`postgres:17-alpine` en `docker-compose.yml`) o instancia externa vía `DATABASE_URL` con `pg.Pool`.

---

## 2. Modelo Entidad-Relación (PostgreSQL · 14 tablas · 14 índices)

![Modelo Entidad-Relación de Forma](../diagramas/02-modelo-er.png)

El esquema físico definido en `server/schema.sql` consta exactamente de **14 tablas** relacionales y **14 índices** (6 índices base + 8 índices de rendimiento agregados para consultas de auditoría, sesiones, asignaciones y revisiones):

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "inicia"
    USERS ||--o{ TEAM_MEMBERS : "integra"
    TEAMS ||--o{ TEAM_MEMBERS : "agrupa"
    TEAMS ||--o{ PROJECTS : "ejecuta"
    PROJECTS ||--o{ TASKS : "contiene"
    USERS ||--o{ TASKS : "asigna"
    TASKS ||--o{ TASK_COMMENTS : "recibe"
    USERS ||--o{ TASK_COMMENTS : "escribe"
    PROJECTS ||--o{ DELIVERABLES : "define"
    DELIVERABLES ||--o{ EVIDENCES : "recibe"
    USERS ||--o{ EVIDENCES : "adjunta"
    EVIDENCES ||--o{ EVIDENCE_REVIEWS : "registra"
    USERS ||--o{ EVIDENCE_REVIEWS : "evalua"
    PROJECTS ||--o{ ACTIVITY : "audita"
    USERS ||--o{ ACTIVITY : "genera"
    TASKS ||--o{ ACTIVITY : "referencia"
    PROJECTS ||--o{ AI_DRAFTS : "almacena"
    USERS ||--o{ AI_DRAFTS : "redacta"

    USERS {
        text id PK
        text name
        text email UK
        text role "instructor | learner"
        text initials
        text color
        text password_hash
    }
    SESSIONS {
        text token_hash PK
        text user_id FK
        timestamptz expires_at
    }
    TEAMS {
        text id PK
        text name
        text description
        text color
    }
    TEAM_MEMBERS {
        text team_id PK_FK
        text user_id PK_FK
        text responsibility
    }
    PROJECTS {
        text id PK
        text name
        text description
        text category
        text team_id FK
        date due_date
        text color
        text icon
        text status "active | paused | completed"
        text ficha
        text sprint
        timestamptz created_at
    }
    TASKS {
        text id PK
        text project_id FK
        text title
        text description
        text status "pending | in_progress | review | completed"
        text priority "low | medium | high"
        text assignee_id FK
        date due_date
        text blocked_reason
        timestamptz created_at
        timestamptz updated_at
    }
    TASK_COMMENTS {
        text id PK
        text task_id FK
        text author_id FK
        text body
        timestamptz created_at
    }
    DELIVERABLES {
        text id PK
        text project_id FK
        text title
        text description
        date due_date
    }
    EVIDENCES {
        text id PK
        text deliverable_id FK
        text title
        text description
        text url
        text file_name
        text mime_type
        bytea file_data
        text status "submitted | approved | changes_requested"
        text author_id FK
        timestamptz created_at
        text review_note
    }
    EVIDENCE_REVIEWS {
        text id PK
        text evidence_id FK
        text status "approved | changes_requested"
        text review_note
        text reviewer_id FK
        timestamptz created_at
    }
    ACTIVITY {
        text id PK
        text project_id FK
        text user_id FK
        text kind
        text message
        text task_id FK
        text next_status
        timestamptz created_at
    }
    AI_DRAFTS {
        text id PK
        text project_id FK
        text author_id FK
        text kind "story | summary"
        text text
        text prompt
        text model
        timestamptz created_at
    }
    APP_METADATA {
        text key PK
    }
    APP_SETTINGS {
        text key PK
        text value "enc:v1:... (AES-256-GCM)"
        timestamptz updated_at
    }
```

### 2.1 Diccionario completo de las 14 tablas

| # | Tabla | Propósito | Claves y restricciones principales |
|---|---|---|---|
| 1 | `users` | Cuentas de usuario de la plataforma (`instructor` o `learner`). | `PK(id)`, `UNIQUE(email)`, `CHECK(role IN ('instructor', 'learner'))` |
| 2 | `sessions` | Sesiones activas almacenadas por hash SHA-256 del token opaco. | `PK(token_hash)`, `FK(user_id -> users ON DELETE CASCADE)` |
| 3 | `teams` | Equipos de trabajo ADSO con nombre, descripción y color identificador. | `PK(id)` |
| 4 | `team_members` | Relación N:M entre equipos y usuarios con su responsabilidad asignada. | `PK(team_id, user_id)`, `FK` en cascada a `teams` y `users` |
| 5 | `projects` | Proyectos formativos con categoría, ficha, sprint, color, icono y estado. | `PK(id)`, `FK(team_id -> teams)`, `CHECK(status IN ('active', 'paused', 'completed'))` |
| 6 | `tasks` | Tareas del tablero Kanban con prioridad, responsable, bloqueo y trazabilidad temporal (`created_at`, `updated_at`). | `PK(id)`, `FK(project_id -> projects CASCADE)`, `FK(assignee_id -> users SET NULL)`, `CHECK(status)`, `CHECK(priority)` |
| 7 | `task_comments` | Comentarios colaborativos ordenados cronológicamente por tarea. | `PK(id)`, `FK(task_id -> tasks CASCADE)`, `FK(author_id -> users)` |
| 8 | `deliverables` | Entregables o hitos definidos por proyecto con fecha límite. | `PK(id)`, `FK(project_id -> projects CASCADE)` |
| 9 | `evidences` | Evidencias con archivo binario (`bytea`) o enlace HTTPS público (mutuamente excluyentes). | `PK(id)`, `FK(deliverable_id CASCADE)`, `FK(author_id)`, `CHECK((url IS NULL AND file_data IS NOT NULL) OR (url IS NOT NULL AND file_data IS NULL))` |
| 10 | `evidence_reviews` | Historial inmutable de revisiones realizadas sobre cada evidencia. | `PK(id)`, `FK(evidence_id -> evidences CASCADE)`, `FK(reviewer_id -> users)`, `CHECK(status IN ('approved', 'changes_requested'))` |
| 11 | `activity` | Bitácora cronológica de eventos y transiciones de estado por proyecto. | `PK(id)`, `FK(project_id CASCADE)`, `FK(user_id)`, `FK(task_id SET NULL)` |
| 12 | `ai_drafts` | Borradores generados o editados en el Asistente IA con `prompt` y `model`. | `PK(id)`, `FK(project_id CASCADE)`, `FK(author_id)`, `CHECK(kind IN ('story', 'summary'))` |
| 13 | `app_metadata` | Control idempotente de inicialización de semillas (`demo-v1`, `adso-v2`). | `PK(key)` |
| 14 | `app_settings` | Parámetros persistentes del sistema (clave Gemini cifrada con `enc:v1:` AES-256-GCM y modelo activo). | `PK(key)`, `updated_at` |

### 2.2 Diccionario de los 14 índices de rendimiento

| # | Índice | Tabla y columnas | Origen | Propósito de optimización |
|---|---|---|---|---|
| 1 | `tasks_project_idx` | `tasks (project_id)` | Base | Carga rápida de tarjetas Kanban por proyecto. |
| 2 | `task_comments_task_idx` | `task_comments (task_id, created_at ASC)` | Base | Lectura cronológica de comentarios de una tarea. |
| 3 | `projects_team_idx` | `projects (team_id)` | Base | Filtrado de proyectos por equipo asignado. |
| 4 | `deliverables_project_idx` | `deliverables (project_id)` | Base | Consulta de entregables de un proyecto. |
| 5 | `evidences_deliverable_idx` | `evidences (deliverable_id)` | Base | Listado de evidencias por entregable. |
| 6 | `activity_project_date_idx` | `activity (project_id, created_at DESC)` | Base | Bitácora reciente ordenada descendentemente (`LIMIT 120`). |
| 7 | `idx_team_members_user` | `team_members (user_id, team_id)` | PR 1 | Verificación de pertenencia (`requireProject` / `workspace`) sin escaneo completo. |
| 8 | `idx_sessions_expires` | `sessions (expires_at)` | PR 1 | Limpieza eficiente de sesiones expiradas. |
| 9 | `idx_sessions_user` | `sessions (user_id)` | PR 1 | Búsqueda/revocación de sesiones por usuario. |
| 10 | `idx_evidence_reviews_evidence` | `evidence_reviews (evidence_id, created_at DESC)` | PR 1 | Historial de revisiones ordenado por evidencia. |
| 11 | `idx_ai_drafts_project` | `ai_drafts (project_id, created_at DESC)` | PR 1 | Recuperación de borradores IA recientes por proyecto. |
| 12 | `idx_tasks_assignee` | `tasks (assignee_id)` | PR 1 | Filtrado de tareas asignadas y contexto del `RoleChatbot`. |
| 13 | `idx_activity_task` | `activity (task_id)` | PR 1 | Trazabilidad e integridad referencial `ON DELETE SET NULL` en tareas. |
| 14 | `idx_evidences_author` | `evidences (author_id)` | PR 1 | Consulta de autoría en espacio de trabajo y permisos de eliminación. |

---

## 3. Diagramas UML

### 3.1 Diagrama de clases UML (Dominio y servicios de seguridad)

![Diagrama de Clases UML](../diagramas/03-diagrama-uml.png)

```mermaid
classDiagram
    class Usuario {
        +String id
        +String name
        +String email
        +String role
        +String initials
        +String color
        +autenticar(password)
    }
    class Equipo {
        +String id
        +String name
        +String description
        +String color
        +asignarIntegrante(usuario, responsibility)
    }
    class Proyecto {
        +String id
        +String name
        +String category
        +String ficha
        +String sprint
        +String status
        +String color
        +String icon
        +Date dueDate
        +DateTime createdAt
        +calcularProgreso()
    }
    class Tarea {
        +String id
        +String title
        +String status
        +String priority
        +String blockedReason
        +DateTime createdAt
        +DateTime updatedAt
        +moverEstado(nuevoEstado)
        +agregarComentario(autor, cuerpo)
    }
    class Entregable {
        +String id
        +String title
        +String description
        +Date dueDate
    }
    class Evidencia {
        +String id
        +String title
        +String url
        +String fileName
        +String mimeType
        +int fileSize
        +String status
        +verifyMagicBytes(buffer, mime)
        +revisar(revisor, estado, nota)
    }
    class AsistenteIA {
        +generarHistoria(proyecto, prompt)
        +generarResumen(proyecto, desde, hasta)
        +chatContextual(usuario, mensaje, historial)
        +listarModelos(apiKey)
        +guardarBorrador(proyecto, texto, prompt, model)
    }
    class RateLimiter {
        +String name
        +int windowMs
        +int max
        +int cooldownMs
        +middleware(req, res, next)
        +resetKey(rawKey)
    }
    class CryptoService {
        +encryptSecret(plaintext) String
        +decryptSecret(stored) String
    }

    Equipo "1" --> "1..*" Usuario : agrupa
    Equipo "1" --> "0..*" Proyecto : desarrolla
    Proyecto "1" *-- "0..*" Tarea : contiene
    Proyecto "1" *-- "0..*" Entregable : define
    Entregable "1" *-- "0..*" Evidencia : recibe
    Proyecto "1" ..> AsistenteIA : contexto
    AsistenteIA ..> CryptoService : cifra API key
    AsistenteIA ..> RateLimiter : protegido por
    Evidencia ..> RateLimiter : protegido por
```

### 3.2 Diagrama de casos de uso UML

![Diagrama de Casos de Uso UML](../diagramas/04-casos-de-uso.png)

```mermaid
flowchart LR
    C["Rol Coordinador (instructor)"]
    A["Rol Aprendiz (learner)"]

    subgraph Plataforma["Sistema Forma"]
        UC1(["Iniciar / Cerrar sesión"])
        UC2(["Gestionar usuarios y equipos"])
        UC3(["Crear y administrar proyectos"])
        UC4(["Gestionar tablero Kanban y comentarios"])
        UC5(["Definir entregables"])
        UC6(["Subir evidencias (archivo o URL HTTPS)"])
        UC7(["Previsualizar PDF/imagen y revisar evidencias"])
        UC8(["Configurar IA (cifrado AES-256-GCM)"])
        UC9(["Usar Asistente IA y RoleChatbot"])
    end

    C --> UC1
    C --> UC2
    C --> UC3
    C --> UC4
    C --> UC5
    C --> UC7
    C --> UC8
    C --> UC9

    A --> UC1
    A --> UC4
    A --> UC6
    A --> UC9
```

### 3.3 Diagramas de secuencia clave

![Diagramas de Secuencia IA y Evidencias](../diagramas/05-secuencia-ia-evidencias.png)

#### Secuencia A: Autenticación con Rate Limit por IP y cuenta
```mermaid
sequenceDiagram
    actor U as Usuario
    participant FE as Frontend (React + useCooldown)
    participant RL as rateLimit.js (loginIpLimiter + loginAccountLimiter)
    participant AUTH as auth.js + PostgreSQL

    U->>FE: Envía { email, password }
    FE->>RL: POST /api/login
    alt Supera 15 req/min (IP) o 8 req/5min (cuenta)
        RL-->>FE: 429 Too Many Requests + Retry-After + X-RateLimit-*
        FE->>FE: useCooldown.start(retryAfter)
    else Dentro de cuota
        RL->>AUTH: SELECT user & comparePassword (scrypt + timingSafeEqual)
        alt Credenciales inválidas
            AUTH-->>FE: 401 Unauthorized
        else Credenciales válidas
            AUTH->>AUTH: loginAccountLimiter.resetKey(email) + INSERT sessions
            AUTH-->>FE: 200 OK + Set-Cookie forma_session (HttpOnly)
        end
    end
```

#### Secuencia B: Carga de evidencia, verificación de magic bytes y vista previa PDF inline
```mermaid
sequenceDiagram
    actor U as Usuario
    participant FE as Frontend (Módulo Evidencias)
    participant EV as evidences.js (uploadLimiter + Multer 2.5.0)
    participant DB as PostgreSQL (evidences)

    U->>FE: Selecciona archivo PDF (<= 10 MB)
    FE->>EV: POST /api/evidences (multipart/form-data)
    EV->>EV: sanitizeFilename() + blockedUploadExtensions + verifyMagicBytes('%PDF-')
    alt Contenido corrupto o extensión bloqueada
        EV-->>FE: 400 Bad Request
    else Archivo válido
        EV->>DB: INSERT INTO evidences (..., file_data bytea)
        EV-->>FE: 201 Created (incluye fileSize en bytes)
    end
    U->>FE: Abre vista previa
    FE->>EV: GET /api/evidences/:id/file?inline=1
    EV->>EV: Verifica pertenencia al proyecto + verifyMagicBytes()
    EV-->>FE: 200 application/pdf (Content-Disposition: inline; CSP: default-src 'none'; frame-ancestors 'self')
```

#### Secuencia C: RoleChatbot con protección Anti-Prompt-Injection
```mermaid
sequenceDiagram
    actor U as Usuario
    participant RC as RoleChatbot (src/App.jsx)
    participant AI as server/ai.js (aiGenerateLimiter)
    participant CR as server/crypto.js
    participant LLM as Gemini / OpenAI / Local

    U->>RC: Escribe consulta sobre el proyecto
    RC->>AI: POST /api/ai/chat { message, projectId, history }
    AI->>AI: Verifica cooldown (3s) y cuota (12 req/min)
    AI->>CR: decryptSecret(app_settings.gemini_api_key)
    AI->>AI: Serializa contexto en <contexto_bd_no_confiable> (max 12 KB) + regla anti-inyección en systemText
    AI->>LLM: Envía systemText + historial (últimos 10) + userMessageWithContext
    LLM-->>AI: Respuesta generada
    AI-->>RC: 200 { reply, role, model }
```

---

## 4. Conexión a PostgreSQL (Embebido 19.0 vs Docker / Externo 17+)

El proyecto soporta **dos modos reales de PostgreSQL** (compatibles con PostgreSQL 14–19) sin modificar el código de negocio:

### Opción A: PostgreSQL 19.0 embebido (`@electric-sql/pglite`)
Cuando `DATABASE_URL` no está definida, **Forma** inicia **PostgreSQL 19.0** embebido con persistencia en `.data/postgres/` (o `memory://` en pruebas automatizadas):
```powershell
npm.cmd run db:reset
```

### Opción B: PostgreSQL 17 en Docker (`docker-compose.yml`) o servidor externo
El archivo `docker-compose.yml` aprovisiona el servicio `postgres` con la imagen oficial **`postgres:17-alpine`** y healthcheck (`pg_isready`), junto con el contenedor `forma`. Para entornos locales externos (Windows / pgAdmin 4):
1. Crea la base de datos `forma` y configura `.env` con `DATABASE_URL=postgresql://postgres:TU_CONTRASENA@localhost:5432/forma`.
2. Ejecuta migración y verificación:
   ```powershell
   npm.cmd run db:setup
   ```
3. Inicia la aplicación:
   ```powershell
   npm.cmd run dev
   ```
   La barra lateral inferior mostrará el indicador **`PostgreSQL`** confirmando la conexión activa.
