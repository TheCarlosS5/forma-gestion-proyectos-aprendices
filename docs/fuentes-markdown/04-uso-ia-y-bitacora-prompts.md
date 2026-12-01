# Uso Responsable de IA, Herramientas y Bitácora de Prompts

En cumplimiento de las reglas de formación ADSO del instructor para el desarrollo asistido por Inteligencia Artificial, este documento registra las herramientas empleadas, el rol del equipo y los prompts principales utilizados durante el ciclo de desarrollo de **Forma** (Proyecto #11).

---

## 1. Reglas de trabajo con IA aplicadas al proyecto

1. **Revisión y comprensión obligatoria:** Todo el código en `server/` y `src/` fue auditado, probado y ajustado manualmente antes de integrarlo.
2. **Control de versiones en GitHub:** El proyecto se estructura para mantenerse bajo repositorio Git con ramas e historial verificable.
3. **Documentación de prompts:** Se registran a continuación los prompts más representativos (y dentro de la aplicación se guardan en la columna `ai_drafts.prompt`).
4. **Cero entrega a ciegas:** Cada ruta SQL, middleware de autenticación (`scrypt` + `sha256`), componente React y caso de prueba Playwright está explicado en la documentación técnica.
5. **Participación demostrable:** El esquema de `team_members`, `tasks`, `task_comments` y `activity` permite auditar quién creó cada tarea, evidencia y borrador.
6. **Pruebas funcionales obligatorias:** La suite `tests/workspace.spec.js` verifica de extremo a extremo todas las funcionalidades críticas.
7. **Sustentación con modificación en vivo:** El proyecto cuenta con separación clara entre rutas (`server/`), vistas (`src/`) y semillas (`server/seed.js`) para realizar cambios en vivo durante la sustentación.

---

## 2. Herramientas de IA e ingeniería utilizadas

| Herramienta | Propósito dentro del ciclo Scrum (Sprints 1–4) |
|---|---|
| **ChatGPT / Gemini** | Análisis de requisitos, definición de historias de usuario, modelado Entidad-Relación, redacción de documentación técnica y generación asistida de borradores desde la API (`/api/ai`). |
| **GitHub Copilot** | Autocompletado de controladores Express, consultas SQL parametrizadas y componentes React accesibles. |
| **Figma** | Definición del sistema visual oscuro (`#100e17` / `#c5adff`), jerarquía tipográfica (`Manrope` + `Inter`) y prototipos de Dashboard, Kanban, Equipos, Evidencias y Asistente IA. |
| **Postman** | Validación manual de endpoints REST (`/api/login`, `/api/workspace`, `/api/projects`, `/api/evidences`, `/api/ai`) y códigos de estado HTTP. |
| **GitHub** | Control de versiones, revisión de cambios y entrega de enlaces HTTPS como evidencias de sprint. |

---

## 3. Bitácora de prompts principales utilizados

### Prompt 1 · Especificación y requisitos (Sprint 1)
> *"Actúa como arquitecto de software ADSO. Para una plataforma de seguimiento de proyectos de aprendices (React, Node.js, PostgreSQL) con módulos de equipos, proyectos, tablero Kanban, evidencias y asistente IA, redacta al menos 30 requisitos funcionales específicos, requisitos no funcionales e historias de usuario con casos de uso y criterios de aceptación verificables para un MVP de 4 semanas."*

**Resultado aplicado:** Base de la matriz `RF-01..RF-35`, `RNF-01..RNF-08` y `HU-01..HU-32 / CU-01..CU-32` en `docs/fuentes-markdown/01-especificacion-funcional-y-scrum.md`.

---

### Prompt 2 · Modelo de base de datos PostgreSQL (Sprint 1–2)
> *"Diseña un esquema SQL en PostgreSQL 19 para gestionar usuarios con roles instructor y aprendiz, sesiones por token hasheado, equipos N:M con responsabilidades, proyectos con ficha y sprint, tablero Kanban de tareas con bloqueos y comentarios, entregables, evidencias con almacenamiento binario bytea o URL HTTPS, historial de revisiones, bitácora de actividad y borradores de IA."*

**Resultado aplicado:** Implementación en [server/schema.sql](../../server/schema.sql) y [database/schema_and_seed.sql](../../database/schema_and_seed.sql), con restricciones `CHECK` e índices de rendimiento.

---

### Prompt 3 · Seguridad y aislamiento por equipo en Express (Sprint 2)
> *"Implementa en Express 5 un helper `requireProject(db, user, projectId)` que permita a los instructores acceder a todos los proyectos y restrinja a los aprendices únicamente a los proyectos donde pertenecen a `team_members`. Incluye protección CSRF por cabecera `Origin` y hashing de contraseñas con `crypto.scrypt`."*

**Resultado aplicado:** Middleware y consultas parametrizadas en [server/auth.js](../../server/auth.js) y [server/workspace.js](../../server/workspace.js).

---

### Prompt 4 · Dashboard dinámico y tablero Kanban en React (Sprint 3)
> *"Construye un Dashboard en React con gráfico SVG de anillo para la distribución de tareas por estado, filtro dinámico por equipo, panel de próximas entregas y bitácora de actividad filtrable por tipo. En el módulo de tareas, agrega filtros por prioridad, responsable, tareas bloqueadas y comentarios persistidos en PostgreSQL."*

**Resultado aplicado:** Implementado en [src/App.jsx](../../src/App.jsx) y [src/modules.jsx](../../src/modules.jsx).

---

### Prompt 5 · Pruebas funcionales y de seguridad con Playwright (Sprint 4)
> *"Escribe pruebas E2E y de API en Playwright que validen: 1) creación de proyecto y arrastre de tareas en Kanban con persistencia tras recargar, 2) vista móvil sin scroll horizontal, 3) creación de cuenta de aprendiz sin privilegios administrativos, 4) flujo de carga y revisión de evidencias, y 5) bloqueo de acceso a proyectos y archivos por usuarios externos al equipo."*

**Resultado aplicado:** Suite automatizada en [tests/workspace.spec.js](../../tests/workspace.spec.js).

---

## 4. Guía rápida para la sustentación por integrante (Modificación en vivo)

Para acreditar la participación real de cada aprendiz (Reglas 1, 4, 5 y 7), cada integrante debe sustentar su bloque con **evidencia en GitHub** (commits con su autoría), **explicación de cómo revisó el código asistido por IA** y una **modificación en vivo verificable**:

| Rol en sustentación | Módulo que defiende | Cómo revisó / validó la IA | Ejemplo de modificación en vivo en sustentación |
|---|---|---|---|
| **Integrante 1 · BD y Seguridad** | `server/schema.sql`, `server/db.js`, `server/auth.js` | Verificó claves foráneas, restricciones `CHECK`, hashing `scrypt` y migración idempotente. | Añadir una columna o restricción nueva y validarla con `npm run db:setup`. |
| **Integrante 2 · Backend REST e IA** | `server/index.js`, `projects.js`, `evidences.js`, `ai.js`, `docs.js` | Probó manualmente cada endpoint en Postman y validó aislamiento de equipo (`403`/`404`). | Agregar un nuevo filtro/campo en `/api/ai` o un campo en la respuesta de `/api/health`. |
| **Integrante 3 · Frontend y UX** | `src/App.jsx`, `src/modules.jsx`, `src/app.css`, `src/modules.css` | Revisó accesibilidad (`aria-*`), vista móvil `390 px` y estados de carga/error sin datos quemados. | Añadir una nueva métrica o filtro visual en el Dashboard/Kanban y verificar recarga en Vite. |
| **Integrante 4 · QA y Despliegue** | `tests/workspace.spec.js`, `tests/api.test.mjs`, `Dockerfile`, `docker-compose.yml` | Ejecutó `test:api` y Playwright en limpio verificando que los datos persisten en PostgreSQL. | Agregar un nuevo caso de aserción en `tests/api.test.mjs` y ejecutarlo en vivo. |

> **Nota de transparencia:** Las cuentas de prueba (`Valentina Ruiz`, `Mateo Gómez`, `Camila Herrera`, etc.) en `server/seed.js` corresponden a datos semilla del producto; la participación individual del equipo se acredita mediante los commits del repositorio remoto en GitHub y esta sustentación técnica.

