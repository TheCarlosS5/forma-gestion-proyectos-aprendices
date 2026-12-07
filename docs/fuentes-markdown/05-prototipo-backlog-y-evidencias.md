# Prototipo, Backlog Priorizado por Sprint y Evidencias del Proyecto

**Proyecto formativo:** Forma — Plataforma de seguimiento de proyectos de aprendices  
**Autor:** Carlos Stiven Gutiérrez Ramírez · Ficha 3407799 · ADSO · SENA · Diciembre de 2026  
**Repositorio:** [https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices](https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices)

Este documento consolida el sistema de diseño visual, el catálogo de **10 capturas verificadas** de la interfaz, el **Product Backlog** completo de 4 Sprints (`HU-01` a `HU-37`), la trazabilidad de los **8 Pull Requests** en GitHub y el **guion técnico de sustentación de 15 minutos**.

---

## 1. Sistema de Diseño Propio y Catálogo de Capturas (10 Vistas)

La interfaz de **Forma** implementa **Material Design 3 Expressive** en espacio de color perceptual **OKLCH** con soporte dual nativo (**Tema Oscuro** por defecto y **Tema Claro** conmutable desde la barra superior), tipografía `Manrope Variable` para encabezados y `Inter Variable` para lectura, iconografía `Forma Material Symbols` y transiciones **GSAP** respetuosas con `prefers-reduced-motion`.

### Capturas verificadas de la interfaz (Desktop `1280×800` y Móvil `390×844`)

| # | Pantalla / Módulo | Resolución | Evidencia gráfica | Propósito principal |
|---|---|---|---|---|
| **01** | **Dashboard principal (Tema Oscuro)** | `1280 × 800` | [01-dashboard.png](../prototipo-capturas/01-dashboard.png) | Métricas en vivo, gráfico SVG de anillo de distribución de tareas, avance de proyectos, entregas próximas y bitácora filtrable. |
| **02** | **Listado de proyectos** | `1280 × 800` | [02-proyectos.png](../prototipo-capturas/02-proyectos.png) | Tarjetas con ficha ADSO, sprint, barra de progreso calculada en SQL, filtros por estado/categoría y ordenamiento. |
| **03** | **Tablero Kanban** | `1280 × 800` | [03-kanban.png](../prototipo-capturas/03-kanban.png) | Cuatro columnas (*Pendiente*, *En proceso*, *En revisión*, *Completado*) con drag-and-drop, bloqueos, filtros e hilo de comentarios. |
| **04** | **Gestión de equipos y cuentas** | `1280 × 800` | [04-equipos.png](../prototipo-capturas/04-equipos.png) | Integrantes, responsabilidades, KPIs reales por equipo y administración segura de cuentas y roles. |
| **05** | **Evidencias (Escritorio)** | `1280 × 800` | [05-evidencias-desktop.png](../prototipo-capturas/05-evidencias-desktop.png) | Entregables por sprint, carga binaria (`bytea`) o enlace HTTPS GitHub, vista previa inline con CSP e historial de revisiones. |
| **06** | **Evidencias (Móvil `390 px`)** | `390 × 844` | [06-evidencias-movil-390px.png](../prototipo-capturas/06-evidencias-movil-390px.png) | Diseño adaptativo verificado sin desbordamiento horizontal (`scrollWidth <= 390`) y controles táctiles accesibles. |
| **07** | **Asistente de IA contextual** | `1280 × 800` | [07-asistente-ia.png](../prototipo-capturas/07-asistente-ia.png) | Generación de historias de usuario y resúmenes con contexto real de PostgreSQL/PGlite, cooldown visual y conversión a tarea. |
| **08** | **Dashboard (Tema Claro M3 OKLCH)** | `1280 × 800` | [08-dashboard-tema-claro.png](../prototipo-capturas/08-dashboard-tema-claro.png) | Verificación de `html[data-theme="light"]` (`oklch(0.982 0.008 286)`), contraste WCAG AA y persistencia de preferencia visual. |
| **09** | **Chatbot lateral por rol (`RoleChatbot`)** | `1280 × 800` | [09-chatbot-roles.png](../prototipo-capturas/09-chatbot-roles.png) | Panel conversacional adaptativo en modo **Copiloto** (`instructor`) o **Tutor** (`learner`) con historial de sesión y contexto seguro. |
| **10** | **Configuración Google AI Studio** | `1280 × 800` | [10-config-google-ai-studio.png](../prototipo-capturas/10-config-google-ai-studio.png) | Gestión cifrada (`enc:v1:` AES-256-GCM) de API Key gratuita, selector dinámico de modelos Flash-Lite y prueba de latencia `/api/ai/test`. |

---

## 2. Backlog Priorizado por Sprint (`HU-01` a `HU-37`)

| Sprint | IDs HU | Ítem del Product Backlog | Prioridad | Puntos | Estado |
|---|---|---|---|---|---|
| **Sprint 1 · Análisis y diseño** | `HU-01`, `HU-02`, `HU-03` | Especificación SRS (`35 RF`, `8 RNF`), diseño ER (**14 tablas**), diagramas UML y prototipos de interfaz | Alta | 13 | Completado |
| **Sprint 1 · Análisis y diseño** | `HU-07`, `HU-09` | Definición de roles (`instructor` / `learner`) y modelo de equipos N:M con responsabilidades | Alta | 8 | Completado |
| **Sprint 2 · Backend, BD y Seguridad** | `HU-01`, `HU-02`, `HU-07`, `HU-08` | Autenticación `scrypt` (`N=32768`), sesiones `HttpOnly`, protección CSRF `Origin` y directorio de cuentas | Alta | 13 | Completado |
| **Sprint 2 · Backend, BD y Seguridad** | `HU-09` – `HU-14` | Esquema relacional de **14 tablas** (`server/schema.sql`), motor dual PostgreSQL/PGlite, semillas ADSO y CRUD de equipos/proyectos | Alta | 13 | Completado |
| **Sprint 2 · Backend, BD y Seguridad** | `HU-17` – `HU-26` | API REST de tareas, comentarios, entregables, evidencias `bytea` con magic bytes, CSP PDF inline y revisiones | Alta | 13 | Completado |
| **Sprint 2 · Backend, BD y Seguridad** | `HU-33` | Rate limiting por ventana deslizante, cooldowns `3s`/`2s` con `Retry-After` y cifrado AES-256-GCM (`enc:v1:`) en `app_settings` | Alta | 8 | Completado |
| **Sprint 3 · Frontend M3, GSAP e IA** | `HU-04`, `HU-05`, `HU-06` | Dashboard analítico SVG, búsqueda global `Ctrl+K`, rediseño M3 Expressive OKLCH (oscuro/claro) y animaciones GSAP | Alta | 13 | Completado |
| **Sprint 3 · Frontend M3, GSAP e IA** | `HU-15` – `HU-22` | Tablero Kanban drag-and-drop, filtros multi-criterio, alertas de vencimiento e hilo de comentarios | Alta | 13 | Completado |
| **Sprint 3 · Frontend M3, GSAP e IA** | `HU-23` – `HU-28` | Entregables, carga de archivos/enlaces, vista previa segura (`?inline=1`) y flujo de revisión | Alta | 13 | Completado |
| **Sprint 3 · Frontend M3, GSAP e IA** | `HU-29` – `HU-32`, `HU-34`, `HU-35` | Asistente IA con Google AI Studio Flash-Lite (`callGeminiWithFallback`), filtrado `/api/ai/models`, anti-prompt-injection y `RoleChatbot` | Alta | 13 | Completado |
| **Sprint 4 · QA, A11y y Despliegue** | `HU-36`, `HU-37` | Contraste WCAG AA OKLCH, navegación por teclado/ARIA, `prefers-reduced-motion`, cooldowns visuales 429/401 y vista móvil `390 px` | Alta | 8 | Completado |
| **Sprint 4 · QA, A11y y Despliegue** | `CP-01` – `CP-05`, `API-01` | Suite Playwright E2E + suite nativa `tests/api.test.mjs`, empaquetado Docker (`DEMO_MODE=false`), OpenAPI 3.0 y documentación integral | Alta | 13 | Completado |

---

## 3. Autoría Individual y Trazabilidad de Pull Requests (`PR #1` – `PR #8`)

El proyecto fue desarrollado e integrado de forma individual bajo control de versiones estricto en GitHub:

| Autor | Programa y Ficha | Módulos bajo autoría | Repositorio verificable |
|---|---|---|---|
| **Carlos Stiven Gutiérrez Ramírez** | ADSO · Ficha **3407799** · SENA | Arquitectura Full-Stack (`server/`, `src/`, `database/`, `tests/`, `docs/`, `Dockerfile`, `docker-compose.yml`) | [TheCarlosS5/forma-gestion-proyectos-aprendices](https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices) |

### Resumen progresivo de Pull Requests en `main`

| PR | Rama origen | Alcance técnico principal |
|---|---|---|
| **PR #1** | `fix/db-seed-integrity-and-deploy` | Integridad de semillas ADSO, índices SQL de rendimiento, transacciones atómicas y hardening de `Dockerfile` / `docker-compose.yml`. |
| **PR #2** | `feat/rate-limiting-cooldowns-and-security` | Middleware `rateLimit.js` (IP, cuenta, escritura, lectura, carga, IA), cifrado en reposo AES-256-GCM (`crypto.js`) y cabeceras HTTP de seguridad. |
| **PR #3** | `fix/validation-rbac-and-file-security` | Validaciones estrictas (`validation.js`), verificación de magic bytes en archivos subidos, `Content-Security-Policy` en PDF inline y aislamiento RBAC por equipo. |
| **PR #4** | `feat/ai-resilience-fallback-and-guardrails` | Resiliencia con `callGeminiWithFallback` (`gemini-2.5-flash-lite` / `gemini-2.0-flash-lite`), fallback local, anti-prompt-injection (`<contexto_bd_no_confiable>`) y cooldowns. |
| **PR #5** | `feat/frontend-cooldowns-validation-and-ux` | Hook `useCooldown.js`, manejo reactivo de errores `429`/`401`, validación previa en formularios cliente y mejoras de UX en `RoleChatbot`. |
| **PR #6** | `fix/a11y-wcag-contrast-and-responsive` | Auditoría de contraste WCAG AA en tokens OKLCH (oscuro/claro), atributos ARIA, navegación por teclado, `prefers-reduced-motion` y diseño móvil `390 px`. |
| **PR #7** | `test/comprehensive-api-e2e-and-security` | Cobertura completa de seguridad, cooldowns HTTP 429, vista previa PDF inline, tema claro/oscuro y flujos E2E en `tests/api.test.mjs` y `tests/workspace.spec.js`. |
| **PR #8** | `docs/srs-risks-adrs-legal-and-audit` | Consolidación de documentación técnica de grado auditoría (`04-uso-ia-y-bitacora-prompts.md`, `05-prototipo-backlog-y-evidencias.md`, `06-riesgos-gobernanza-legal-y-adrs.md`) y cierre de entrega. |

---

## 4. Guion Técnico de Sustentación (15 Minutos)

| Bloque | Tiempo | Objetivo y demostración en vivo |
|---|---|---|
| **1. Contexto, Arquitectura y BD** | `00:00 – 03:00` | Presentación del problema ADSO, stack React 19 + Express 5 + motor dual PostgreSQL/PGlite (`14 tablas` en `server/schema.sql`) y trazabilidad en GitHub (`PR #1`–`PR #8`). |
| **2. Seguridad y Control de Acceso** | `03:00 – 06:00` | Demostración de login `scrypt`, cookies `HttpOnly`, aislamiento por equipo (`requireProject`), validación de magic bytes en evidencias y cifrado AES-256-GCM (`enc:v1:`) en `server/crypto.js`. |
| **3. Flujo Funcional, M3 OKLCH y GSAP** | `06:00 – 09:30` | Recorrido en vivo: Dashboard SVG, cambio de tema Oscuro/Claro M3 OKLCH, tablero Kanban con drag-and-drop y comentarios, vista previa PDF inline y vista móvil `390 px`. |
| **4. IA Responsable y `RoleChatbot`** | `09:30 – 12:00` | Demostración del Asistente IA con Google AI Studio Flash-Lite (`callGeminiWithFallback`), listado dinámico `/api/ai/models`, `RoleChatbot` (Copiloto/Tutor), cooldowns `3s` (`429`) y delimitación `<contexto_bd_no_confiable>`. |
| **5. QA Automatizado y Cambio en Vivo** | `12:00 – 15:00` | Ejecución en terminal de `npm run test:api` y `npm test` (Playwright), más modificación en vivo verificable (ej. ajuste de token OKLCH o aserción API) y cierre técnico. |
