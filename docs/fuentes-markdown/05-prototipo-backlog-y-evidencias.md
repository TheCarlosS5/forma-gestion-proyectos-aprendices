# Prototipo Propio, Backlog Priorizado por Sprint y Evidencias del Equipo

Este documento consolida los entregables de diseño e iteración del **Sprint 1 (Análisis y diseño)** al **Sprint 4 (Pruebas y despliegue)** para el Proyecto #11 (**Forma — Plataforma de seguimiento de proyectos de aprendices**).

---

## 1. Prototipo Propio de Forma (Desktop y Móvil)

El sistema de diseño visual de **Forma** utiliza tema oscuro accesible (`#100e17` fondo base, `#1b1725` paneles, `#c5adff` acento primario, tipografía `Manrope Variable` para títulos y `Inter Variable` para lectura).

### Vistas verificadas de la interfaz propia

| Pantalla / Módulo | Resolución | Evidencia gráfica | Propósito principal |
|---|---|---|---|
| **Dashboard principal** | `1280 x 800` | [01-dashboard.png](../prototipo-capturas/01-dashboard.png) | Métricas en vivo, gráfico SVG de distribución de tareas, avance de proyectos, entregas próximas y actividad filtrable. |
| **Listado de proyectos** | `1280 x 800` | [02-proyectos.png](../prototipo-capturas/02-proyectos.png) | Tarjetas con ficha ADSO, sprint, barra de progreso, filtros por estado/categoría y ordenamiento. |
| **Tablero Kanban** | `1280 x 800` | [03-kanban.png](../prototipo-capturas/03-kanban.png) | Cuatro columnas (*Pendiente*, *En proceso*, *En revisión*, *Completado*) con drag-and-drop, bloqueos, comentarios y filtros. |
| **Gestión de equipos** | `1280 x 800` | [04-equipos.png](../prototipo-capturas/04-equipos.png) | Integrantes, responsabilidades, KPIs reales por equipo y administración de cuentas. |
| **Evidencias (Escritorio)** | `1280 x 800` | [05-evidencias-desktop.png](../prototipo-capturas/05-evidencias-desktop.png) | Entregables por sprint, carga binaria o enlace GitHub, vista previa inline, revisión e historial. |
| **Evidencias (Móvil 390 px)** | `390 x 844` | [06-evidencias-movil-390px.png](../prototipo-capturas/06-evidencias-movil-390px.png) | Diseño adaptativo verificado sin desbordamiento horizontal (`scrollWidth = 390`). |
| **Asistente de IA** | `1280 x 800` | [07-asistente-ia.png](../prototipo-capturas/07-asistente-ia.png) | Generación de historias de usuario y resúmenes con contexto real de PostgreSQL y conversión a tarea. |

---

## 2. Backlog Priorizado por Sprint (Sprints 1 a 4)

| Sprint | IDs HU | Ítem del Product Backlog | Prioridad | Puntos | Estado |
|---|---|---|---|---|---|
| **Sprint 1 · Análisis y diseño** | `HU-01`, `HU-02`, `HU-03` | Especificación SRS (`35 RF`, `8 RNF`, `32 HU/CU`), diseño ER (`13 tablas`), UML y prototipos de interfaz | Alta | 13 | Completado |
| **Sprint 1 · Análisis y diseño** | `HU-07`, `HU-09` | Definición de roles Instructor / Aprendiz y modelo de equipos con responsabilidades | Alta | 8 | Completado |
| **Sprint 2 · Backend y BD** | `HU-01`, `HU-02`, `HU-07`, `HU-08` | Autenticación `scrypt`, sesiones `HttpOnly`, límite de intentos y directorio de cuentas | Alta | 13 | Completado |
| **Sprint 2 · Backend y BD** | `HU-09` – `HU-14` | Esquema PostgreSQL (`schema.sql`), semillas reales ADSO (`seed.js`) y CRUD de equipos y proyectos | Alta | 13 | Completado |
| **Sprint 2 · Backend y BD** | `HU-17` – `HU-26` | API REST de tareas, comentarios, entregables, evidencias `bytea` y revisiones con control de acceso | Alta | 13 | Completado |
| **Sprint 2 · Backend y BD** | `RF-24` – `RF-35` | Documentación OpenAPI 3.0 (`/api/docs`, `/api/openapi.json`) y colección secuencial Postman | Media | 5 | Completado |
| **Sprint 3 · Frontend e integración** | `HU-04`, `HU-05`, `HU-06` | Dashboard analítico SVG, filtro por equipo, sincronización en vivo y búsqueda global `Ctrl+K` | Alta | 13 | Completado |
| **Sprint 3 · Frontend e integración** | `HU-15` – `HU-22` | Tablero Kanban drag-and-drop, filtros multi-criterio, alertas de vencimiento e hilo de comentarios | Alta | 13 | Completado |
| **Sprint 3 · Frontend e integración** | `HU-23` – `HU-28` | Entregables, carga de archivos/enlaces, vista previa segura (`?inline=1`) y flujo de revisión | Alta | 13 | Completado |
| **Sprint 3 · Frontend e integración** | `HU-29` – `HU-32` | Asistente IA contextual, copia, bitácora de prompts y conversión directa de historias a tareas | Media | 8 | Completado |
| **Sprint 4 · Pruebas y despliegue** | `CP-01` – `CP-05`, `API-01` | Suite automatizada Playwright (desktop + móvil `390 px`), pruebas nativas API (`test:api`) y modo producción | Alta | 13 | Completado |
| **Sprint 4 · Pruebas y despliegue** | `RNF-03`, `RNF-04` | Empaquetado Docker, `docker-compose.yml` seguro (`DEMO_MODE=false`) y documentación SRS unificada | Alta | 8 | En validación final de servidor |

---

## 3. Evidencias de Participación del Equipo y Sustentación

> **Nota para la entrega formal:** Los datos de demostración incluidos en `server/seed.js` ilustran el funcionamiento del producto. Para acreditar la autoría académica del equipo ante el instructor, se registran aquí las responsabilidades reales por integrante y el checklist de verificación previo al envío a GitHub y despliegue público.

### Tabla de participación del equipo (Completar con nombres reales antes del push final)

| Integrante del equipo | Rol técnico asignado | Módulos / Archivos bajo su autoría | Evidencia verificable (Commits / Pruebas / Sustentación) |
|---|---|---|---|
| **Integrante 1** | Arquitectura, Base de Datos y Seguridad | `server/schema.sql`, `server/db.js`, `server/auth.js`, `database/` | Script `npm run db:setup`, revisión SQL y modificación en vivo en BD. |
| **Integrante 2** | Backend API REST e Integración IA | `server/index.js`, `server/projects.js`, `server/evidences.js`, `server/ai.js`, `server/docs.js` | Colección Postman, `/api/docs` y modificación en vivo de un endpoint. |
| **Integrante 3** | Frontend React, Kanban y Usabilidad | `src/App.jsx`, `src/modules.jsx`, `src/app.css`, `src/modules.css` | Vistas desktop/móvil `390 px` y modificación en vivo de interfaz. |
| **Integrante 4** *(opcional)* | QA, Pruebas Automatizadas y Documentación | `tests/workspace.spec.js`, `tests/api.test.mjs`, `docs/`, `Dockerfile` | Reporte Playwright + `test:api` y verificación de despliegue. |

### Estado honesto de pendientes de entorno externo (a completar en el equipo del aprendiz)
1. **Repositorio remoto en GitHub:** El repositorio Git local ya está inicializado en la rama `main` con historial de commits limpios; resta ejecutar `git remote add origin <URL_DEL_REPOSITORIO>` y `git push -u origin main`.
2. **Despliegue en servidor público / Docker en vivo:** `docker-compose.yml` está configurado en modo seguro (`DEMO_MODE=false`) y validado con `docker compose config`; resta iniciar Docker Desktop o desplegar en la nube (Render / Railway / VPS) y pegar la **URL pública de entrega** aquí: `URL de despliegue: [Pendiente de publicación en servidor]`.
3. **Clave externa de IA (opcional):** El asistente opera de fábrica con plantilla contextual local basada en PostgreSQL; si se desea probar generación con OpenAI o Google Gemini, basta configurar `AI_API_KEY` o `GEMINI_API_KEY` en `.env`.
