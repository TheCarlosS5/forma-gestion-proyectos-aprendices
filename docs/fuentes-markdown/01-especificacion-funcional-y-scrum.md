# Especificación Funcional, Historias de Usuario, Casos de Uso y Cronograma Scrum

**Proyecto formativo:** Proyecto #11 — Plataforma de seguimiento de proyectos de aprendices (**Forma**)  
**Programa de formación:** Análisis y Desarrollo de Software (ADSO) — SENA  
**Nivel:** Intermedio (APIs REST, integración Full-Stack, persistencia relacional e IA aplicada)  
**Stack tecnológico:** React 19 + Vite · Node.js + Express 5 · PostgreSQL (`pg` / `@electric-sql/pglite`)  
**Duración:** 4 semanas (4 Sprints bajo Scrum simplificado) · Equipos de 3 a 4 aprendices

---

## 1. Planteamiento del problema

Durante el desarrollo de los proyectos formativos de Análisis y Desarrollo de Software (ADSO), los equipos de aprendices (de 3 a 4 integrantes) suelen gestionar sus avances mediante herramientas dispersas como documentos sueltos, hojas de cálculo, mensajes de chat o carpetas compartidas sin trazabilidad. Esta fragmentación provoca:

- **Falta de visibilidad del avance real:** El instructor no cuenta con un panel consolidado que muestre en tiempo real el porcentaje de tareas completadas, los bloqueos activos y las entregas próximas por ficha o equipo.
- **Pérdida de trazabilidad en evidencias:** Los archivos y enlaces de repositorios se envían por canales informales, dificultando el historial de revisiones (`Aprobada` / `Requiere cambios`) y las observaciones del instructor.
- **Debilidad en la redacción técnica inicial:** Muchos equipos tardan en estructurar historias de usuario con criterios de aceptación claros y resúmenes periódicos de avance basados en hechos reales del tablero.

**Forma** resuelve esta problemática centralizando en una plataforma web dinámica los **equipos**, **proyectos**, **tablero Kanban de tareas**, **entregables con evidencias**, **bitácora de actividad** y un **asistente de IA** respaldado directamente por una base de datos PostgreSQL.

---

## 2. Objetivo general y objetivos específicos

### Objetivo general
Desarrollar una plataforma web funcional de seguimiento de proyectos formativos para aprendices ADSO con React, Node.js/Express y PostgreSQL, que integre gestión de equipos, tablero Kanban, control de entregables y evidencias, y asistencia de Inteligencia Artificial para historias de usuario y resúmenes de avance.

### Objetivos específicos
1. **Modelar e implementar la base de datos relacional en PostgreSQL** con integridad referencial para usuarios, sesiones, equipos, proyectos, tareas, comentarios, entregables, evidencias binarias (`bytea`), historial de revisiones, actividad y borradores de IA.
2. **Construir una API REST segura en Node.js y Express** con autenticación por cookies `HttpOnly`, control de acceso por rol (`instructor` / `learner`) y validación de pertenencia por equipo.
3. **Implementar una interfaz dinámica en React** con panel analítico en tiempo real, tablero Kanban interactivo (arrastrar y soltar, filtros, comentarios), gestión de equipos/cuentas, vista previa de evidencias y asistente IA.
4. **Incorporar herramientas de IA de forma responsable** para redactar historias de usuario y resúmenes de avance a partir de registros reales del proyecto, manteniendo trazabilidad de prompts y edición humana previa al guardado.
5. **Validar la calidad del software** mediante pruebas automatizadas E2E y de API con Playwright.

---

## 3. Alcance y restricciones

### Alcance del MVP (4 semanas)
- Gestión de autenticación y sesiones (`POST /api/login`, `POST /api/logout`, `GET /api/session`) con cuentas reales y modo demostración opcional.
- Panel principal dinámico con métricas, gráfico SVG de distribución de tareas, filtro por equipo, próximas entregas y actividad filtrable.
- Gestión de equipos de trabajo y administración de cuentas de instructores y aprendices.
- Gestión de proyectos formativos con ficha ADSO, sprint actual, categoría, estado (`En curso`, `En pausa`, `Completado`) y línea de tiempo de actividad.
- Tablero Kanban de 4 columnas (`Pendiente`, `En proceso`, `En revisión`, `Completado`) con drag-and-drop, prioridades, bloqueos, fechas límite y comentarios por tarea.
- Gestión de entregables y carga de evidencias por archivo (hasta 10 MB almacenado en PostgreSQL) o enlace HTTPS de GitHub, con flujo de revisión, vista previa en línea e historial.
- Asistente de IA (compatible con OpenAI, Google Gemini y plantilla contextual local) para generar historias de usuario y resúmenes de avance convertibles en tareas.

### Restricciones
- No incluye integración con plataformas externas de videoconferencia, correo SMTP ni pasarelas de pago.
- Los archivos binarios adjuntos se limitan a **10 MB** por evidencia para proteger el almacenamiento relacional.
- El rol `instructor` concentra la creación/edición/eliminación de cuentas, equipos, proyectos y entregables, así como la aprobación/rechazo de evidencias; el rol `learner` solo accede a los proyectos de sus equipos.

---

## 4. Requisitos funcionales específicos (35 RF) y no funcionales (8 RNF)

### 4.1 Requisitos funcionales específicos (`RF-01` a `RF-35`)

#### Módulo A · Autenticación, sesiones y seguridad de acceso
| ID | Requisito específico |
|---|---|
| **RF-01** | **Inicio de sesión con credenciales:** El sistema debe validar correo electrónico y contraseña (`scrypt`) mediante `POST /api/login`, generando una sesión persistente en PostgreSQL y cookie `HttpOnly` (`forma_session`). |
| **RF-02** | **Cierre de sesión explícito:** El usuario autenticado debe poder cerrar sesión mediante `POST /api/logout`, eliminando el registro en `sessions` e invalidando la cookie en el navegador. |
| **RF-03** | **Consulta de estado de sesión:** Al cargar la aplicación, `GET /api/session` debe verificar si existe una sesión válida y, solo cuando `DEMO_MODE=true` sin sesión previa, habilitar el acceso de demostración. |
| **RF-04** | **Cambio rápido de rol en modo demostración:** Cuando `DEMO_MODE=true`, el usuario debe poder alternar desde el menú de perfil o la pantalla de ingreso entre las cuentas de demostración de Instructor y Aprendiz. |
| **RF-05** | **Control de tasa de intentos fallidos:** El endpoint `/api/login` debe limitar a máximo 20 intentos por minuto por dirección IP, devolviendo HTTP `429` con cabecera `Retry-After` ante exceso de solicitudes. |

#### Módulo B · Gestión de usuarios y equipos
| ID | Requisito específico |
|---|---|
| **RF-06** | **Registro de cuentas por instructor:** El instructor debe poder crear cuentas de aprendiz o instructor (`POST /api/users`) validando formato de correo único, nombre obligatorio y contraseña de mínimo 12 caracteres. |
| **RF-07** | **Administración de roles en directorio de cuentas:** El instructor debe poder listar todas las cuentas registradas y cambiar el rol (`learner` / `instructor`) de otros usuarios mediante `PATCH /api/users/:id`, impidiendo degradar su propia cuenta activa. |
| **RF-08** | **Creación de equipos de trabajo:** El instructor debe poder crear equipos (`POST /api/teams`) definiendo nombre, descripción, color identificativo e integrantes iniciales con su responsabilidad específica. |
| **RF-09** | **Edición de integrantes y responsabilidades:** El instructor debe poder actualizar datos del equipo y agregar o retirar integrantes (`PATCH /api/teams/:id`), limpiando automáticamente asignaciones de tareas huérfanas de miembros retirados. |
| **RF-10** | **Eliminación de equipos sin proyectos:** El instructor debe poder eliminar un equipo (`DELETE /api/teams/:id`) únicamente cuando no tenga proyectos asociados, devolviendo HTTP `409` en caso contrario. |
| **RF-11** | **Indicadores de desempeño por equipo:** Cada tarjeta de equipo debe mostrar en vivo la cantidad de proyectos asignados, tareas completadas sobre el total y evidencias aprobadas. |

#### Módulo C · Gestión de proyectos formativos
| ID | Requisito específico |
|---|---|
| **RF-12** | **Creación de proyectos formativos:** El instructor debe poder crear proyectos (`POST /api/projects`) asignando nombre, objetivo, categoría, equipo responsable, fecha límite, ficha ADSO y sprint inicial. |
| **RF-13** | **Edición y cambio rápido de estado del proyecto:** El instructor debe poder modificar cualquier atributo del proyecto (`PATCH /api/projects/:id`) o cambiar directamente su estado (`En curso`, `En pausa`, `Completado`) desde la vista de detalle. |
| **RF-14** | **Eliminación en cascada de proyectos:** El instructor debe poder eliminar un proyecto (`DELETE /api/projects/:id`) previa confirmación explícita en diálogo modal, eliminando en cascada tareas, entregables, evidencias, borradores y actividad. |
| **RF-15** | **Búsqueda, filtrado y ordenamiento de proyectos:** La vista de proyectos debe permitir filtrar por estado, categoría y texto libre (nombre, objetivo, categoría o ficha), así como ordenar por recientes, fecha límite, avance o nombre. |
| **RF-16** | **Detalle integral del proyecto con pestañas:** Al abrir un proyecto, la interfaz debe mostrar ficha, sprint, barra de integrantes con responsabilidades y tres pestañas: *Tablero de tareas*, *Entregables y evidencias* y *Actividad del proyecto*. |

#### Módulo D · Tablero Kanban de tareas y comentarios
| ID | Requisito específico |
|---|---|
| **RF-17** | **Creación de tareas en el backlog:** Los integrantes del equipo y el instructor deben poder crear tareas (`POST /api/tasks`) con título, descripción, estado inicial, prioridad (`low`, `medium`, `high`), responsable perteneciente al equipo, fecha límite y motivo de bloqueo opcional. |
| **RF-18** | **Edición completa y gestión de bloqueos:** Los usuarios autorizados deben poder editar cualquier campo de la tarea (`PATCH /api/tasks/:id`), registrando o resolviendo el texto de bloqueo (`blockedReason`). |
| **RF-19** | **Transición de estado Kanban por arrastre y menú:** Las tarjetas deben poder moverse entre *Pendiente*, *En proceso*, *En revisión* y *Completado* mediante Drag & Drop HTML5 o menú contextual, recalculando el progreso del proyecto en SQL. |
| **RF-20** | **Eliminación de tareas con confirmación:** Los usuarios autorizados deben poder eliminar tareas (`DELETE /api/tasks/:id`) desde el menú de tarjeta o el diálogo de edición, dejando constancia en la bitácora de actividad. |
| **RF-21** | **Hilo de comentarios colaborativos por tarea:** Dentro de la vista de edición de cada tarea, los integrantes y el instructor deben poder consultar y publicar comentarios (`POST /api/tasks/:id/comments`) almacenados en `task_comments`. |
| **RF-22** | **Filtrado multi-criterio del tablero Kanban:** El tablero debe permitir filtrar en tiempo real por texto, proyecto (en vista global), prioridad, responsable (incluyendo *Sin asignar*) y estado *Solo bloqueadas*. |
| **RF-23** | **Alertas visuales en tarjetas Kanban:** Cada tarjeta debe indicar visualmente si la tarea está vencida (fecha límite menor al día actual sin estar completada), si tiene un bloqueo activo y cuántos comentarios posee. |

#### Módulo E · Entregables y evidencias
| ID | Requisito específico |
|---|---|
| **RF-24** | **Administración de entregables por sprint:** El instructor debe poder crear, editar y eliminar entregables (`POST/PATCH/DELETE /api/deliverables`) vinculados a un proyecto con título, descripción y fecha límite. |
| **RF-25** | **Carga de archivos binarios en PostgreSQL:** Los aprendices e instructores del proyecto deben poder subir archivos adjuntos de hasta 10 MB (`POST /api/evidences` multipart), almacenando nombre, tipo MIME y `bytea` en la tabla `evidences`. |
| **RF-26** | **Carga de enlaces HTTPS de GitHub:** Como alternativa al archivo binario, el usuario debe poder registrar un enlace `https://` válido (sin credenciales embebidas) apuntando al repositorio o pull request. |
| **RF-27** | **Revisión de evidencias con historial:** El instructor debe poder aprobar (`approved`) o solicitar cambios (`changes_requested`) en una evidencia (`PATCH /api/evidences/:id/review`), exigiendo nota de observación al pedir cambios y guardando cada dictamen en `evidence_reviews`. |
| **RF-28** | **Descarga segura y vista previa en línea:** Solo miembros del equipo del proyecto o instructores deben poder descargar evidencias (`GET /api/evidences/:id/file`) o abrir una vista previa segura (`?inline=1`) para imágenes raster, PDF, SQL, Markdown, JSON y texto plano. |
| **RF-29** | **Eliminación controlada de evidencias:** El autor de una evidencia aún no aprobada o un instructor deben poder eliminarla (`DELETE /api/evidences/:id`), impidiendo que un aprendiz elimine evidencias ya aprobadas. |

#### Módulo F · Dashboard analítico, búsqueda, IA y auditoría
| ID | Requisito específico |
|---|---|
| **RF-30** | **Dashboard analítico dinámico:** La pantalla de inicio debe mostrar tarjetas métricas, un gráfico SVG de anillo con la distribución de tareas por estado, avance de proyectos, próximas entregas y filtro por equipo en vivo. |
| **RF-31** | **Sincronización en vivo y estado de base de datos:** La barra superior debe ofrecer un botón de sincronización manual, recarga automática al recuperar foco de ventana y un indicador del motor PostgreSQL conectado (`dbInfo`). |
| **RF-32** | **Búsqueda global con atajo `Ctrl+K`:** El usuario debe poder abrir un modal de búsqueda rápida mediante botón o teclado (`Ctrl+K` / `Cmd+K`) para navegar directamente a proyectos, tareas, equipos o entregables. |
| **RF-33** | **Generación asistida por IA contextual:** `POST /api/ai` debe generar historias de usuario (con estructura *Como / Quiero / Para* y criterios de aceptación) y resúmenes de avance por rango de fechas usando hechos reales de la base de datos (vía OpenAI, Gemini o plantilla enriquecida local). |
| **RF-34** | **Edición, copia, bitácora y conversión de borradores IA:** El usuario debe poder editar el texto generado, copiarlo al portapapeles, guardarlo junto con su prompt y modelo (`POST /api/ai/drafts`), eliminarlo (`DELETE /api/ai/drafts/:id`) o convertir una historia directamente en tarea del Kanban. |
| **RF-35** | **Bitácora de auditoría y filtrado de actividad:** Toda operación sobre proyectos, tareas, comentarios, entregables, evidencias y revisiones debe insertarse en `activity` y poder filtrarse en el Dashboard por categoría (*Todo*, *Tareas*, *Evidencias*, *Revisiones*). |

---

### 4.2 Requisitos no funcionales (`RNF-01` a `RNF-08`)

| ID | Categoría | Criterio de calidad |
|---|---|---|
| **RNF-01** | Seguridad | Contraseñas cifradas con `scrypt` + sal aleatoria de 16 bytes; tokens de sesión con SHA-256; protección CSRF por verificación de origen (`Origin`). |
| **RNF-02** | Autorización | Aislamiento estricto por pertenencia al equipo en todas las consultas SQL (`accessibleProjects` / `requireProject`). |
| **RNF-03** | Persistencia | Motor PostgreSQL (`pg` externo o `@electric-sql/pglite` embebido) con transacciones ACID en operaciones multi-tabla. |
| **RNF-04** | Usabilidad | Diseño responsivo para escritorio, tablet y móvil (<= 390 px sin desbordamiento horizontal), accesible por teclado y lectores de pantalla. |
| **RNF-05** | Rendimiento | Respuesta de API local < 200 ms y compilación optimizada con Vite (`dist/`). |
| **RNF-06** | Integridad | Validación estricta de longitudes, fechas ISO, URLs HTTPS y manejo centralizado de errores HTTP (`400`, `401`, `403`, `404`, `409`, `413`, `502`). |
| **RNF-07** | Prevención XSS | Vista previa de archivos (`?inline=1`) restringida a texto plano, PDF e imágenes raster, evitando ejecución inline de HTML/SVG en el mismo origen. |
| **RNF-08** | Mantenibilidad | Separación modular entre rutas API (`server/`), vistas (`src/`) y scripts CLI de base de datos (`scripts/setup-db.mjs`). |

---

## 5. Historias de Usuario (`HU-01` a `HU-32`) y Casos de Uso (`CU-01` a `CU-32`)

Cada Historia de Usuario especifica su **Caso de Uso asociado (`CU`)**, **Actor**, **Precondición**, **Flujo principal**, **Flujo alternativo / excepción** y **Criterios de aceptación** verificables sobre la aplicación real.

### 5.1 Autenticación, Dashboard y Búsqueda (`HU-01` a `HU-06`)

| HU / CU | Historia de Usuario | Caso de Uso (CU) · Flujos | Criterios de Aceptación |
|---|---|---|---|
| **HU-01**<br>**CU-01** | **Como** usuario registrado, **quiero** iniciar sesión con correo y contraseña **para** acceder a mis proyectos según mi rol. | **CU-01: Autenticar usuario**<br>• *Actor:* Instructor / Aprendiz.<br>• *Precondición:* Cuenta existente en `users`.<br>• *Flujo principal:* 1. Ingresa correo y contraseña. 2. Sistema valida hash `scrypt` y crea sesión en `sessions`. 3. Redirige al Dashboard.<br>• *Alternativo:* Credenciales inválidas -> HTTP `401` con mensaje de error; >20 intentos/min -> HTTP `429`. | 1. Cookie `forma_session` se emite como `HttpOnly`.<br>2. La sesión persiste tras recargar la página.<br>3. Credenciales erróneas muestran alerta accesible `role="alert"`. |
| **HU-02**<br>**CU-02** | **Como** usuario autenticado, **quiero** cerrar mi sesión explícitamente **para** proteger mi cuenta en equipos compartidos. | **CU-02: Cerrar sesión**<br>• *Actor:* Instructor / Aprendiz.<br>• *Precondición:* Sesión activa.<br>• *Flujo principal:* 1. Abre menú de perfil. 2. Pulsa *Cerrar sesión*. 3. API borra token en `sessions` y muestra pantalla de login.<br>• *Alternativo:* Fallo de red -> muestra aviso de error sin perder estado. | 1. Al recargar tras cerrar sesión no se reactiva automáticamente ni en `DEMO_MODE`.<br>2. El token anterior queda rechazado por la API (`401`). |
| **HU-03**<br>**CU-03** | **Como** evaluador o aprendiz en entorno demo, **quiero** cambiar rápidamente entre perfil Instructor y Aprendiz **para** probar los permisos de cada rol. | **CU-03: Cambiar rol de demostración**<br>• *Actor:* Usuario en `DEMO_MODE=true`.<br>• *Precondición:* `demo: true` en `/api/session`.<br>• *Flujo principal:* 1. Abre menú de perfil. 2. Pulsa *Entrar como aprendiz/instructor*. 3. Sistema ejecuta `/api/login` y recarga workspace.<br>• *Alternativo:* Con `DEMO_MODE=false` la opción no se renderiza. | 1. El saludo del Dashboard cambia al nombre del nuevo rol.<br>2. Los controles administrativos se ocultan al pasar a aprendiz. |
| **HU-04**<br>**CU-04** | **Como** instructor o aprendiz, **quiero** visualizar métricas y un gráfico de distribución de tareas en el Dashboard **para** conocer el estado global de mis proyectos. | **CU-04: Consultar panel analítico**<br>• *Actor:* Instructor / Aprendiz.<br>• *Precondición:* Sesión iniciada.<br>• *Flujo principal:* 1. Sistema carga `/api/workspace`. 2. Calcula proyectos activos, tareas por estado, porcentaje en anillo SVG y entregas futuras.<br>• *Alternativo:* Sin proyectos -> muestra guía para crear o consultar proyectos. | 1. El porcentaje central del gráfico SVG coincide con `completadas / total`.<br>2. El filtro por equipo recalcula tarjetas, gráfico, entregas y actividad al instante. |
| **HU-05**<br>**CU-05** | **Como** usuario, **quiero** sincronizar manualmente los datos o al volver a la pestaña **para** ver cambios recientes hechos por mis compañeros sin recargar todo el navegador. | **CU-05: Sincronizar workspace con PostgreSQL**<br>• *Actor:* Instructor / Aprendiz.<br>• *Precondición:* Sesión activa.<br>• *Flujo principal:* 1. Pulsa icono *Sincronizar* o enfoca la pestaña. 2. Frontend consulta `/api/workspace`. 3. Actualiza estado y notifica.<br>• *Alternativo:* Error de conexión -> muestra notificación de error. | 1. El botón muestra animación durante la petición.<br>2. El pie de barra lateral muestra el motor PostgreSQL conectado. |
| **HU-06**<br>**CU-06** | **Como** usuario, **quiero** buscar proyectos, tareas, equipos y entregables con `Ctrl+K` **para** navegar rápidamente entre módulos. | **CU-06: Ejecutar búsqueda global**<br>• *Actor:* Instructor / Aprendiz.<br>• *Precondición:* Workspace cargado.<br>• *Flujo principal:* 1. Pulsa `Ctrl+K` o botón *Buscar*. 2. Escribe término. 3. Selecciona coincidencia y navega a la ruta.<br>• *Alternativo:* Sin coincidencias -> muestra "No se encontraron resultados". | 1. Limita a 10 resultados relevantes.<br>2. `Escape` o clic fuera cierra el diálogo limpiando la consulta. |

### 5.2 Equipos y Administración de Cuentas (`HU-07` a `HU-11`)

| HU / CU | Historia de Usuario | Caso de Uso (CU) · Flujos | Criterios de Aceptación |
|---|---|---|---|
| **HU-07**<br>**CU-07** | **Como** instructor, **quiero** registrar cuentas nuevas de aprendices e instructores **para** incorporarlos a los equipos formativos. | **CU-07: Crear cuenta de usuario**<br>• *Actor:* Instructor.<br>• *Precondición:* Rol `instructor`.<br>• *Flujo principal:* 1. Abre *Crear cuenta*. 2. Ingresa nombre, correo, rol y contraseña >=12 caracteres. 3. `POST /api/users` inserta en `users`.<br>• *Alternativo:* Correo duplicado -> HTTP `409`; aprendiz intenta llamar API -> `403`. | 1. La contraseña se almacena hasheada con `scrypt`.<br>2. El nuevo usuario queda disponible de inmediato para añadirse a un equipo. |
| **HU-08**<br>**CU-08** | **Como** instructor, **quiero** consultar el directorio de cuentas y cambiar el rol de un usuario **para** corregir permisos o promover co-instructores. | **CU-08: Gestionar roles en directorio**<br>• *Actor:* Instructor.<br>• *Precondición:* Rol `instructor`.<br>• *Flujo principal:* 1. Abre *Cuentas*. 2. Visualiza usuarios y roles. 3. Pulsa *Pasar a aprendiz / Hacer instructor*. 4. `PATCH /api/users/:id` actualiza BD.<br>• *Alternativo:* Intento de cambiar el propio rol -> HTTP `400`. | 1. El cambio de rol persiste en PostgreSQL.<br>2. El usuario actual no puede quitarse a sí mismo el rol de instructor. |
| **HU-09**<br>**CU-09** | **Como** instructor, **quiero** crear equipos definiendo integrantes y responsabilidades **para** organizar células de 3 a 4 aprendices. | **CU-09: Crear equipo de trabajo**<br>• *Actor:* Instructor.<br>• *Precondición:* Usuarios creados en `users`.<br>• *Flujo principal:* 1. Pulsa *Nuevo equipo*. 2. Define nombre, color y descripción. 3. Añade integrantes y sus roles técnicos. 4. `POST /api/teams` guarda en `teams` y `team_members`.<br>• *Alternativo:* Integrante duplicado -> HTTP `400`. | 1. Cada tarjeta muestra integrantes, roles y KPIs del equipo.<br>2. Al hacer clic en un proyecto del equipo navega a su detalle. |
| **HU-10**<br>**CU-10** | **Como** instructor, **quiero** editar los integrantes o responsabilidades de un equipo **para** reflejar reasignaciones durante el trimestre. | **CU-10: Editar equipo y miembros**<br>• *Actor:* Instructor.<br>• *Precondición:* Equipo existente.<br>• *Flujo principal:* 1. Pulsa *Editar* en la tarjeta del equipo. 2. Modifica datos o quita/agrega miembros. 3. `PATCH /api/teams/:id` actualiza BD.<br>• *Alternativo:* Si un miembro retirado tenía tareas asignadas en proyectos del equipo, `assignee_id` pasa a `NULL`. | 1. Las tareas del miembro retirado quedan como *Sin asignar* sin perder integridad referencial.<br>2. Se actualiza el workspace automáticamente. |
| **HU-11**<br>**CU-11** | **Como** instructor, **quiero** eliminar un equipo que no tenga proyectos asignados **para** mantener limpio el directorio de grupos. | **CU-11: Eliminar equipo**<br>• *Actor:* Instructor.<br>• *Precondición:* Equipo sin proyectos vinculados.<br>• *Flujo principal:* 1. Pulsa icono eliminar en la tarjeta del equipo. 2. Confirma en modal. 3. `DELETE /api/teams/:id` elimina registro.<br>• *Alternativo:* Si existen proyectos vinculados, API retorna HTTP `409`. | 1. El botón eliminar solo se habilita en equipos sin proyectos.<br>2. La API protege la integridad mediante transacción SQL. |

### 5.3 Gestión de Proyectos (`HU-12` a `HU-16`)

| HU / CU | Historia de Usuario | Caso de Uso (CU) · Flujos | Criterios de Aceptación |
|---|---|---|---|
| **HU-12**<br>**CU-12** | **Como** instructor, **quiero** crear un proyecto indicando ficha ADSO, sprint, categoría y equipo **para** iniciar el seguimiento formativo. | **CU-12: Crear proyecto formativo**<br>• *Actor:* Instructor.<br>• *Precondición:* Al menos un equipo existente.<br>• *Flujo principal:* 1. Pulsa *Nuevo proyecto*. 2. Completa formulario. 3. `POST /api/projects` guarda y registra actividad. 4. Navega al detalle.<br>• *Alternativo:* Si no hay equipos, redirige a `/equipos?intent=nuevo`. | 1. El proyecto aparece en el listado y Dashboard.<br>2. Solo el equipo asignado e instructores pueden verlo. |
| **HU-13**<br>**CU-13** | **Como** instructor, **quiero** editar los datos de un proyecto o cambiar su estado directamente **para** reflejar pausas o finalizaciones. | **CU-13: Actualizar proyecto y estado**<br>• *Actor:* Instructor.<br>• *Precondición:* Proyecto existente.<br>• *Flujo principal:* 1. En el detalle del proyecto cambia el selector de estado o abre *Editar proyecto*. 2. `PATCH /api/projects/:id` actualiza y registra actividad.<br>• *Alternativo:* Cambio de equipo limpia responsables de tareas que no pertenezcan al nuevo equipo. | 1. El nuevo estado (*En curso*, *En pausa*, *Completado*) se refleja en tarjetas y filtros.<br>2. Se registra evento en `activity`. |
| **HU-14**<br>**CU-14** | **Como** instructor, **quiero** eliminar un proyecto obsoleto o de prueba **para** depurar el espacio de trabajo. | **CU-14: Eliminar proyecto**<br>• *Actor:* Instructor.<br>• *Precondición:* Proyecto existente.<br>• *Flujo principal:* 1. Pulsa *Eliminar* en detalle del proyecto. 2. Confirma en el diálogo de advertencia. 3. `DELETE /api/projects/:id` elimina en cascada y vuelve al listado.<br>• *Alternativo:* Aprendiz no visualiza el botón y la API responde `403`. | 1. Elimina tareas, comentarios, entregables, evidencias y borradores asociados.<br>2. Muestra notificación de confirmación. |
| **HU-15**<br>**CU-15** | **Como** usuario, **quiero** filtrar proyectos por estado, categoría, búsqueda y ordenarlos **para** localizar rápidamente los proyectos prioritarios. | **CU-15: Filtrar y ordenar proyectos**<br>• *Actor:* Instructor / Aprendiz.<br>• *Precondición:* Acceso a `/proyectos`.<br>• *Flujo principal:* 1. Selecciona chip de estado, categoría, criterio de orden o texto. 2. La grilla se recalcula en memoria en tiempo real.<br>• *Alternativo:* Sin coincidencias -> muestra estado vacío con sugerencia. | 1. La búsqueda normaliza tildes y mayúsculas.<br>2. Permite ordenar por recientes, fecha límite, avance o nombre. |
| **HU-16**<br>**CU-16** | **Como** integrante o instructor, **quiero** consultar los integrantes y la bitácora propia de un proyecto **para** auditar quién realizó cada cambio. | **CU-16: Consultar actividad e integrantes del proyecto**<br>• *Actor:* Instructor / Miembro del equipo.<br>• *Precondición:* Acceso al proyecto.<br>• *Flujo principal:* 1. Abre proyecto. 2. Visualiza píldoras de integrantes arriba y selecciona pestaña *Actividad*. 3. Lista cronológica de eventos.<br>• *Alternativo:* Proyecto sin movimientos -> muestra mensaje vacío. | 1. Muestra autor, acción y fecha/hora exacta en español (`es-CO`).<br>2. Refleja inmediatamente nuevas tareas, comentarios o revisiones. |

### 5.4 Tablero Kanban, Tareas y Comentarios (`HU-17` a `HU-22`)

| HU / CU | Historia de Usuario | Caso de Uso (CU) · Flujos | Criterios de Aceptación |
|---|---|---|---|
| **HU-17**<br>**CU-17** | **Como** miembro del proyecto o instructor, **quiero** crear tareas asignando prioridad, responsable del equipo y fecha límite **para** planificar el sprint. | **CU-17: Crear tarea en Kanban**<br>• *Actor:* Miembro del equipo / Instructor.<br>• *Precondición:* Proyecto existente.<br>• *Flujo principal:* 1. Pulsa *Nueva tarea*. 2. Completa título, descripción, estado, prioridad, responsable y fecha. 3. `POST /api/tasks` persiste y registra actividad.<br>• *Alternativo:* Responsable fuera del equipo -> HTTP `400`. | 1. La tarjeta aparece inmediatamente en la columna correspondiente.<br>2. El selector de responsables solo lista integrantes del equipo del proyecto. |
| **HU-18**<br>**CU-18** | **Como** miembro o instructor, **quiero** mover tareas entre columnas arrastrando la tarjeta o usando su menú **para** actualizar el flujo de trabajo. | **CU-18: Mover estado de tarea Kanban**<br>• *Actor:* Miembro del equipo / Instructor.<br>• *Precondición:* Tarea existente.<br>• *Flujo principal:* 1. Arrastra tarjeta a otra columna o usa *Opciones -> Mover a*. 2. `PATCH /api/tasks/:id` actualiza estado y `updated_at`. 3. Recalcula `%` de avance.<br>• *Alternativo:* En móvil (<860px) permite cambiar de columna desde el selector superior y mover vía menú. | 1. El cambio persiste tras recargar la página.<br>2. La bitácora registra *"Movió «...» a [Estado]"*. |
| **HU-19**<br>**CU-19** | **Como** aprendiz, **quiero** editar una tarea y registrar un motivo de bloqueo **para** alertar al equipo sobre impedimentos técnicos. | **CU-19: Editar tarea y registrar bloqueo**<br>• *Actor:* Miembro del equipo / Instructor.<br>• *Precondición:* Tarea existente.<br>• *Flujo principal:* 1. Clic en título o *Editar tarea*. 2. Actualiza campos o escribe en *Bloqueo (opcional)*. 3. Guarda con `PATCH /api/tasks/:id`.<br>• *Alternativo:* Al limpiar el campo de bloqueo desaparece la etiqueta roja de la tarjeta. | 1. La tarjeta muestra insignia *Bloqueada* con el detalle en tooltip.<br>2. Las tareas bloqueadas también alimentan al Asistente IA. |
| **HU-20**<br>**CU-20** | **Como** miembro del equipo o instructor, **quiero** eliminar una tarea duplicada o descartada **para** mantener el backlog depurado. | **CU-20: Eliminar tarea**<br>• *Actor:* Miembro del equipo / Instructor.<br>• *Precondición:* Tarea existente.<br>• *Flujo principal:* 1. Selecciona *Eliminar* en el menú de tarjeta o en el modal de edición. 2. Confirma acción. 3. `DELETE /api/tasks/:id` elimina y registra actividad.<br>• *Alternativo:* Usuario externo al proyecto -> HTTP `404`. | 1. Requiere confirmación explícita antes de borrar.<br>2. Recalcula contadores de columna y progreso del proyecto. |
| **HU-21**<br>**CU-21** | **Como** aprendiz o instructor, **quiero** comentar avances técnicos dentro de una tarea **para** mantener la conversación ligada a la actividad. | **CU-21: Comentar en una tarea**<br>• *Actor:* Miembro del equipo / Instructor.<br>• *Precondición:* Tarea existente.<br>• *Flujo principal:* 1. Abre modal de tarea. 2. Escribe comentario y pulsa *Enviar*. 3. `POST /api/tasks/:id/comments` guarda en PostgreSQL y actualiza hilo.<br>• *Alternativo:* Comentario vacío -> botón deshabilitado. | 1. La tarjeta muestra el contador actualizado de comentarios.<br>2. Registra evento en `activity` del proyecto. |
| **HU-22**<br>**CU-22** | **Como** usuario, **quiero** filtrar el tablero por prioridad, responsable o tareas bloqueadas **para** enfocarme en los cuellos de botella. | **CU-22: Filtrar tablero Kanban**<br>• *Actor:* Instructor / Aprendiz.<br>• *Precondición:* Acceso a `/tareas` o pestaña de tareas.<br>• *Flujo principal:* 1. Selecciona prioridad, responsable o botón *Bloqueadas*. 2. Las cuatro columnas muestran solo las tarjetas coincidentes y actualizan sus contadores.<br>• *Alternativo:* Tarjetas con `dueDate < hoy` y no completadas muestran insignia *Vencida*. | 1. Los filtros se combinan con la búsqueda por texto.<br>2. Los contadores por columna reflejan la cantidad filtrada. |

### 5.5 Entregables y Evidencias (`HU-23` a `HU-28`)

| HU / CU | Historia de Usuario | Caso de Uso (CU) · Flujos | Criterios de Aceptación |
|---|---|---|---|
| **HU-23**<br>**CU-23** | **Como** instructor, **quiero** crear, editar y eliminar entregables con fecha límite **para** definir los hitos de cada sprint. | **CU-23: Gestionar entregables**<br>• *Actor:* Instructor.<br>• *Precondición:* Proyecto existente.<br>• *Flujo principal:* 1. Pulsa *Nuevo entregable*, *Editar* o *Eliminar*. 2. Envía a `/api/deliverables`. 3. Actualiza lista y *Próximas entregas*.<br>• *Alternativo:* Aprendiz no ve botones de edición/creación y la API devuelve `403`. | 1. Los entregables futuros aparecen ordenados en el Dashboard.<br>2. Al eliminar un entregable se eliminan sus evidencias asociadas. |
| **HU-24**<br>**CU-24** | **Como** aprendiz, **quiero** subir archivos de evidencia (documentos, SQL, código, imágenes, PDF) **para** entregar el producto del sprint. | **CU-24: Subir archivo de evidencia**<br>• *Actor:* Miembro del equipo / Instructor.<br>• *Precondición:* Entregable existente.<br>• *Flujo principal:* 1. Pulsa *Subir evidencia*. 2. Elige proyecto, entregable, título y archivo <=10 MB. 3. `POST /api/evidences` almacena `bytea` en PostgreSQL.<br>• *Alternativo:* Archivo >10 MB -> HTTP `413` con mensaje claro. | 1. Estado inicial de la evidencia es `submitted` (*En revisión*).<br>2. Se registra la subida en `activity`. |
| **HU-25**<br>**CU-25** | **Como** aprendiz, **quiero** adjuntar un enlace HTTPS de GitHub como evidencia **para** entregar repositorios o pull requests. | **CU-25: Registrar enlace de GitHub**<br>• *Actor:* Miembro del equipo / Instructor.<br>• *Precondición:* Entregable existente.<br>• *Flujo principal:* 1. Selecciona tipo *Enlace de GitHub*. 2. Pega URL `https://...`. 3. `POST /api/evidences` valida URL y guarda.<br>• *Alternativo:* URL `http://`, malformada o con usuario/contraseña -> HTTP `400`. | 1. Muestra botón *Abrir enlace* con `rel="noreferrer"` y `target="_blank"`.<br>2. La restricción SQL garantiza enlace o archivo, nunca ambos. |
| **HU-26**<br>**CU-26** | **Como** instructor, **quiero** aprobar o solicitar cambios sobre una evidencia dejando observaciones **para** evaluar formalmente al equipo. | **CU-26: Revisar evidencia**<br>• *Actor:* Instructor.<br>• *Precondición:* Evidencia registrada.<br>• *Flujo principal:* 1. Pulsa *Revisar*. 2. Elige *Aprobar* o *Solicitar cambios* y escribe observación. 3. `PATCH /api/evidences/:id/review` actualiza estado e inserta en `evidence_reviews`.<br>• *Alternativo:* Solicitar cambios sin nota -> validación obligatoria impide envío. | 1. El historial desplegable muestra todas las revisiones previas con revisor y fecha.<br>2. Un aprendiz que intente revisar vía API recibe `403`. |
| **HU-27**<br>**CU-27** | **Como** usuario autorizado, **quiero** previsualizar en línea o descargar un archivo de evidencia **para** revisarlo ágilmente sin exponer archivos a terceros. | **CU-27: Previsualizar y descargar evidencia**<br>• *Actor:* Miembro del equipo / Instructor.<br>• *Precondición:* Evidencia con archivo binario.<br>• *Flujo principal:* 1. Pulsa *Ver* (abre modal con `/api/evidences/:id/file?inline=1`) o *Descargar*. 2. API valida pertenencia y entrega binario.<br>• *Alternativo:* Usuario externo al equipo -> HTTP `404`. | 1. Previsualiza texto/SQL/Markdown/JSON, imágenes raster y PDF.<br>2. Nunca ejecuta HTML/SVG en el mismo origen. |
| **HU-28**<br>**CU-28** | **Como** aprendiz o instructor, **quiero** eliminar una evidencia errónea (si no ha sido aprobada) o filtrar evidencias por estado **para** corregir entregas y agilizar revisiones. | **CU-28: Filtrar y eliminar evidencias**<br>• *Actor:* Autor (no aprobada) / Instructor.<br>• *Precondición:* Evidencia existente.<br>• *Flujo principal:* 1. Filtra por *En revisión*, *Aprobadas* o *Requiere cambios*. 2. Si aplica, pulsa eliminar y confirma en modal (`DELETE /api/evidences/:id`).<br>• *Alternativo:* Aprendiz intenta borrar evidencia aprobada o de otro proyecto -> HTTP `403`/`404`. | 1. El botón eliminar no aparece para aprendices en evidencias aprobadas.<br>2. Cada eliminación queda auditada en `activity`. |

### 5.6 Asistente IA y Bitácora (`HU-29` a `HU-32`)

| HU / CU | Historia de Usuario | Caso de Uso (CU) · Flujos | Criterios de Aceptación |
|---|---|---|---|
| **HU-29**<br>**CU-29** | **Como** aprendiz o instructor, **quiero** generar borradores de historias de usuario con IA usando el contexto del proyecto **para** redactar criterios de aceptación consistentes. | **CU-29: Generar historia de usuario con IA**<br>• *Actor:* Miembro del equipo / Instructor.<br>• *Precondición:* Proyecto existente.<br>• *Flujo principal:* 1. Elige proyecto y tipo *Historia de usuario*. 2. Escribe contexto adicional. 3. `POST /api/ai` consulta equipo/backlog y genera borrador editable.<br>• *Alternativo:* Sin API externa configurada usa plantilla contextual enriquecida; fallo de proveedor -> HTTP `502`. | 1. El resultado incluye estructura *Como / Quiero / Para* y criterios numerados.<br>2. Muestra contexto conectado (tareas, bloqueos, entregables). |
| **HU-30**<br>**CU-30** | **Como** instructor o aprendiz, **quiero** generar resúmenes de avance por rango de fechas basados en hechos reales **para** preparar entregas y sustentaciones. | **CU-30: Generar resumen de avance**<br>• *Actor:* Miembro del equipo / Instructor.<br>• *Precondición:* Proyecto existente.<br>• *Flujo principal:* 1. Selecciona *Resumen de avance* y fechas *Desde / Hasta*. 2. `POST /api/ai` consulta tareas completadas, evidencias, bloqueos y próximas entregas en SQL.<br>• *Alternativo:* Rango inválido o >366 días -> HTTP `400`. | 1. Usa únicamente hechos registrados en PostgreSQL (nunca inventa datos).<br>2. Indica explícitamente cuando una categoría está vacía. |
| **HU-31**<br>**CU-31** | **Como** usuario, **quiero** editar, copiar, guardar con su prompt o eliminar borradores generados por IA **para** mantener trazabilidad y control humano. | **CU-31: Administrar borradores IA**<br>• *Actor:* Miembro del equipo / Instructor.<br>• *Precondición:* Borrador generado.<br>• *Flujo principal:* 1. Edita el texto en el área editable. 2. Pulsa *Copiar* o *Guardar borrador* (`POST /api/ai/drafts`). 3. Puede recargarlo o eliminarlo (`DELETE /api/ai/drafts/:id`).<br>• *Alternativo:* Texto vacío -> botones deshabilitados. | 1. Guarda el texto editado junto con `prompt` y `model` en `ai_drafts`.<br>2. Solo el autor o un instructor pueden eliminar un borrador guardado. |
| **HU-32**<br>**CU-32** | **Como** aprendiz o instructor, **quiero** convertir una historia de usuario del asistente directamente en una tarea del Kanban **para** pasar del análisis a la ejecución en un clic. | **CU-32: Convertir historia IA en tarea**<br>• *Actor:* Miembro del equipo / Instructor.<br>• *Precondición:* Borrador tipo `story` con texto.<br>• *Flujo principal:* 1. Pulsa *Convertir en tarea*. 2. Revisa título y descripción precargada. 3. `POST /api/tasks` crea la tarjeta en columna *Pendiente*.<br>• *Alternativo:* Cancelar cierra el diálogo conservando el borrador intacto. | 1. La nueva tarea aparece en el tablero Kanban del proyecto.<br>2. Registra el evento de creación en `activity`. |

### 5.7 Matriz de Trazabilidad (`RF ↔ HU ↔ CU`)

| Módulo | Requisitos Funcionales | Historias de Usuario | Casos de Uso |
|---|---|---|---|
| **Autenticación, Dashboard y Búsqueda** | `RF-01` – `RF-05`, `RF-30` – `RF-32`, `RF-35` | `HU-01` – `HU-06` | `CU-01` – `CU-06` |
| **Equipos y Cuentas** | `RF-06` – `RF-11` | `HU-07` – `HU-11` | `CU-07` – `CU-11` |
| **Proyectos Formativos** | `RF-12` – `RF-16` | `HU-12` – `HU-16` | `CU-12` – `CU-16` |
| **Kanban de Tareas y Comentarios** | `RF-17` – `RF-23` | `HU-17` – `HU-22` | `CU-17` – `CU-22` |
| **Entregables y Evidencias** | `RF-24` – `RF-29` | `HU-23` – `HU-28` | `CU-23` – `CU-28` |
| **Asistente IA y Trazabilidad** | `RF-33` – `RF-34` | `HU-29` – `HU-32` | `CU-29` – `CU-32` |

---

## 6. Cronograma de cuatro semanas (Scrum simplificado)

| Semana / Sprint | Actividades ejecutadas | Entregable verificable |
|---|---|---|
| **Semana 1 · Sprint 1**<br>*Análisis y diseño* | - Definición del problema, alcance, 35 RF, 8 RNF, 32 HU y 32 CU.<br>- Diseño del modelo Entidad-Relación (14 tablas en PostgreSQL).<br>- Prototipado propio de módulos principales (Dashboard, Kanban, Equipos, Evidencias, Asistente IA) y backlog priorizado por sprint. | Documento de requisitos (SRS), backlog priorizado y prototipos de interfaz. |
| **Semana 2 · Sprint 2**<br>*Desarrollo del backend* | - Implementación de esquema SQL (`server/schema.sql`) y semillas ADSO (`server/seed.js`).<br>- Autenticación con sesiones `HttpOnly` y control de acceso por equipo.<br>- Endpoints REST CRUD completos para equipos, proyectos, tareas, comentarios, entregables, evidencias y asistente IA. | Backend funcional en Express 5 + PostgreSQL y endpoints documentados. |
| **Semana 3 · Sprint 3**<br>*Desarrollo del frontend* | - Construcción de vistas React en `src/App.jsx` y `src/modules.jsx`.<br>- Dashboard dinámico con gráfico SVG, filtros, sincronización en vivo y vista de actividad.<br>- Integración completa con API REST, carga multipart de archivos y previsualizador. | Aplicación web integrada y responsiva conectada a PostgreSQL. |
| **Semana 4 · Sprint 4**<br>*Pruebas y despliegue* | - Pruebas funcionales, de seguridad/roles, API y responsive en Playwright (`tests/workspace.spec.js`).<br>- Corrección de errores y compilación de producción (`vite build`).<br>- Documentación técnica completa, bitácora de prompts y preparación de sustentación. | MVP funcionando con base de datos real, suite de pruebas verde y documentación completa. |

---

## 7. Rúbrica de evaluación (100 puntos)

| Criterio del instructor | Puntos | Evidencia concreta en el proyecto **Forma** |
|---|---|---|
| Análisis de requisitos e historias de usuario | **10** | Sección 4 y 5 de este documento (`35 RF`, `8 RNF`, `32 HU` con `32 CU`) + backlog priorizado en `docs/fuentes-markdown/05-prototipo-backlog-y-evidencias.md`. |
| Diseño de arquitectura y base de datos | **15** | `server/schema.sql`, `database/schema_and_seed.sql` y diagramas ER/UML en `docs/fuentes-markdown/02-arquitectura-bd-y-uml.md`. |
| Desarrollo del backend | **15** | API REST modular en `server/` (`index.js`, `auth.js`, `projects.js`, `evidences.js`, `ai.js`, `workspace.js`, `docs.js`). |
| Desarrollo del frontend | **15** | SPA React 19 en `src/` con Dashboard analítico, Kanban drag-and-drop, Equipos, Evidencias y Asistente IA. |
| Integración y funcionamiento | **15** | Persistencia real en PostgreSQL (`pg` / PGlite), subida/descarga binaria `bytea`, sincronización en vivo. |
| Pruebas de software y calidad | **15** | Suite automatizada E2E + API en `tests/workspace.spec.js` y `tests/api.test.mjs`. |
| Uso responsable y documentado de IA | **5** | `docs/fuentes-markdown/04-uso-ia-y-bitacora-prompts.md` y registro de prompts en `ai_drafts`. |
| Sustentación y dominio técnico | **10** | Guía de arquitectura, scripts `db:setup`/`db:reset` y soporte para modificaciones en vivo. |
| **Total** | **100** | |

