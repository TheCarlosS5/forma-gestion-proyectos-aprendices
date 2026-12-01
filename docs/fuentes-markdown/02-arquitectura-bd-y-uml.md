# Arquitectura de Software, Modelo Entidad-Relación, UML y PostgreSQL

## 1. Arquitectura de software

![Diagrama de Arquitectura en 3 capas](../diagramas/01-arquitectura.png)

**Forma** implementa una arquitectura cliente-servidor desacoplada en **tres capas**, optimizada para desarrollo rápido con Vite y ejecución unificada en producción desde Node.js + Express:

```mermaid
flowchart LR
    U["Navegador Web (Instructor / Aprendiz)"] -->|"HTTPS / Cookies HttpOnly"| FE["Capa de Presentación<br/>React 19 + Vite (src/)"]
    FE -->|"JSON & multipart/form-data (/api/*)"| BE["Capa de Lógica y Seguridad<br/>Node.js + Express 5 (server/)"]
    BE -->|"SQL parametrizado + Transacciones ACID"| DB[("Capa de Datos<br/>PostgreSQL 19 (pg) / PGlite")]
    BE -->|"Opcional: API REST TLS"| AI["Proveedor IA Externo<br/>(OpenAI / Google Gemini)"]
```

### Responsabilidad por capa
1. **Frontend (`src/`):**
   - `App.jsx`: Enrutamiento por hash, sesión, barra superior con búsqueda global (`Ctrl+K`) y sincronización, panel analítico con gráfico SVG de distribución de tareas, filtro por equipo y actividad reciente.
   - `modules.jsx`: Módulos independientes para **Proyectos**, **Tareas (Kanban + comentarios)**, **Equipos y Cuentas**, **Entregables y Evidencias (con vista previa)** y **Asistente IA**.
   - `api.js`: Cliente HTTP unificado con manejo de errores, credenciales de sesión (`same-origin`) y soporte JSON/FormData.
2. **Backend (`server/`):**
   - `index.js`: Configuración Express, cabeceras de seguridad (`CSP`, `X-Content-Type-Options`, `Referrer-Policy`), protección CSRF por `Origin`, limitación de intentos en `/api/login` y rutas de sesión/usuarios.
   - `auth.js`: Hashing `scrypt` con sal aleatoria, comparación en tiempo constante (`timingSafeEqual`) y sesiones persistentes en PostgreSQL.
   - `workspace.js`: Agregación de datos filtrados por rol/equipo (`requireProject`) y bitácora de actividad (`logActivity`).
   - `projects.js`, `evidences.js`, `ai.js`: Controladores REST transaccionales y validaciones en `validation.js`.
3. **Datos (`server/db.js`, `server/schema.sql`, `server/seed.js`):**
   - Soporte dual transparente: conecta a un servidor **PostgreSQL externo** mediante `DATABASE_URL` (`pg.Pool`) o inicia **PostgreSQL embebido (`@electric-sql/pglite`)** con persistencia en `.data/postgres` si no se define `DATABASE_URL`.

---

## 2. Modelo Entidad-Relación (PostgreSQL · 14 tablas)

![Modelo Entidad-Relación de Forma](../diagramas/02-modelo-er.png)

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "tiene"
    USERS ||--o{ TEAM_MEMBERS : "participa"
    TEAMS ||--o{ TEAM_MEMBERS : "incluye"
    TEAMS ||--o{ PROJECTS : "ejecuta"
    PROJECTS ||--o{ TASKS : "contiene"
    USERS ||--o{ TASKS : "asigna"
    TASKS ||--o{ TASK_COMMENTS : "recibe"
    USERS ||--o{ TASK_COMMENTS : "escribe"
    PROJECTS ||--o{ DELIVERABLES : "define"
    DELIVERABLES ||--o{ EVIDENCES : "recibe"
    USERS ||--o{ EVIDENCES : "autor"
    EVIDENCES ||--o{ EVIDENCE_REVIEWS : "registra"
    USERS ||--o{ EVIDENCE_REVIEWS : "revisa"
    PROJECTS ||--o{ ACTIVITY : "audita"
    USERS ||--o{ ACTIVITY : "ejecuta"
    PROJECTS ||--o{ AI_DRAFTS : "genera"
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
    TEAMS {
        text id PK
        text name
        text description
        text color
    }
    PROJECTS {
        text id PK
        text name
        text description
        text category
        text team_id FK
        date due_date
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
        text url
        text file_name
        text mime_type
        bytea file_data
        text status "submitted | approved | changes_requested"
        text author_id FK
        text review_note
    }
    EVIDENCE_REVIEWS {
        text id PK
        text evidence_id FK
        text status
        text review_note
        text reviewer_id FK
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
```

### Diccionario resumido de tablas
1. **`users`**: Cuentas de instructores y aprendices con `email` único y hash `scrypt`.
2. **`sessions`**: Tokens opacos almacenados como `sha256` con fecha de expiración (`expires_at`).
3. **`teams` y `team_members`**: Equipos de trabajo y relación N:M con la responsabilidad de cada integrante.
4. **`projects`**: Proyectos formativos vinculados a un equipo (`team_id`), con ficha ADSO, sprint y estado.
5. **`tasks` y `task_comments`**: Backlog del tablero Kanban con prioridad, responsable, bloqueo y comentarios colaborativos.
6. **`deliverables`**: Hitos o entregas esperadas por proyecto.
7. **`evidences` y `evidence_reviews`**: Entregas con archivo binario (`bytea`) o enlace HTTPS (mutuamente excluyentes por `CHECK`) y su historial completo de revisiones.
8. **`activity`**: Bitácora cronológica de eventos por proyecto.
9. **`ai_drafts`**: Borradores generados o editados en el Asistente IA junto con el `prompt` y `model` utilizados.
10. **`app_metadata`**: Control idempotente de inicialización de semillas (`demo-v1`, `adso-v2`).
11. **`app_settings`**: Configuración persistente del espacio (clave y modelo de Google AI Studio cuando los configura el instructor).

---

## 3. Diagrama de clases UML (Modelo de dominio y módulos)

![Diagrama de Clases UML](../diagramas/03-diagrama-uml.png)

```mermaid
classDiagram
    class Usuario {
        +String id
        +String name
        +String email
        +String role
        +String initials
        +autenticar()
    }
    class Equipo {
        +String id
        +String name
        +String description
        +String color
        +asignarIntegrante(usuario, responsabilidad)
    }
    class Proyecto {
        +String id
        +String name
        +String category
        +String ficha
        +String sprint
        +String status
        +Date dueDate
        +calcularProgreso()
    }
    class Tarea {
        +String id
        +String title
        +String status
        +String priority
        +String blockedReason
        +moverEstado(nuevoEstado)
        +agregarComentario(autor, cuerpo)
    }
    class Entregable {
        +String id
        +String title
        +Date dueDate
    }
    class Evidencia {
        +String id
        +String title
        +String url
        +String fileName
        +byte[] fileData
        +String status
        +revisar(instructor, estado, nota)
    }
    class AsistenteIA {
        +generarHistoria(proyecto, prompt)
        +generarResumen(proyecto, desde, hasta)
        +guardarBorrador(proyecto, texto, prompt)
    }

    Equipo "1" --> "1..*" Usuario : agrupa
    Equipo "1" --> "0..*" Proyecto : desarrolla
    Proyecto "1" *-- "0..*" Tarea : contiene
    Proyecto "1" *-- "0..*" Entregable : define
    Entregable "1" *-- "0..*" Evidencia : recibe
    Proyecto "1" ..> AsistenteIA : contexto
```

---

## 4. Conexión a PostgreSQL real y datos de prueba ADSO

El proyecto soporta **dos modos reales de PostgreSQL** sin cambiar una sola línea de código:

### Opción A: PostgreSQL local embebido (listo al instante)
Por defecto, cuando no hay `DATABASE_URL` en `.env`, **Forma** levanta un motor **PostgreSQL 19.0** (`@electric-sql/pglite`) con persistencia real en disco en `.data/postgres/`.
Para inicializar o reiniciar los datos reales de prueba ADSO:
```powershell
npm.cmd run db:reset
```

### Opción B: Conectar a un servidor PostgreSQL 19 externo (Windows / pgAdmin 4)
1. Asegúrate de que el servicio **`postgresql-x64-19`** esté iniciado en Windows (por ejemplo desde `services.msc` o PowerShell como Administrador: `Start-Service postgresql-x64-19`).
2. Crea la base de datos `forma` en pgAdmin 4 o `psql`:
   ```sql
   CREATE DATABASE forma;
   ```
3. Copia `.env.example` a `.env` y configura tu cadena de conexión real:
   ```env
   DATABASE_URL=postgresql://postgres:TU_CONTRASENA@localhost:5432/forma
   SEED_ADSO=true
   DEMO_MODE=true
   ```
   *(Si deseas un espacio sin las cuentas de demostración rápidas, establece `DEMO_MODE=false`, `SEED_ADSO=true` y define `ADMIN_EMAIL` / `ADMIN_PASSWORD`).*
4. Ejecuta el script de migración, semillas y verificación:
   ```powershell
   npm.cmd run db:setup
   ```
   Opcionalmente puedes inspeccionar el esquema SQL puro en [database/schema_and_seed.sql](../../database/schema_and_seed.sql).
5. Inicia la aplicación:
   ```powershell
   npm.cmd run dev
   ```
   Verás en la barra lateral inferior el indicador verde **`PostgreSQL`** confirmando la conexión activa en tiempo real.

