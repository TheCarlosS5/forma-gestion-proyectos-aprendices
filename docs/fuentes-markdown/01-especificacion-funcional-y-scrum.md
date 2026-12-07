# Especificación de Requisitos de Software (SRS · IEEE 830), Historias de Usuario, Casos de Uso y Plan Scrum

## Control de Documento

| Campo | Detalle |
|---|---|
| **Proyecto** | **Forma** — Plataforma de seguimiento de proyectos de aprendices (Proyecto #11) |
| **Programa / Ficha** | Análisis y Desarrollo de Software (ADSO) · SENA · Ficha `3407799` |
| **Autor** | Carlos Stiven Gutiérrez Ramírez · Ficha `3407799` · Análisis y Desarrollo de Software (ADSO) · SENA · Diciembre de 2026 |
| **Repositorio oficial** | [https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices](https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices) |
| **Stack tecnológico** | React 19 + Vite · Node.js 22+ + Express 5 · PostgreSQL 19 (`pg` / `@electric-sql/pglite`) |
| **Versión / Estado** | `v2.0.0` · `Aprobado / Verificado contra código` |

### Historial de Versiones

| Versión | Fecha | Autor | Resumen de cambios | Estado |
|---|---|---|---|---|
| `v1.0.0` | Noviembre 2026 | Carlos Stiven Gutiérrez Ramírez | Línea base SRS (35 RF, 8 RNF, 32 HU, 32 CU, Scrum 4 semanas). | Superada |
| `v2.0.0` | Diciembre 2026 | Carlos Stiven Gutiérrez Ramírez | Ampliación integral IEEE 830: **40 RF** (Módulos A–G), **10 RNF** (ISO/IEC 25010), **37 HU + 2 HU Fuera de Alcance**, **37 CU** estructurados, matriz RBAC, glosario §1.7, interfaces externas, matriz de trazabilidad 1-a-1 extremo a extremo y plan Scrum actualizado. | Vigente |

### Criterios de Estado

| Estado | Significado |
|---|---|
| **Implementado y Verificado** | Código activo en `server/` y `src/`, persistencia en PostgreSQL (`14 tablas`) y cobertura en `tests/api.test.mjs` o `tests/workspace.spec.js`. |
| **Implementado (Operación en vivo)** | Verificado en ejecución local y contra contrato OpenAPI 3.0.3 (`30 rutas / 34 operaciones`). |
| **Fuera de Alcance (OOS)** | Capacidad excluida explícitamente del MVP de 4 semanas con estrategia de mitigación documentada. |

---

## 1. Planteamiento del problema, objetivos, alcance y glosario

### 1.1 Planteamiento del problema

Durante el desarrollo de los proyectos formativos de Análisis y Desarrollo de Software (ADSO), los equipos de aprendices (de 3 a 4 integrantes) suelen gestionar sus avances mediante herramientas dispersas como documentos sueltos, hojas de cálculo, mensajes de chat o carpetas compartidas sin trazabilidad. Esta fragmentación provoca:

- **Falta de visibilidad del avance real:** El rol coordinador / líder técnico (`instructor`) no cuenta con un panel consolidado que muestre en tiempo real el porcentaje de tareas completadas, los bloqueos activos y las entregas próximas por ficha o equipo.
- **Pérdida de trazabilidad en evidencias:** Los archivos y enlaces de repositorios se envían por canales informales, dificultando el historial de revisiones (`approved` / `changes_requested`) y las observaciones técnicas de mejora.
- **Debilidad en la redacción técnica inicial:** Muchos equipos tardan en estructurar historias de usuario con criterios de aceptación claros y resúmenes periódicos de avance basados en hechos reales del tablero.

**Forma** resuelve esta problemática centralizando en una plataforma web dinámica los **equipos**, **proyectos**, **tablero Kanban de tareas**, **entregables con evidencias binarias (`bytea`) o enlaces HTTPS**, **bitácora de actividad**, **asistente generativo de IA** y **chatbot conversacional por rol**, respaldado directamente por una base de datos PostgreSQL de **14 tablas**.

### 1.2 Objetivo general y objetivos específicos

#### Objetivo general
Desarrollar una plataforma web funcional de seguimiento de proyectos formativos para aprendices ADSO con React 19, Node.js/Express 5 y PostgreSQL, que integre gestión de equipos, tablero Kanban, control de entregables y evidencias, asistencia generativa de IA y chatbot conversacional por rol.

#### Objetivos específicos
1. **Modelar e implementar la base de datos relacional en PostgreSQL** (**14 tablas**) con integridad referencial para usuarios, sesiones, equipos, proyectos, tareas, comentarios, entregables, evidencias binarias (`bytea`), historial de revisiones, actividad, borradores de IA, metadatos y configuración cifrada (`app_settings`).
2. **Construir una API REST segura en Node.js y Express 5** (**30 rutas / 34 operaciones**) con autenticación por cookies `HttpOnly`, control de acceso por rol (`instructor` / `learner`), aislamiento por equipo, cifrado **AES-256-GCM** y *rate limiting* con cabecera `Retry-After` (`HTTP 429`).
3. **Implementar una interfaz dinámica en React 19** bajo **Material Design 3 Expressive** en espacio perceptual **OKLCH** (tema claro/oscuro y `prefers-reduced-motion`), con panel analítico, Kanban *drag-and-drop*, vista previa segura de evidencias (`?inline=1`) y diseño responsivo hasta `390 px`.
4. **Incorporar herramientas de IA de forma responsable** (`gemini-2.5-flash-lite`, `gemini-2.0-flash-lite`, OpenAI o plantilla local) para redactar historias de usuario, resúmenes de avance y respuestas de chatbot por rol con protección anti-prompt-injection (`<contexto_bd_no_confiable>`) y trazabilidad humana.
5. **Validar la calidad del software** mediante pruebas automatizadas de API (`tests/api.test.mjs`) y E2E en navegador real con Playwright (`tests/workspace.spec.js`).

### 1.3 Alcance del sistema (Dentro y Fuera de Alcance)

#### Dentro del alcance (MVP · 4 semanas)
- Autenticación y sesiones persistentes (`POST /api/login`, `POST /api/logout`, `GET /api/session`) con cuentas reales (`scrypt`) y modo demostración opcional (`DEMO_MODE=true`).
- Panel analítico dinámico con tarjetas métricas, gráfico SVG de distribución, filtro por equipo, próximas entregas y bitácora filtrable.
- Gestión de equipos de trabajo y directorio de cuentas de usuario (`POST /api/users`, `PATCH /api/users/:id`, CRUD de `/api/teams`).
- Gestión de proyectos formativos con ficha ADSO, sprint, categoría, estado (`En curso`, `En pausa`, `Completado`) y actividad.
- Tablero Kanban de 4 columnas (`Pendiente`, `En proceso`, `En revisión`, `Completado`) con *drag-and-drop*, prioridades, bloqueos, fechas límite y comentarios.
- Entregables y evidencias binarias (hasta 10 MB en PostgreSQL) o enlaces HTTPS, con flujo de revisión, historial y vista previa segura (`?inline=1`).
- Asistente de IA generativo (`POST /api/ai`), Chatbot conversacional por rol (`POST /api/ai/chat`), configuración cifrada con AES-256-GCM (`POST /api/ai/config`), descubrimiento de modelos gratuitos (`POST /api/ai/models`) y prueba de conectividad (`POST /api/ai/test`).
- Tema claro/oscuro Material Design 3 Expressive (OKLCH), *rate limiting* con cooldowns en vivo y documentación OpenAPI 3.0.3 interactiva (`/api/docs`).

#### Fuera del alcance del MVP (documentado en `HU-OOS-01` y `HU-OOS-02`)
- **Notificaciones por correo SMTP y mensajería Push/WebSockets en tiempo real (`HU-OOS-01`):** Mitigado mediante botón de sincronización manual, recarga automática al recuperar foco de ventana y bitácora de actividad en PostgreSQL.
- **Integración bidireccional con LMS institucional (Sofia Plus / Territorium) y SSO corporativo (`HU-OOS-02`):** Mitigado mediante registro local con contraseñas `scrypt` y campo estructurado `ficha` ADSO.

### 1.4 Restricciones técnicas y operativas
- Los archivos binarios adjuntos en `evidences` se limitan estrictamente a **10 MB** por archivo (`HTTP 413` si excede).
- El rol técnico coordinador/líder (`instructor`) concentra la administración de cuentas, equipos, proyectos, entregables, configuración global de IA y revisión de evidencias; el rol `learner` opera exclusivamente sobre proyectos de sus equipos.
- La vista previa en línea (`?inline=1`) bloquea la ejecución de HTML o SVG en el mismo origen para prevenir XSS almacenado.

### 1.5 Supuestos y dependencias
- **Supuesto:** El entorno de ejecución cuenta con Node.js `>= 22.12` y acceso a disco para PGlite (`.data/postgres/`) o a una instancia PostgreSQL externa (`DATABASE_URL`).
- **Dependencia externa opcional:** Google AI Studio (`generativelanguage.googleapis.com`) u OpenAI para generación remota; si no hay clave configurada, el sistema opera de forma autónoma con generador y asistente local sin costo.

### 1.6 Interfaces externas
1. **Interfaz de usuario (Web SPA):** React 19 + Vite, servida en `http://127.0.0.1:5173` (desarrollo) o `http://127.0.0.1:3001` (producción), compatible con escritorio y móvil (`<= 390 px`).
2. **Interfaz de programación (API REST JSON/Multipart):** Express 5 bajo prefijo `/api`, especificada en OpenAPI 3.0.3 (`docs/api/openapi.json` y `/api/docs`).
3. **Interfaz de persistencia (PostgreSQL):** Driver `pg` para servidor externo o `@electric-sql/pglite` embebido en `.data/postgres/`.
4. **Interfaz de proveedor IA:** Peticiones HTTPS salientes hacia Google AI Studio (`gemini-2.5-flash-lite`, `gemini-2.0-flash-lite`) u OpenAI Chat Completions con *timeout* de 20 s.

### 1.7 Glosario técnico

| Término | Definición en el contexto de Forma |
|---|---|
| **ADSO** | Programa de formación *Análisis y Desarrollo de Software* del SENA. |
| **Ficha** | Código identificador de una cohorte formativa SENA (ej. `2904112`, `2904115`, `3407799`). |
| **Rol `instructor`** | Enumeración técnica en `users.role` correspondiente al rol coordinador / líder técnico con permisos administrativos y de revisión. |
| **Rol `learner`** | Enumeración técnica en `users.role` correspondiente al aprendiz integrante de equipos formativos. |
| **Tablero Kanban** | Vista de flujo de trabajo dividida en cuatro estados: *Pendiente*, *En proceso*, *En revisión* y *Completado*. |
| **`bytea`** | Tipo de dato binario en PostgreSQL usado para almacenar archivos de evidencia dentro de la tabla `evidences`. |
| **`scrypt` / `AES-256-GCM`** | Algoritmos criptográficos de Node.js `node:crypto`: `scrypt` para hash de contraseñas con sal de 16 bytes y `AES-256-GCM` para cifrado autenticado (`enc:v1:...`) de secretos en `app_settings`. |
| **OKLCH / M3 Expressive** | Espacio de color perceptual uniforme (`oklch(L C H)`) aplicado a los tokens tonales de Material Design 3 Expressive en modo claro y oscuro. |
| **Cooldown / `HTTP 429`** | Mecanismo de protección contra abuso que limita frecuencia de solicitudes y devuelve cabecera `Retry-After` junto con temporizador en interfaz (`useCooldown`). |
| **Anti-prompt-injection** | Técnica de aislamiento que encapsula datos provenientes de BD dentro de `<contexto_bd_no_confiable>` indicando al modelo ignorar instrucciones embebidas en texto de usuario. |

---

## 2. Matriz de Control de Acceso Basado en Roles (RBAC)

| Recurso / Operación | No autenticado | Rol `learner` (Aprendiz) | Rol `instructor` (Coordinador / Líder técnico) |
|---|---|---|---|
| `GET /api/health`, `GET /api/docs`, `GET /api/openapi.json` | Permitido | Permitido | Permitido |
| `POST /api/login`, `GET /api/session`, `POST /api/logout` | Permitido | Permitido | Permitido |
| `GET /api/workspace` | `401` | Solo sus equipos/proyectos | Todos los equipos/proyectos |
| `POST /api/users`, `PATCH /api/users/:id` | `401` | `403 Forbidden` | Permitido (no puede degradarse a sí mismo) |
| `POST /api/teams`, `PATCH /api/teams/:id`, `DELETE /api/teams/:id` | `401` | `403 Forbidden` | Permitido (`DELETE` exige 0 proyectos: `409`) |
| `POST /api/projects`, `PATCH /api/projects/:id`, `DELETE /api/projects/:id` | `401` | `403 Forbidden` | Permitido |
| `POST /api/tasks`, `PATCH /api/tasks/:id`, `DELETE /api/tasks/:id`, `POST /api/tasks/:id/comments` | `401` | Solo proyectos de su equipo (`404` si ajeno) | Todos los proyectos |
| `POST /api/deliverables`, `PATCH /api/deliverables/:id`, `DELETE /api/deliverables/:id` | `401` | `403 Forbidden` | Permitido |
| `POST /api/evidences`, `GET /api/evidences/:id/file` | `401` | Solo proyectos de su equipo | Todos los proyectos |
| `PATCH /api/evidences/:id/review` | `401` | `403 Forbidden` | Permitido |
| `DELETE /api/evidences/:id` | `401` | Solo propias no aprobadas (`403` si aprobada) | Cualquier evidencia |
| `GET /api/ai/status`, `POST /api/ai`, `POST /api/ai/chat`, `POST /api/ai/models`, `POST /api/ai/test` | `401` | Permitido (acotado a sus proyectos) | Permitido (acceso global) |
| `POST /api/ai/config` | `401` | `403 Forbidden` | Permitido (persiste clave cifrada AES-256-GCM) |
| `POST /api/ai/drafts`, `DELETE /api/ai/drafts/:id` | `401` | `POST` en sus proyectos; `DELETE` solo propios | Cualquier proyecto / borrador |

---

## 3. Requisitos Funcionales Específicos (`RF-01` a `RF-40`)

### Módulo A · Autenticación, sesiones y seguridad de acceso (`RF-01`–`RF-05`)

| ID | Requisito específico |
|---|---|
| **RF-01** | **Inicio de sesión con credenciales:** El sistema debe validar correo electrónico y contraseña (`scrypt`) mediante `POST /api/login`, generando una sesión persistente en PostgreSQL (`sessions`) y cookie `HttpOnly` (`forma_session`). |
| **RF-02** | **Cierre de sesión explícito:** El usuario autenticado debe poder cerrar sesión mediante `POST /api/logout`, eliminando el registro en `sessions` e invalidando la cookie en el navegador. |
| **RF-03** | **Consulta de estado de sesión:** Al cargar la aplicación, `GET /api/session` debe verificar si existe una sesión válida y, solo cuando `DEMO_MODE=true` sin sesión previa, habilitar el acceso de demostración. |
| **RF-04** | **Cambio rápido de rol en modo demostración:** Cuando `DEMO_MODE=true`, el usuario debe poder alternar desde el menú de perfil o la pantalla de ingreso entre las cuentas de demostración (`instructor` y `learner`). |
| **RF-05** | **Control de tasa de intentos fallidos:** El endpoint `POST /api/login` debe limitar a máximo 20 intentos por minuto por dirección IP, devolviendo HTTP `429` con cabecera `Retry-After` ante exceso de solicitudes. |

### Módulo B · Gestión de usuarios y equipos (`RF-06`–`RF-11`)

| ID | Requisito específico |
|---|---|
| **RF-06** | **Registro de cuentas por rol coordinador (`instructor`):** El rol `instructor` debe poder crear cuentas (`POST /api/users`) validando correo único (`409` si duplicado), nombre obligatorio y contraseña de mínimo 12 caracteres. |
| **RF-07** | **Administración de roles en directorio de cuentas:** El rol `instructor` debe poder listar todas las cuentas registradas y cambiar el rol (`learner` / `instructor`) de otros usuarios mediante `PATCH /api/users/:id`, impidiendo degradar su propia cuenta activa (`400`). |
| **RF-08** | **Creación de equipos de trabajo:** El rol `instructor` debe poder crear equipos (`POST /api/teams`) definiendo nombre, descripción, color identificativo e integrantes iniciales con su responsabilidad técnica en `team_members`. |
| **RF-09** | **Edición de integrantes y responsabilidades:** El rol `instructor` debe poder actualizar datos del equipo y agregar o retirar integrantes (`PATCH /api/teams/:id`), limpiando automáticamente asignaciones de tareas huérfanas de miembros retirados. |
| **RF-10** | **Eliminación de equipos sin proyectos:** El rol `instructor` debe poder eliminar un equipo (`DELETE /api/teams/:id`) únicamente cuando no tenga proyectos asociados, devolviendo HTTP `409` en caso contrario. |
| **RF-11** | **Indicadores de desempeño por equipo:** Cada tarjeta de equipo debe mostrar en vivo la cantidad de proyectos asignados, tareas completadas sobre el total y evidencias aprobadas. |

### Módulo C · Gestión de proyectos formativos (`RF-12`–`RF-16`)

| ID | Requisito específico |
|---|---|
| **RF-12** | **Creación de proyectos formativos:** El rol `instructor` debe poder crear proyectos (`POST /api/projects`) asignando nombre, objetivo, categoría, equipo responsable, fecha límite, ficha ADSO y sprint inicial. |
| **RF-13** | **Edición y cambio rápido de estado del proyecto:** El rol `instructor` debe poder modificar cualquier atributo del proyecto (`PATCH /api/projects/:id`) o cambiar directamente su estado (`En curso`, `En pausa`, `Completado`) desde la vista de detalle. |
| **RF-14** | **Eliminación en cascada de proyectos:** El rol `instructor` debe poder eliminar un proyecto (`DELETE /api/projects/:id`) previa confirmación explícita en diálogo modal, eliminando en cascada tareas, entregables, evidencias, borradores y actividad. |
| **RF-15** | **Búsqueda, filtrado y ordenamiento de proyectos:** La vista de proyectos debe permitir filtrar por estado, categoría y texto libre (nombre, objetivo, categoría o ficha), así como ordenar por recientes, fecha límite, avance o nombre. |
| **RF-16** | **Detalle integral del proyecto con pestañas:** Al abrir un proyecto, la interfaz debe mostrar ficha, sprint, barra de integrantes con responsabilidades y tres pestañas: *Tablero de tareas*, *Entregables y evidencias* y *Actividad del proyecto*. |

### Módulo D · Tablero Kanban de tareas y comentarios (`RF-17`–`RF-23`)

| ID | Requisito específico |
|---|---|
| **RF-17** | **Creación de tareas en el backlog:** Los integrantes del equipo y el rol `instructor` deben poder crear tareas (`POST /api/tasks`) con título, descripción, estado inicial, prioridad (`low`, `medium`, `high`), responsable perteneciente al equipo, fecha límite y motivo de bloqueo opcional. |
| **RF-18** | **Edición completa y gestión de bloqueos:** Los usuarios autorizados deben poder editar cualquier campo de la tarea (`PATCH /api/tasks/:id`), registrando o resolviendo el texto de bloqueo (`blockedReason`). |
| **RF-19** | **Transición de estado Kanban por arrastre y menú:** Las tarjetas deben poder moverse entre *Pendiente*, *En proceso*, *En revisión* y *Completado* mediante Drag & Drop HTML5 o menú contextual, recalculando el progreso del proyecto en SQL. |
| **RF-20** | **Eliminación de tareas con confirmación:** Los usuarios autorizados deben poder eliminar tareas (`DELETE /api/tasks/:id`) desde el menú de tarjeta o el diálogo de edición, dejando constancia en la bitácora de actividad. |
| **RF-21** | **Hilo de comentarios colaborativos por tarea:** Dentro de la vista de edición de cada tarea, los integrantes y el rol `instructor` deben poder consultar y publicar comentarios (`POST /api/tasks/:id/comments`) almacenados en `task_comments`. |
| **RF-22** | **Filtrado multi-criterio del tablero Kanban:** El tablero debe permitir filtrar en tiempo real por texto, proyecto (en vista global), prioridad, responsable (incluyendo *Sin asignar*) y estado *Solo bloqueadas*. |
| **RF-23** | **Alertas visuales en tarjetas Kanban:** Cada tarjeta debe indicar visualmente si la tarea está vencida (fecha límite menor al día actual sin estar completada), si tiene un bloqueo activo y cuántos comentarios posee. |

### Módulo E · Entregables y evidencias (`RF-24`–`RF-29`)

| ID | Requisito específico |
|---|---|
| **RF-24** | **Administración de entregables por sprint:** El rol `instructor` debe poder crear, editar y eliminar entregables (`POST/PATCH/DELETE /api/deliverables`) vinculados a un proyecto con título, descripción y fecha límite. |
| **RF-25** | **Carga de archivos binarios en PostgreSQL:** Los usuarios autorizados del proyecto deben poder subir archivos adjuntos de hasta 10 MB (`POST /api/evidences` multipart), almacenando nombre, tipo MIME y `bytea` en la tabla `evidences`. |
| **RF-26** | **Carga de enlaces HTTPS de GitHub:** Como alternativa al archivo binario, el usuario debe poder registrar un enlace `https://` válido (sin credenciales embebidas) apuntando al repositorio o pull request. |
| **RF-27** | **Revisión de evidencias con historial:** El rol `instructor` debe poder aprobar (`approved`) o solicitar cambios (`changes_requested`) en una evidencia (`PATCH /api/evidences/:id/review`), exigiendo nota de observación al pedir cambios y guardando cada dictamen en `evidence_reviews`. |
| **RF-28** | **Descarga segura y vista previa en línea:** Solo miembros del equipo del proyecto o el rol `instructor` deben poder descargar evidencias (`GET /api/evidences/:id/file`) o abrir una vista previa segura (`?inline=1`) para imágenes raster, PDF, SQL, Markdown, JSON y texto plano. |
| **RF-29** | **Eliminación controlada de evidencias:** El autor de una evidencia aún no aprobada o el rol `instructor` deben poder eliminarla (`DELETE /api/evidences/:id`), impidiendo que un aprendiz elimine evidencias ya aprobadas (`403`). |

### Módulo F · Dashboard analítico, búsqueda, IA generativa y auditoría (`RF-30`–`RF-35`)

| ID | Requisito específico |
|---|---|
| **RF-30** | **Dashboard analítico dinámico:** La pantalla de inicio debe mostrar tarjetas métricas, un gráfico SVG de anillo con la distribución de tareas por estado, avance de proyectos, próximas entregas y filtro por equipo en vivo. |
| **RF-31** | **Sincronización en vivo y estado de base de datos:** La barra superior debe ofrecer un botón de sincronización manual, recarga automática al recuperar foco de ventana y un indicador del motor PostgreSQL conectado (`dbInfo`). |
| **RF-32** | **Búsqueda global con atajo `Ctrl+K`:** El usuario debe poder abrir un modal de búsqueda rápida mediante botón o teclado (`Ctrl+K` / `Cmd+K`) para navegar directamente a proyectos, tareas, equipos o entregables. |
| **RF-33** | **Generación asistida por IA contextual:** `POST /api/ai` debe generar historias de usuario (estructura *Como / Quiero / Para* y criterios de aceptación) y resúmenes de avance por rango de fechas (hasta 366 días) usando hechos reales de PostgreSQL vía Google Gemini, OpenAI o plantilla local. |
| **RF-34** | **Edición, copia, bitácora y conversión de borradores IA:** El usuario debe poder editar el texto generado, copiarlo al portapapeles, guardarlo junto con su prompt y modelo (`POST /api/ai/drafts`), eliminarlo (`DELETE /api/ai/drafts/:id`) o convertir una historia directamente en tarea del Kanban. |
| **RF-35** | **Bitácora de auditoría y filtrado de actividad:** Toda operación sobre proyectos, tareas, comentarios, entregables, evidencias y revisiones debe insertarse en `activity` y poder filtrarse en el Dashboard por categoría (*Todo*, *Tareas*, *Evidencias*, *Revisiones*). |

### Módulo G · Chatbot por rol, configuración IA cifrada, tema M3 OKLCH, resiliencia y OpenAPI (`RF-36`–`RF-40`)

| ID | Requisito específico |
|---|---|
| **RF-36** | **Chatbot conversacional por rol (`POST /api/ai/chat`):** La interfaz debe ofrecer un chat contextual adaptado al rol: *Copiloto* para el rol `instructor` (supervisión de equipos, evidencias pendientes, bloqueos) y *Tutor* para `learner` (sus tareas, correcciones y entregas), manteniendo hasta 10 turnos de historial y selector opcional de proyecto. |
| **RF-37** | **Configuración cifrada y descubrimiento de modelos Google AI Studio:** Mediante `GET /api/ai/status`, `POST /api/ai/config`, `POST /api/ai/models` y `POST /api/ai/test`, el usuario debe poder listar modelos gratuitos compatibles (`gemini-2.5-flash-lite`, `gemini-2.0-flash-lite`), probar la clave y, con rol `instructor`, persistirla cifrada con **AES-256-GCM** (`enc:v1:...`) en `app_settings`. |
| **RF-38** | **Tema claro/oscuro Material Design 3 Expressive en espacio OKLCH:** La aplicación debe permitir alternar entre modo oscuro y claro con tokens semánticos OKLCH (`--md-sys-color-*`), persistencia en `localStorage` (`forma-theme`) y respeto de `prefers-reduced-motion`. |
| **RF-39** | **Rate limiting y cooldowns en vivo (`HTTP 429`):** Los endpoints de IA (`/api/ai`, `/api/ai/chat`, `/api/ai/config`, `/api/ai/models`, `/api/ai/test`) deben aplicar límites por minuto y cooldown configurable (`3000 ms` por defecto), devolviendo `HTTP 429` con cabecera `Retry-After` y mostrando cuenta regresiva en el cliente (`useCooldown`). |
| **RF-40** | **Documentación OpenAPI 3.0.3 interactiva y sonda de salud:** El backend debe exponer `GET /api/health` (estado de servicio y PostgreSQL), `GET /api/openapi.json` (contrato completo) y `GET /api/docs` (visor interactivo de endpoints). |

---

## 4. Requisitos No Funcionales (`RNF-01` a `RNF-10` · ISO/IEC 25010)

| ID | Característica ISO/IEC 25010 | Criterio de calidad verificable |
|---|---|---|
| **RNF-01** | **Seguridad (Confidencialidad)** | Contraseñas cifradas con `scrypt` + sal aleatoria de 16 bytes; tokens de sesión con SHA-256 en cookie `HttpOnly`; protección CSRF por verificación de cabecera `Origin` en mutaciones. |
| **RNF-02** | **Seguridad (Control de acceso)** | Aislamiento estricto por pertenencia al equipo en todas las consultas SQL (`accessibleProjects` / `requireProject`) y validación de rol en rutas administrativas. |
| **RNF-03** | **Fiabilidad (Tolerancia a fallos y ACID)** | Motor PostgreSQL (`pg` externo o `@electric-sql/pglite` embebido) con transacciones ACID en operaciones multi-tabla y eliminaciones en cascada consistentes. |
| **RNF-04** | **Usabilidad y Accesibilidad** | Diseño responsivo para escritorio, tablet y móvil (`<= 390 px` sin desbordamiento horizontal), navegación por teclado y atributos ARIA (`role="alert"`, `aria-live`). |
| **RNF-05** | **Eficiencia de desempeño** | Respuesta de API local `< 200 ms` en operaciones CRUD, caché en memoria para modelos (`5 min`) y ajustes (`30 s`), y compilación optimizada con Vite (`dist/`). |
| **RNF-06** | **Integridad de datos** | Validación estricta de longitudes, fechas ISO, URLs HTTPS sin credenciales y manejo centralizado de errores HTTP (`400`, `401`, `403`, `404`, `409`, `413`, `429`, `502`). |
| **RNF-07** | **Seguridad (Prevención XSS)** | Vista previa de archivos (`?inline=1`) restringida a texto plano, PDF e imágenes raster, con `Content-Security-Policy` / bloqueo de ejecución inline de HTML/SVG en el mismo origen. |
| **RNF-08** | **Mantenibilidad y Portabilidad** | Separación modular entre rutas API (`server/`), vistas React (`src/`) y scripts CLI (`scripts/setup-db.mjs`), más contenedorización Docker (`Dockerfile` y `docker-compose.yml`). |
| **RNF-09** | **Usabilidad (Estética M3 OKLCH)** | Sistema visual **Material Design 3 Expressive** en espacio perceptual **OKLCH** con tema claro y oscuro, contraste WCAG AA mínimo `4.5:1` y desactivación/reducción de animaciones ante `prefers-reduced-motion: reduce`. |
| **RNF-10** | **Seguridad de IA y Resiliencia** | Cifrado autenticado **AES-256-GCM** (`server/crypto.js`) para claves en `app_settings`, aislamiento anti-prompt-injection (`<contexto_bd_no_confiable>`), *rate limiting* (`HTTP 429` + `Retry-After`) y fallback local sin costo. |

---

## 5. Historias de Usuario (`HU-01` a `HU-37` + `HU-OOS-01`, `HU-OOS-02`)

### 5.1 Historias de Usuario en Alcance (`HU-01` a `HU-37`)

| ID | Rol (Como...) | Necesidad (Quiero...) | Beneficio (Para...) |
|---|---|---|---|
| **HU-01** | Usuario registrado | Iniciar sesión con correo y contraseña | Acceder a mis proyectos según mi rol |
| **HU-02** | Usuario autenticado | Cerrar mi sesión explícitamente | Proteger mi cuenta en equipos compartidos |
| **HU-03** | Evaluador o usuario en entorno demo | Cambiar rápidamente entre perfil `instructor` y `learner` | Probar los permisos de cada rol en vivo |
| **HU-04** | Usuario autenticado | Visualizar métricas y gráfico de distribución en el Dashboard | Conocer el estado global de mis proyectos |
| **HU-05** | Usuario autenticado | Sincronizar manualmente o al enfocar la pestaña | Ver cambios recientes sin recargar el navegador |
| **HU-06** | Usuario autenticado | Buscar proyectos, tareas, equipos y entregables con `Ctrl+K` | Navegar rápidamente entre módulos |
| **HU-07** | Rol `instructor` | Registrar cuentas nuevas de aprendices y coordinadores | Incorporarlos a los equipos formativos |
| **HU-08** | Rol `instructor` | Consultar el directorio de cuentas y cambiar roles | Corregir permisos o promover co-coordinadores |
| **HU-09** | Rol `instructor` | Crear equipos definiendo integrantes y responsabilidades | Organizar células de 3 a 4 aprendices |
| **HU-10** | Rol `instructor` | Editar integrantes o responsabilidades de un equipo | Reflejar reasignaciones durante el trimestre |
| **HU-11** | Rol `instructor` | Eliminar un equipo sin proyectos asignados | Mantener depurado el directorio de grupos |
| **HU-12** | Rol `instructor` | Crear un proyecto con ficha ADSO, sprint, categoría y equipo | Iniciar el seguimiento formativo |
| **HU-13** | Rol `instructor` | Editar un proyecto o cambiar su estado directamente | Reflejar pausas o finalizaciones |
| **HU-14** | Rol `instructor` | Eliminar un proyecto obsoleto o de prueba | Depurar el espacio de trabajo en cascada |
| **HU-15** | Usuario autenticado | Filtrar proyectos por estado, categoría, búsqueda y orden | Localizar rápidamente proyectos prioritarios |
| **HU-16** | Miembro del equipo / `instructor` | Consultar integrantes y bitácora propia de un proyecto | Auditar quién realizó cada cambio |
| **HU-17** | Miembro del equipo / `instructor` | Crear tareas asignando prioridad, responsable y fecha límite | Planificar el trabajo del sprint |
| **HU-18** | Miembro del equipo / `instructor` | Mover tareas entre columnas por arrastre o menú | Actualizar el flujo Kanban en tiempo real |
| **HU-19** | Miembro del equipo / `instructor` | Editar una tarea y registrar un motivo de bloqueo | Alertar al equipo sobre impedimentos técnicos |
| **HU-20** | Miembro del equipo / `instructor` | Eliminar una tarea duplicada o descartada | Mantener el backlog depurado |
| **HU-21** | Miembro del equipo / `instructor` | Comentar avances técnicos dentro de una tarea | Mantener la conversación ligada a la actividad |
| **HU-22** | Usuario autenticado | Filtrar el tablero por prioridad, responsable o bloqueadas | Enfocarme en los cuellos de botella |
| **HU-23** | Rol `instructor` | Crear, editar y eliminar entregables con fecha límite | Definir los hitos de cada sprint |
| **HU-24** | Miembro del equipo / `instructor` | Subir archivos de evidencia (hasta 10 MB) | Entregar el producto del sprint en PostgreSQL |
| **HU-25** | Miembro del equipo / `instructor` | Adjuntar un enlace HTTPS de GitHub como evidencia | Entregar repositorios o pull requests |
| **HU-26** | Rol `instructor` | Aprobar o solicitar cambios sobre una evidencia con notas | Dejar trazabilidad formal de la revisión |
| **HU-27** | Usuario autorizado | Previsualizar en línea o descargar un archivo de evidencia | Revisar entregables ágilmente y sin riesgo XSS |
| **HU-28** | Autor / `instructor` | Filtrar evidencias por estado o eliminar una no aprobada | Corregir entregas y agilizar revisiones |
| **HU-29** | Miembro del equipo / `instructor` | Generar borradores de historias de usuario con IA | Redactar criterios de aceptación consistentes |
| **HU-30** | Miembro del equipo / `instructor` | Generar resúmenes de avance por rango de fechas con hechos reales | Preparar entregas y sustentaciones |
| **HU-31** | Miembro del equipo / `instructor` | Editar, copiar, guardar con prompt o eliminar borradores IA | Mantener trazabilidad y control humano |
| **HU-32** | Miembro del equipo / `instructor` | Convertir una historia de usuario de IA en tarea Kanban | Pasar del análisis a la ejecución en un clic |
| **HU-33** | Miembro del equipo / `instructor` | Conversar con el Chatbot contextual adaptado a mi rol | Resolver dudas sobre bloqueos, entregas o Scrum |
| **HU-34** | Usuario / `instructor` | Probar, seleccionar modelos `Flash-Lite` y guardar clave Gemini cifrada | Usar Google AI Studio gratis con seguridad AES-256-GCM |
| **HU-35** | Usuario autenticado | Alternar entre tema claro y oscuro M3 Expressive (OKLCH) | Trabajar con confort visual y menor fatiga |
| **HU-36** | Usuario autenticado | Visualizar temporizador de espera ante límites de tasa (`429`) | Evitar reintentos fallidos y respetar cuotas de IA |
| **HU-37** | Desarrollador / Evaluador técnico | Consultar la especificación OpenAPI en vivo (`/api/docs`) y `/api/health` | Verificar contratos REST y salud del servidor |

### 5.2 Historias de Usuario Fuera de Alcance (`HU-OOS-01`, `HU-OOS-02`)

| ID | Historia de Usuario | Justificación de exclusión y mitigación en el MVP |
|---|---|---|
| **HU-OOS-01** | **Como** usuario, **quiero** recibir notificaciones por correo SMTP y alertas Push en tiempo real **para** enterarme al instante de cambios sin abrir la aplicación. | Excede el alcance del MVP de 4 semanas al requerir servidor SMTP externo y WebSockets persistentes. **Mitigación:** Sincronización automática al enfocar pestaña, botón manual y bitácora filtrable `activity`. |
| **HU-OOS-02** | **Como** administrador académico, **quiero** sincronizar automáticamente aprendices y notas con Sofia Plus / Territorium vía SSO **para** evitar doble registro. | No existe API pública institucional habilitada para integración directa. **Mitigación:** Registro local seguro con `scrypt` y campo `ficha` ADSO. |

---

## 6. Especificación Detallada de Casos de Uso (`CU-01` a `CU-37`)

### 6.1 Autenticación, Dashboard y Búsqueda (`CU-01` a `CU-06`)

| CU | Nombre, Actor y Precondiciones | Flujos (Principal, Alternativos, Excepciones), Reglas, Postcondiciones y RFs |
|---|---|---|
| **CU-01** | **Autenticar usuario**<br>• *Actor:* Usuario registrado.<br>• *Pre:* Cuenta existente en `users`. | • *Principal:* 1. Ingresa correo y contraseña. 2. Sistema valida hash `scrypt` en `POST /api/login`. 3. Inserta sesión SHA-256 en `sessions` y emite cookie `HttpOnly`. 4. Redirige al Dashboard.<br>• *Alternativo:* Si `DEMO_MODE=true`, puede usar botón de acceso demo.<br>• *Excepción:* Credenciales inválidas → `401` (`role="alert"`); >20 intentos/min → `429` + `Retry-After`.<br>• *Regla:* La cookie `forma_session` nunca es accesible desde `document.cookie`.<br>• *Post:* Sesión activa en PostgreSQL.<br>• *RFs:* `RF-01`, `RF-05`. |
| **CU-02** | **Cerrar sesión**<br>• *Actor:* Usuario autenticado.<br>• *Pre:* Sesión activa. | • *Principal:* 1. Abre menú de perfil. 2. Pulsa *Cerrar sesión*. 3. `POST /api/logout` elimina registro en `sessions` y limpia cookie.<br>• *Alternativo:* Navega a pantalla de login.<br>• *Excepción:* Error de red → muestra aviso sin perder estado local.<br>• *Regla:* Al recargar tras cerrar sesión no se reactiva demo automático.<br>• *Post:* Token invalidado (`401` en peticiones posteriores).<br>• *RFs:* `RF-02`, `RF-03`. |
| **CU-03** | **Cambiar rol de demostración**<br>• *Actor:* Usuario en `DEMO_MODE=true`.<br>• *Pre:* `/api/session` retorna `demo: true`. | • *Principal:* 1. Abre menú de perfil. 2. Selecciona cuenta demo (`instructor` o `learner`). 3. Ejecuta `POST /api/login` y recarga `/api/workspace`.<br>• *Alternativo:* Desde pantalla de login elige perfil demo.<br>• *Excepción:* Con `DEMO_MODE=false` la opción no existe.<br>• *Regla:* Solo habilitado cuando `DEMO_MODE=true`.<br>• *Post:* Workspace filtrado según el nuevo rol.<br>• *RFs:* `RF-03`, `RF-04`. |
| **CU-04** | **Consultar panel analítico**<br>• *Actor:* `instructor` / `learner`.<br>• *Pre:* Sesión iniciada. | • *Principal:* 1. Carga `GET /api/workspace`. 2. Calcula KPIs, anillo SVG de tareas, avance de proyectos y próximas entregas. 3. Aplica filtro opcional por equipo.<br>• *Alternativo:* Filtra actividad por *Todo*, *Tareas*, *Evidencias* o *Revisiones*.<br>• *Excepción:* Sin proyectos → muestra estado vacío guiado.<br>• *Regla:* `learner` solo visualiza datos de sus equipos.<br>• *Post:* Dashboard sincronizado.<br>• *RFs:* `RF-30`, `RF-35`. |
| **CU-05** | **Sincronizar workspace con PostgreSQL**<br>• *Actor:* `instructor` / `learner`.<br>• *Pre:* Sesión activa. | • *Principal:* 1. Pulsa *Sincronizar* o enfoca la pestaña. 2. Frontend invoca `GET /api/workspace`. 3. Actualiza estado y muestra motor conectado (`dbInfo`).<br>• *Alternativo:* Recarga automática silenciosa al volver a la pestaña.<br>• *Excepción:* Fallo de conexión → toast de error.<br>• *Regla:* No sobreescribe formularios abiertos sin confirmación.<br>• *Post:* Estado local consistente con BD.<br>• *RFs:* `RF-31`. |
| **CU-06** | **Ejecutar búsqueda global (`Ctrl+K`)**<br>• *Actor:* `instructor` / `learner`.<br>• *Pre:* Workspace cargado. | • *Principal:* 1. Pulsa `Ctrl+K` / `Cmd+K` o botón *Buscar*. 2. Escribe término. 3. Selecciona resultado y navega a la ruta.<br>• *Alternativo:* Cierra con `Escape` o clic fuera.<br>• *Excepción:* Sin coincidencias → mensaje vacío.<br>• *Regla:* Máximo 10 resultados relevantes.<br>• *Post:* Navegación directa al recurso.<br>• *RFs:* `RF-32`. |

### 6.2 Equipos y Administración de Cuentas (`CU-07` a `CU-11`)

| CU | Nombre, Actor y Precondiciones | Flujos (Principal, Alternativos, Excepciones), Reglas, Postcondiciones y RFs |
|---|---|---|
| **CU-07** | **Crear cuenta de usuario**<br>• *Actor:* Rol `instructor`.<br>• *Pre:* Sesión con rol `instructor`. | • *Principal:* 1. Abre *Crear cuenta*. 2. Ingresa nombre, correo, rol y contraseña >=12 caracteres. 3. `POST /api/users` inserta en `users` con hash `scrypt`.<br>• *Alternativo:* Cierra modal sin guardar.<br>• *Excepción:* Correo duplicado → `409`; contraseña <12 → `400`; `learner` → `403`.<br>• *Regla:* Correo normalizado en minúsculas y único.<br>• *Post:* Usuario disponible para equipos.<br>• *RFs:* `RF-06`. |
| **CU-08** | **Gestionar roles en directorio**<br>• *Actor:* Rol `instructor`.<br>• *Pre:* Sesión con rol `instructor`. | • *Principal:* 1. Abre *Cuentas*. 2. Selecciona usuario. 3. Cambia rol mediante `PATCH /api/users/:id`.<br>• *Alternativo:* Filtra cuentas visualmente.<br>• *Excepción:* Intento de degradar propia cuenta → `400`; `learner` → `403`.<br>• *Regla:* Un `instructor` no puede quitarse su propio rol.<br>• *Post:* Rol actualizado en `users`.<br>• *RFs:* `RF-07`. |
| **CU-09** | **Crear equipo de trabajo**<br>• *Actor:* Rol `instructor`.<br>• *Pre:* Usuarios existentes en `users`. | • *Principal:* 1. Pulsa *Nuevo equipo*. 2. Define nombre, color, descripción y miembros con responsabilidad. 3. `POST /api/teams` inserta en `teams` y `team_members`.<br>• *Alternativo:* Crea equipo sin miembros iniciales.<br>• *Excepción:* Miembro duplicado o inexistente → `400`.<br>• *Regla:* Transacción ACID entre `teams` y `team_members`.<br>• *Post:* Tarjeta de equipo visible con KPIs.<br>• *RFs:* `RF-08`, `RF-11`. |
| **CU-10** | **Editar equipo y miembros**<br>• *Actor:* Rol `instructor`.<br>• *Pre:* Equipo existente. | • *Principal:* 1. Pulsa *Editar* en tarjeta de equipo. 2. Modifica atributos o integrantes. 3. `PATCH /api/teams/:id` actualiza `teams` y `team_members`.<br>• *Alternativo:* Cambia solo responsabilidad técnica de un miembro.<br>• *Excepción:* Datos inválidos → `400`; equipo inexistente → `404`.<br>• *Regla:* Si un miembro es retirado, sus tareas en proyectos del equipo pasan a `assignee_id = NULL`.<br>• *Post:* Integridad referencial preservada.<br>• *RFs:* `RF-09`, `RF-11`. |
| **CU-11** | **Eliminar equipo**<br>• *Actor:* Rol `instructor`.<br>• *Pre:* Equipo sin proyectos asociados. | • *Principal:* 1. Pulsa eliminar en tarjeta de equipo. 2. Confirma en modal. 3. `DELETE /api/teams/:id` borra registro.<br>• *Alternativo:* Cancela confirmación.<br>• *Excepción:* Equipo con proyectos vinculados → `409 Conflict`.<br>• *Regla:* Botón deshabilitado en UI si `projectsCount > 0`.<br>• *Post:* Equipo eliminado de PostgreSQL.<br>• *RFs:* `RF-10`. |

### 6.3 Gestión de Proyectos Formativos (`CU-12` a `CU-16`)

| CU | Nombre, Actor y Precondiciones | Flujos (Principal, Alternativos, Excepciones), Reglas, Postcondiciones y RFs |
|---|---|---|
| **CU-12** | **Crear proyecto formativo**<br>• *Actor:* Rol `instructor`.<br>• *Pre:* Al menos un equipo creado. | • *Principal:* 1. Pulsa *Nuevo proyecto*. 2. Completa nombre, objetivo, categoría, ficha, sprint, equipo y fecha límite. 3. `POST /api/projects` guarda y registra actividad. 4. Navega al detalle.<br>• *Alternativo:* Sin equipos → redirige a `/equipos?intent=nuevo`.<br>• *Excepción:* Equipo inválido o campos faltantes → `400`.<br>• *Regla:* Proyecto siempre vinculado a un `team_id` válido.<br>• *Post:* Proyecto visible para su equipo y `instructor`.<br>• *RFs:* `RF-12`. |
| **CU-13** | **Actualizar proyecto y estado**<br>• *Actor:* Rol `instructor`.<br>• *Pre:* Proyecto existente. | • *Principal:* 1. Cambia selector de estado (*En curso*, *En pausa*, *Completado*) o abre *Editar proyecto*. 2. `PATCH /api/projects/:id` actualiza y registra en `activity`.<br>• *Alternativo:* Reasigna equipo responsable.<br>• *Excepción:* Proyecto inexistente → `404`; `learner` → `403`.<br>• *Regla:* Al cambiar de equipo, `assignee_id` de tareas ajenas pasa a `NULL`.<br>• *Post:* Estado y métricas actualizadas.<br>• *RFs:* `RF-13`. |
| **CU-14** | **Eliminar proyecto**<br>• *Actor:* Rol `instructor`.<br>• *Pre:* Proyecto existente. | • *Principal:* 1. Pulsa *Eliminar* en detalle. 2. Confirma diálogo de advertencia. 3. `DELETE /api/projects/:id` elimina en cascada y redirige a `/proyectos`.<br>• *Alternativo:* Cancela diálogo.<br>• *Excepción:* `learner` → `403`.<br>• *Regla:* `ON DELETE CASCADE` limpia tareas, comentarios, entregables, evidencias, borradores y actividad.<br>• *Post:* Proyecto eliminado íntegramente.<br>• *RFs:* `RF-14`. |
| **CU-15** | **Filtrar y ordenar proyectos**<br>• *Actor:* `instructor` / `learner`.<br>• *Pre:* Acceso a `/proyectos`. | • *Principal:* 1. Selecciona chip de estado, categoría, criterio de orden o texto. 2. Grilla se recalcula en tiempo real.<br>• *Alternativo:* Limpia filtros para ver todo.<br>• *Excepción:* Sin coincidencias → estado vacío con botón de reinicio.<br>• *Regla:* Búsqueda normaliza tildes y mayúsculas.<br>• *Post:* Listado filtrado y ordenado.<br>• *RFs:* `RF-15`. |
| **CU-16** | **Consultar actividad e integrantes del proyecto**<br>• *Actor:* Miembro del equipo / `instructor`.<br>• *Pre:* Acceso al proyecto. | • *Principal:* 1. Abre proyecto. 2. Visualiza píldoras de integrantes y pestaña *Actividad del proyecto*. 3. Consulta eventos cronológicos.<br>• *Alternativo:* Cambia entre pestañas *Tareas*, *Entregables* y *Actividad*.<br>• *Excepción:* Proyecto ajeno para `learner` → `404`.<br>• *Regla:* Fechas formateadas en `es-CO`.<br>• *Post:* Trazabilidad auditada.<br>• *RFs:* `RF-16`, `RF-35`. |

### 6.4 Tablero Kanban, Tareas y Comentarios (`CU-17` a `CU-22`)

| CU | Nombre, Actor y Precondiciones | Flujos (Principal, Alternativos, Excepciones), Reglas, Postcondiciones y RFs |
|---|---|---|
| **CU-17** | **Crear tarea en Kanban**<br>• *Actor:* Miembro del equipo / `instructor`.<br>• *Pre:* Proyecto existente. | • *Principal:* 1. Pulsa *Nueva tarea*. 2. Completa título, descripción, estado, prioridad, responsable y fecha límite. 3. `POST /api/tasks` persiste y registra actividad.<br>• *Alternativo:* Crea tarea sin responsable (*Sin asignar*).<br>• *Excepción:* Responsable fuera del equipo → `400`.<br>• *Regla:* Selector de responsable limitado a miembros del equipo del proyecto.<br>• *Post:* Tarjeta visible en la columna elegida.<br>• *RFs:* `RF-17`. |
| **CU-18** | **Mover estado de tarea Kanban**<br>• *Actor:* Miembro del equipo / `instructor`.<br>• *Pre:* Tarea existente. | • *Principal:* 1. Arrastra tarjeta a otra columna o usa menú *Mover a*. 2. `PATCH /api/tasks/:id` actualiza `status` y `updated_at`. 3. Recalcula `%` de avance.<br>• *Alternativo:* En móvil (`<860 px`) cambia de columna desde selector superior.<br>• *Excepción:* Estado inválido → `400`.<br>• *Regla:* Registra movimiento en `activity`.<br>• *Post:* Estado persistido tras recargar.<br>• *RFs:* `RF-19`. |
| **CU-19** | **Editar tarea y registrar bloqueo**<br>• *Actor:* Miembro del equipo / `instructor`.<br>• *Pre:* Tarea existente. | • *Principal:* 1. Abre modal de tarea. 2. Edita campos o escribe en *Bloqueo (opcional)*. 3. `PATCH /api/tasks/:id` guarda cambios.<br>• *Alternativo:* Borra texto de bloqueo para desbloquear.<br>• *Excepción:* Título vacío → `400`.<br>• *Regla:* Tareas bloqueadas muestran insignia roja y alimentan contexto IA.<br>• *Post:* Tarea actualizada.<br>• *RFs:* `RF-18`, `RF-23`. |
| **CU-20** | **Eliminar tarea**<br>• *Actor:* Miembro del equipo / `instructor`.<br>• *Pre:* Tarea existente. | • *Principal:* 1. Selecciona *Eliminar* en menú o modal. 2. Confirma acción. 3. `DELETE /api/tasks/:id` borra tarea y registra actividad.<br>• *Alternativo:* Cancela confirmación.<br>• *Excepción:* Usuario externo al proyecto → `404`.<br>• *Regla:* Confirmación obligatoria antes de borrar.<br>• *Post:* Contadores y progreso recalculados.<br>• *RFs:* `RF-20`. |
| **CU-21** | **Comentar en una tarea**<br>• *Actor:* Miembro del equipo / `instructor`.<br>• *Pre:* Tarea existente. | • *Principal:* 1. Abre modal de tarea. 2. Escribe comentario y pulsa *Enviar*. 3. `POST /api/tasks/:id/comments` inserta en `task_comments` y `activity`.<br>• *Alternativo:* Lee historial previo del hilo.<br>• *Excepción:* Comentario vacío → botón deshabilitado / `400`.<br>• *Regla:* Actualiza contador de comentarios en tarjeta Kanban.<br>• *Post:* Comentario persistido.<br>• *RFs:* `RF-21`. |
| **CU-22** | **Filtrar tablero Kanban**<br>• *Actor:* `instructor` / `learner`.<br>• *Pre:* Acceso a `/tareas` o pestaña de tareas. | • *Principal:* 1. Selecciona prioridad, responsable, proyecto o *Solo bloqueadas*. 2. Columnas filtran tarjetas y recalculan contadores.<br>• *Alternativo:* Combina con búsqueda por texto.<br>• *Excepción:* Sin tarjetas coincidentes → columnas vacías con conteo `0`.<br>• *Regla:* Tarjetas con `dueDate < hoy` y no completadas muestran insignia *Vencida*.<br>• *Post:* Vista enfocada.<br>• *RFs:* `RF-22`, `RF-23`. |

### 6.5 Entregables y Evidencias (`CU-23` a `CU-28`)

| CU | Nombre, Actor y Precondiciones | Flujos (Principal, Alternativos, Excepciones), Reglas, Postcondiciones y RFs |
|---|---|---|
| **CU-23** | **Gestionar entregables**<br>• *Actor:* Rol `instructor`.<br>• *Pre:* Proyecto existente. | • *Principal:* 1. Pulsa *Nuevo entregable*, *Editar* o *Eliminar*. 2. Envía a `POST/PATCH/DELETE /api/deliverables`. 3. Actualiza lista y *Próximas entregas*.<br>• *Alternativo:* Edita fecha límite del hito.<br>• *Excepción:* `learner` → `403`.<br>• *Regla:* Eliminar un entregable elimina en cascada sus evidencias.<br>• *Post:* Hitos actualizados.<br>• *RFs:* `RF-24`. |
| **CU-24** | **Subir archivo de evidencia**<br>• *Actor:* Miembro del equipo / `instructor`.<br>• *Pre:* Entregable existente. | • *Principal:* 1. Pulsa *Subir evidencia*. 2. Elige proyecto, entregable, título y archivo `<= 10 MB`. 3. `POST /api/evidences` almacena `bytea` en `evidences`.<br>• *Alternativo:* Adjunta descripción adicional.<br>• *Excepción:* Archivo `> 10 MB` → `413 Payload Too Large`.<br>• *Regla:* Estado inicial siempre `submitted` (*En revisión*).<br>• *Post:* Evidencia lista para revisión.<br>• *RFs:* `RF-25`. |
| **CU-25** | **Registrar enlace de GitHub**<br>• *Actor:* Miembro del equipo / `instructor`.<br>• *Pre:* Entregable existente. | • *Principal:* 1. Elige tipo *Enlace de GitHub*. 2. Pega URL `https://...`. 3. `POST /api/evidences` valida y guarda.<br>• *Alternativo:* Abre enlace externo en nueva pestaña (`rel="noreferrer"`).<br>• *Excepción:* URL `http://` o con credenciales embebidas → `400`.<br>• *Regla:* Restricción SQL CHECK garantiza archivo o enlace, nunca ambos.<br>• *Post:* Enlace registrado.<br>• *RFs:* `RF-26`. |
| **CU-26** | **Revisar evidencia**<br>• *Actor:* Rol `instructor`.<br>• *Pre:* Evidencia registrada. | • *Principal:* 1. Pulsa *Revisar*. 2. Elige *Aprobar* (`approved`) o *Solicitar cambios* (`changes_requested`) y redacta observación. 3. `PATCH /api/evidences/:id/review` actualiza estado e inserta en `evidence_reviews`.<br>• *Alternativo:* Consulta historial de revisiones previas.<br>• *Excepción:* Solicitar cambios sin nota → `400`; `learner` → `403`.<br>• *Regla:* Toda revisión queda en historial inmutable `evidence_reviews`.<br>• *Post:* Estado y dictamen notificados en actividad.<br>• *RFs:* `RF-27`. |
| **CU-27** | **Previsualizar y descargar evidencia**<br>• *Actor:* Miembro del equipo / `instructor`.<br>• *Pre:* Evidencia con archivo binario. | • *Principal:* 1. Pulsa *Ver* (`GET /api/evidences/:id/file?inline=1`) o *Descargar*. 2. API valida pertenencia al equipo y entrega binario.<br>• *Alternativo:* Descarga directa cuando el MIME no es previsualizable.<br>• *Excepción:* Usuario ajeno al proyecto → `404`.<br>• *Regla:* Nunca ejecuta HTML o SVG en el mismo origen (prevención XSS).<br>• *Post:* Archivo visualizado o descargado de forma segura.<br>• *RFs:* `RF-28`. |
| **CU-28** | **Filtrar y eliminar evidencias**<br>• *Actor:* Autor (no aprobada) / `instructor`.<br>• *Pre:* Evidencia existente. | • *Principal:* 1. Filtra por *En revisión*, *Aprobadas* o *Requiere cambios*. 2. Pulsa eliminar y confirma (`DELETE /api/evidences/:id`).<br>• *Alternativo:* Cancela eliminación.<br>• *Excepción:* `learner` intenta borrar evidencia aprobada → `403`.<br>• *Regla:* Botón eliminar oculto para `learner` si `status === 'approved'`.<br>• *Post:* Evidencia eliminada y auditada en `activity`.<br>• *RFs:* `RF-29`. |

### 6.6 Asistente IA, Chatbot, Tema M3, Resiliencia y OpenAPI (`CU-29` a `CU-37`)

| CU | Nombre, Actor y Precondiciones | Flujos (Principal, Alternativos, Excepciones), Reglas, Postcondiciones y RFs |
|---|---|---|
| **CU-29** | **Generar historia de usuario con IA**<br>• *Actor:* Miembro del equipo / `instructor`.<br>• *Pre:* Proyecto existente. | • *Principal:* 1. Elige proyecto y tipo *Historia de usuario*. 2. Escribe contexto adicional. 3. `POST /api/ai` consulta hechos reales en BD y genera borrador editable.<br>• *Alternativo:* Sin proveedor externo usa plantilla local sin costo.<br>• *Excepción:* Fallo de proveedor → `502`; exceso de tasa → `429`.<br>• *Regla:* Contexto BD encapsulado en `<contexto_bd_no_confiable>`.<br>• *Post:* Borrador listo para edición humana.<br>• *RFs:* `RF-33`. |
| **CU-30** | **Generar resumen de avance con IA**<br>• *Actor:* Miembro del equipo / `instructor`.<br>• *Pre:* Proyecto existente. | • *Principal:* 1. Elige *Resumen de avance* y rango *Desde / Hasta*. 2. `POST /api/ai` consulta tareas completadas, bloqueos, evidencias y entregas en SQL.<br>• *Alternativo:* Usa rango por defecto de últimos 7 días.<br>• *Excepción:* Rango inválido o `> 366 días` → `400`.<br>• *Regla:* No inventa datos; reporta explícitamente categorías vacías.<br>• *Post:* Resumen verificable generado.<br>• *RFs:* `RF-33`. |
| **CU-31** | **Administrar borradores IA**<br>• *Actor:* Miembro del equipo / `instructor`.<br>• *Pre:* Borrador generado. | • *Principal:* 1. Edita texto en área editable. 2. Pulsa *Copiar* o *Guardar borrador* (`POST /api/ai/drafts`). 3. Puede recargar o eliminar (`DELETE /api/ai/drafts/:id`).<br>• *Alternativo:* Edita borrador antes de guardar.<br>• *Excepción:* Texto vacío → botones deshabilitados.<br>• *Regla:* Solo autor o `instructor` pueden eliminar un borrador.<br>• *Post:* Trazabilidad de prompt y modelo en `ai_drafts`.<br>• *RFs:* `RF-34`. |
| **CU-32** | **Convertir historia IA en tarea Kanban**<br>• *Actor:* Miembro del equipo / `instructor`.<br>• *Pre:* Borrador tipo `story` con contenido. | • *Principal:* 1. Pulsa *Convertir en tarea*. 2. Revisa título y descripción precargada. 3. `POST /api/tasks` crea tarjeta en *Pendiente*.<br>• *Alternativo:* Cancela conservando el borrador.<br>• *Excepción:* Sin acceso al proyecto → `404`.<br>• *Regla:* Registra creación en `activity`.<br>• *Post:* Historia convertida en tarea ejecutable.<br>• *RFs:* `RF-34`. |
| **CU-33** | **Conversar con Chatbot por rol**<br>• *Actor:* `instructor` (Copiloto) / `learner` (Tutor).<br>• *Pre:* Sesión activa. | • *Principal:* 1. Abre pestaña de chat en Asistente IA. 2. Selecciona proyecto opcional y escribe pregunta. 3. `POST /api/ai/chat` envía hasta 10 turnos + contexto BD al modelo.<br>• *Alternativo:* Sin API externa responde `localChatReply` contextual.<br>• *Excepción:* Mensaje vacío → `400`; cuota excedida → `429` + `Retry-After`.<br>• *Regla:* Prompt de sistema distinto por rol y blindaje `<contexto_bd_no_confiable>`.<br>• *Post:* Respuesta contextual mostrada en hilo.<br>• *RFs:* `RF-36`. |
| **CU-34** | **Configurar y probar Google AI Studio (AES-256-GCM)**<br>• *Actor:* Usuario / `instructor`.<br>• *Pre:* Sesión activa. | • *Principal:* 1. Abre configuración IA. 2. Ingresa clave API y pulsa *Probar conexión* (`POST /api/ai/test`) o lista modelos (`POST /api/ai/models`). 3. Guarda en navegador o (`instructor`) en PostgreSQL (`POST /api/ai/config`).<br>• *Alternativo:* Limpia clave global enviando valor vacío.<br>• *Excepción:* `learner` intentando `POST /api/ai/config` → `403`.<br>• *Regla:* Solo modelos gratuitos `Flash-Lite`; clave cifrada en `app_settings` con `AES-256-GCM` (`enc:v1:...`).<br>• *Post:* Integración IA activa y cifrada.<br>• *RFs:* `RF-37`. |
| **CU-35** | **Alternar tema M3 Expressive (OKLCH)**<br>• *Actor:* Usuario autenticado.<br>• *Pre:* Aplicación cargada. | • *Principal:* 1. Pulsa conmutador de tema claro/oscuro en barra superior. 2. Actualiza atributo `data-theme` y guarda en `localStorage` (`forma-theme`).<br>• *Alternativo:* Aplica automáticamente `prefers-reduced-motion`.<br>• *Excepción:* Sin soporte `localStorage` mantiene tema en sesión.<br>• *Regla:* Tokens tonales OKLCH garantizan contraste WCAG AA.<br>• *Post:* Tema persistido entre recargas.<br>• *RFs:* `RF-38`. |
| **CU-36** | **Gestionar rate limiting y cooldowns en vivo**<br>• *Actor:* Usuario autenticado.<br>• *Pre:* Operación sujeta a límite (login o IA). | • *Principal:* 1. Envía petición IA o login. 2. Backend evalúa `rateLimit.js`. 3. Si excede, responde `429` con `Retry-After` y `useCooldown` muestra cuenta regresiva.<br>• *Alternativo:* Deshabilita botón durante cooldown activo.<br>• *Excepción:* Límite por minuto agotado → espera ventana de reinicio.<br>• *Regla:* Cooldown IA por defecto de `3000 ms` y `12 req/min`.<br>• *Post:* Protección contra abuso y ráfagas.<br>• *RFs:* `RF-39`. |
| **CU-37** | **Consultar OpenAPI y salud del servicio**<br>• *Actor:* Evaluador técnico / Desarrollador.<br>• *Pre:* Servidor Express activo. | • *Principal:* 1. Accede a `/api/docs`, `/api/openapi.json` o `/api/health`. 2. Verifica estado de BD y contrato de 30 rutas / 34 operaciones.<br>• *Alternativo:* Importa `docs/api/Forma_API.postman_collection.json`.<br>• *Excepción:* BD caída → `/api/health` reporta error `500`.<br>• *Regla:* Contrato sincronizado con rutas reales.<br>• *Post:* Diagnóstico y documentación verificables.<br>• *RFs:* `RF-40`. |

---

## 7. Matriz de Trazabilidad Extremo a Extremo (1-a-1)

| HU | RF | CU | Vista Frontend (`src/`) | Tabla BD (`schema.sql`) | Endpoint API (`/api`) | Caso de Prueba (`CP`) | Estado |
|---|---|---|---|---|---|---|---|
| `HU-01` | `RF-01`, `RF-05` | `CU-01` | `LoginView` (`App.jsx`) | `users`, `sessions` | `POST /api/login` | `CP-01`, `CP-SEC-01` | Implementado y Verificado |
| `HU-02` | `RF-02`, `RF-03` | `CU-02` | `TopBar` / Menú perfil | `sessions` | `POST /api/logout`, `GET /api/session` | `CP-02` | Implementado y Verificado |
| `HU-03` | `RF-03`, `RF-04` | `CU-03` | `LoginView` / Menú perfil | `users`, `sessions` | `GET /api/session`, `POST /api/login` | `CP-03` | Implementado y Verificado |
| `HU-04` | `RF-30`, `RF-35` | `CU-04` | `DashboardView` (`App.jsx`) | `projects`, `tasks`, `deliverables`, `activity` | `GET /api/workspace` | `CP-04` | Implementado y Verificado |
| `HU-05` | `RF-31` | `CU-05` | `TopBar` / `Sidebar` (`App.jsx`) | `app_metadata` | `GET /api/workspace` | `CP-05` | Implementado y Verificado |
| `HU-06` | `RF-32` | `CU-06` | `SearchModal` (`App.jsx`) | `projects`, `tasks`, `teams`, `deliverables` | `GET /api/workspace` | `CP-06` | Implementado y Verificado |
| `HU-07` | `RF-06` | `CU-07` | `TeamsView` (`modules.jsx`) | `users` | `POST /api/users` | `CP-07` | Implementado y Verificado |
| `HU-08` | `RF-07` | `CU-08` | `AccountsModal` (`modules.jsx`) | `users` | `PATCH /api/users/:id` | `CP-08` | Implementado y Verificado |
| `HU-09` | `RF-08`, `RF-11` | `CU-09` | `TeamsView` (`modules.jsx`) | `teams`, `team_members` | `POST /api/teams` | `CP-09` | Implementado y Verificado |
| `HU-10` | `RF-09`, `RF-11` | `CU-10` | `TeamsView` (`modules.jsx`) | `teams`, `team_members`, `tasks` | `PATCH /api/teams/:id` | `CP-10` | Implementado y Verificado |
| `HU-11` | `RF-10` | `CU-11` | `TeamsView` (`modules.jsx`) | `teams`, `projects` | `DELETE /api/teams/:id` | `CP-11` | Implementado y Verificado |
| `HU-12` | `RF-12` | `CU-12` | `ProjectsView` (`modules.jsx`) | `projects`, `activity` | `POST /api/projects` | `CP-12` | Implementado y Verificado |
| `HU-13` | `RF-13` | `CU-13` | `ProjectDetailView` (`modules.jsx`) | `projects`, `tasks`, `activity` | `PATCH /api/projects/:id` | `CP-13` | Implementado y Verificado |
| `HU-14` | `RF-14` | `CU-14` | `ProjectDetailView` (`modules.jsx`) | `projects` (cascada) | `DELETE /api/projects/:id` | `CP-14` | Implementado y Verificado |
| `HU-15` | `RF-15` | `CU-15` | `ProjectsView` (`modules.jsx`) | `projects` | `GET /api/workspace` | `CP-15` | Implementado y Verificado |
| `HU-16` | `RF-16`, `RF-35` | `CU-16` | `ProjectDetailView` (`modules.jsx`) | `team_members`, `activity` | `GET /api/workspace` | `CP-16` | Implementado y Verificado |
| `HU-17` | `RF-17` | `CU-17` | `KanbanBoard` (`modules.jsx`) | `tasks`, `activity` | `POST /api/tasks` | `CP-17` | Implementado y Verificado |
| `HU-18` | `RF-19` | `CU-18` | `KanbanBoard` (`modules.jsx`) | `tasks`, `activity` | `PATCH /api/tasks/:id` | `CP-18` | Implementado y Verificado |
| `HU-19` | `RF-18`, `RF-23` | `CU-19` | `TaskModal` (`modules.jsx`) | `tasks`, `activity` | `PATCH /api/tasks/:id` | `CP-19` | Implementado y Verificado |
| `HU-20` | `RF-20` | `CU-20` | `KanbanBoard` / `TaskModal` | `tasks`, `activity` | `DELETE /api/tasks/:id` | `CP-20` | Implementado y Verificado |
| `HU-21` | `RF-21` | `CU-21` | `TaskModal` (`modules.jsx`) | `task_comments`, `activity` | `POST /api/tasks/:id/comments` | `CP-21` | Implementado y Verificado |
| `HU-22` | `RF-22`, `RF-23` | `CU-22` | `KanbanBoard` (`modules.jsx`) | `tasks` | `GET /api/workspace` | `CP-22` | Implementado y Verificado |
| `HU-23` | `RF-24` | `CU-23` | `DeliverablesPanel` (`modules.jsx`) | `deliverables`, `activity` | `POST/PATCH/DELETE /api/deliverables` | `CP-23` | Implementado y Verificado |
| `HU-24` | `RF-25` | `CU-24` | `EvidencesView` (`modules.jsx`) | `evidences`, `activity` | `POST /api/evidences` | `CP-24` | Implementado y Verificado |
| `HU-25` | `RF-26` | `CU-25` | `EvidencesView` (`modules.jsx`) | `evidences`, `activity` | `POST /api/evidences` | `CP-25` | Implementado y Verificado |
| `HU-26` | `RF-27` | `CU-26` | `EvidencesView` (`modules.jsx`) | `evidences`, `evidence_reviews`, `activity` | `PATCH /api/evidences/:id/review` | `CP-26` | Implementado y Verificado |
| `HU-27` | `RF-28` | `CU-27` | `EvidencePreviewModal` (`modules.jsx`) | `evidences` (`bytea`) | `GET /api/evidences/:id/file` | `CP-27` | Implementado y Verificado |
| `HU-28` | `RF-29` | `CU-28` | `EvidencesView` (`modules.jsx`) | `evidences`, `activity` | `DELETE /api/evidences/:id` | `CP-28` | Implementado y Verificado |
| `HU-29` | `RF-33` | `CU-29` | `AiAssistantView` (`modules.jsx`) | `projects`, `tasks`, `deliverables` | `POST /api/ai` | `CP-29` | Implementado y Verificado |
| `HU-30` | `RF-33` | `CU-30` | `AiAssistantView` (`modules.jsx`) | `activity`, `tasks`, `evidences` | `POST /api/ai` | `CP-30` | Implementado y Verificado |
| `HU-31` | `RF-34` | `CU-31` | `AiAssistantView` (`modules.jsx`) | `ai_drafts` | `POST /api/ai/drafts`, `DELETE /api/ai/drafts/:id` | `CP-31` | Implementado y Verificado |
| `HU-32` | `RF-34` | `CU-32` | `AiAssistantView` (`modules.jsx`) | `tasks`, `ai_drafts`, `activity` | `POST /api/tasks` | `CP-32` | Implementado y Verificado |
| `HU-33` | `RF-36` | `CU-33` | `AiChatPanel` (`modules.jsx`) | `projects`, `tasks`, `evidences` | `POST /api/ai/chat` | `CP-33` | Implementado y Verificado |
| `HU-34` | `RF-37` | `CU-34` | `AiConfigModal` (`modules.jsx`) | `app_settings` | `GET /api/ai/status`, `POST /api/ai/config`, `/models`, `/test` | `CP-34` | Implementado y Verificado |
| `HU-35` | `RF-38` | `CU-35` | `ThemeToggle` (`App.jsx`, `app.css`) | N/A (`localStorage`) | N/A (Cliente) | `CP-35` | Implementado y Verificado |
| `HU-36` | `RF-39` | `CU-36` | `useCooldown.js` / `AiAssistantView` | N/A (Memoria `rateLimit.js`) | `POST /api/login`, `POST /api/ai*` | `CP-36` | Implementado y Verificado |
| `HU-37` | `RF-40` | `CU-37` | N/A (Visor HTTP) | `app_metadata` | `GET /api/docs`, `/openapi.json`, `/health` | `CP-37` | Implementado (Operación en vivo) |
| `HU-OOS-01` | N/A (OOS) | N/A | `TopBar` (Sincronización) | `activity` | `GET /api/workspace` | N/A | Fuera de Alcance (OOS) |
| `HU-OOS-02` | N/A (OOS) | N/A | `LoginView` / `ProjectsView` | `users`, `projects` | `POST /api/login`, `POST /api/projects` | N/A | Fuera de Alcance (OOS) |

---

## 8. Cronograma de cuatro semanas (Scrum simplificado)

| Semana / Sprint | Actividades ejecutadas | Entregable verificable |
|---|---|---|
| **Semana 1 · Sprint 1**<br>*Análisis y diseño* | - Definición del problema, alcance, **40 RF**, **10 RNF** (ISO/IEC 25010), **37 HU + 2 OOS** y **37 CU**.<br>- Diseño del modelo Entidad-Relación (**14 tablas** en PostgreSQL).<br>- Prototipado propio M3 Expressive OKLCH y backlog priorizado por sprint. | Documento de requisitos (SRS), backlog priorizado y prototipos de interfaz. |
| **Semana 2 · Sprint 2**<br>*Desarrollo del backend* | - Implementación de esquema SQL (`server/schema.sql`) y semillas ADSO (`server/seed.js`).<br>- Autenticación `scrypt` + `HttpOnly`, cifrado **AES-256-GCM** (`server/crypto.js`) y *rate limiting* (`server/rateLimit.js`).<br>- **30 rutas / 34 operaciones** REST para equipos, proyectos, Kanban, evidencias, IA generativa y chatbot por rol. | Backend funcional en Express 5 + PostgreSQL y contrato OpenAPI 3.0.3 en vivo. |
| **Semana 3 · Sprint 3**<br>*Desarrollo del frontend* | - Construcción de vistas React 19 (`src/App.jsx`, `src/modules.jsx`, `src/useCooldown.js`).<br>- Tema claro/oscuro M3 Expressive OKLCH (`src/app.css`) y `prefers-reduced-motion`.<br>- Dashboard dinámico, Kanban drag-and-drop, vista previa segura de evidencias y Chatbot IA. | Aplicación web integrada y responsiva (`390 px` a escritorio) conectada a PostgreSQL. |
| **Semana 4 · Sprint 4**<br>*Pruebas, riesgos y despliegue* | - Pruebas automatizadas de API (`tests/api.test.mjs`) y E2E Playwright (`tests/workspace.spec.js`).<br>- Compilación de producción (`vite build`) y contenedorización Docker (`docker-compose.yml`).<br>- Documentación Mercanex-grade completa, matriz de trazabilidad E2E, bitácora IA y matriz de riesgos/ADRs. | MVP funcionando con BD real, suite de pruebas verde y paquete documental completo. |

---

## 9. Criterios de Evaluación Técnica (100 puntos)

| Criterio de evaluación técnica | Puntos | Evidencia concreta en el proyecto **Forma** |
|---|---|---|
| Análisis de requisitos e historias de usuario | **10** | Secciones 3–7 de este documento (`40 RF`, `10 RNF`, `37 HU + 2 OOS`, `37 CU` y Trazabilidad E2E) + backlog en `docs/fuentes-markdown/05-prototipo-backlog-y-evidencias.md`. |
| Diseño de arquitectura y base de datos | **15** | `server/schema.sql`, `database/schema_and_seed.sql` (**14 tablas**) y diagramas ER/UML en `docs/fuentes-markdown/02-arquitectura-bd-y-uml.md`. |
| Desarrollo del backend | **15** | API REST modular (**30 rutas / 34 ops**) en `server/` (`index.js`, `auth.js`, `crypto.js`, `rateLimit.js`, `projects.js`, `evidences.js`, `ai.js`, `workspace.js`, `docs.js`). |
| Desarrollo del frontend | **15** | SPA React 19 en `src/` con M3 Expressive OKLCH claro/oscuro, Dashboard analítico, Kanban drag-and-drop, Equipos, Evidencias y Chatbot IA. |
| Integración y funcionamiento | **15** | Persistencia real en PostgreSQL (`pg` / PGlite), subida/descarga binaria `bytea`, cifrado AES-256-GCM y sincronización en vivo. |
| Pruebas de software y calidad | **15** | Suite automatizada E2E + API en `tests/workspace.spec.js` y `tests/api.test.mjs` (`HTTP 429`, RBAC, tema OKLCH, PDF). |
| Uso responsable y documentado de IA | **5** | `docs/fuentes-markdown/04-uso-ia-y-bitacora-prompts.md`, anti-prompt-injection y registro en `ai_drafts`. |
| Sustentación técnica, riesgos y dominio | **10** | Guía de arquitectura, scripts `db:setup`/`db:reset`, OpenAPI en vivo y `docs/fuentes-markdown/06-riesgos-gobernanza-legal-y-adrs.md`. |
| **Total** | **100** | |
