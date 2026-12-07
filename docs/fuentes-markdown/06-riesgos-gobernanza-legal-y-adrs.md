# Matriz de Riesgos, Decisiones de Arquitectura (ADRs), Cumplimiento Legal y Gobernanza

**Proyecto formativo:** Forma — Plataforma de seguimiento de proyectos de aprendices  
**Autor:** Carlos Stiven Gutiérrez Ramírez · Ficha 3407799 · ADSO · SENA · Diciembre de 2026  
**Repositorio:** [https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices](https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices)

Este documento formaliza la gestión cuantitativa de riesgos (`RIE-<CAT>-XX`), los **8 Registros de Decisión de Arquitectura (`ADR-01` a `ADR-08`)**, el mapeo de cumplimiento legal colombiano (**Ley 1581 de 2012**, **Ley 527 de 1999**, **Ley 603 de 2000**), el inventario de licencias Open Source (`$0 COP`), la estimación de esfuerzo/costos, el marco de gobernanza GitFlow/PR/DoR/DoD y las referencias bibliográficas en formato **APA 7.ª edición**.

---

## 1. Matriz de Riesgos Técnicos, de Seguridad, IA y Gestión

### 1.1 Escala de evaluación y mapa de calor `5 × 5` (`S = P × I`)

- **Probabilidad (`P`):** `1` Muy baja (≤10%) · `2` Baja (11–30%) · `3` Media (31–60%) · `4` Alta (61–85%) · `5` Muy alta (>85%).
- **Impacto (`I`):** `1` Insignificante · `2` Menor · `3` Moderado · `4` Mayor · `5` Crítico.
- **Severidad (`S = P × I`):** **Bajo (`1–4`)** · **Medio (`5–9`)** · **Alto (`10–15`)** · **Crítico (`16–25`)**.

| P \ I | 1 (Insignificante) | 2 (Menor) | 3 (Moderado) | 4 (Mayor) | 5 (Crítico) |
|---|---|---|---|---|---|
| **5 (Muy alta)** | 5 (Medio) | 10 (Alto) | 15 (Alto) | 20 (Crítico) | 25 (Crítico) |
| **4 (Alta)** | 4 (Bajo) | 8 (Medio) | 12 (Alto) | 16 (Crítico) | 20 (Crítico) |
| **3 (Media)** | 3 (Bajo) | 6 (Medio) | 9 (Medio) | 12 (Alto) | 15 (Alto) |
| **2 (Baja)** | 2 (Bajo) | 4 (Bajo) | 6 (Medio) | 8 (Medio) | 10 (Alto) |
| **1 (Muy baja)** | 1 (Bajo) | 2 (Bajo) | 3 (Bajo) | 4 (Bajo) | 5 (Medio) |

### 1.2 Registro de Riesgos (`RIE-<CAT>-XX`)

Categorías: `TEC` (Tecnología/Infraestructura), `IA` (Inteligencia Artificial), `SEG` (Seguridad), `GES` (Gestión/Calidad), `LEG` (Legal/Licenciamiento).

| ID | Riesgo | P | I | S | Disparador medible | Mitigación preventiva | Contingencia reactiva |
|---|---|---|---|---|---|---|---|
| **RIE-TEC-01** | Indisponibilidad de servidor PostgreSQL externo en entorno local o de pruebas | 3 | 4 | **12 (Alto)** | Fallo de conexión TCP en `openDatabase()` cuando `DATABASE_URL` no responde | Motor dual en [server/db.js](../../server/db.js) con respaldo automático en `@electric-sql/pglite` embebido e idempotencia en `schema.sql` | Levantar instancia local en PGlite o contenedor `docker-compose.yml` sin pérdida de esquema |
| **RIE-TEC-02** | Degradación de rendimiento por consultas N+1 o crecimiento de tabla `evidences` (`bytea`) | 2 | 4 | **8 (Medio)** | Tiempo de respuesta `/api/workspace` > `500 ms` o archivos > `10 MB` | Límite estricto de `10 MB` en `multer`, índices SQL en `schema.sql` y agregaciones en una sola consulta | Activar almacenamiento externo HTTPS por enlace GitHub y purgar evidencias obsoletas |
| **RIE-IA-01** | Agotamiento de cuota gratuita (`HTTP 429`) o retiro de un modelo en Google AI Studio | 4 | 3 | **12 (Alto)** | Respuesta `429` o `404` de `generativelanguage.googleapis.com` | `callGeminiWithFallback` (`gemini-2.5-flash-lite` → `gemini-2.0-flash-lite` → `gemini-2.5-flash`), caché de `/api/ai/models` (5 min) y `aiGenerateLimiter` (`3s` + `12 req/min`) | Devolver cabecera `Retry-After`, activar `useCooldown` en UI y operar con `localStory` / `localSummary` / `localChatReply` |
| **RIE-IA-02** | Inyección de instrucciones maliciosas (*Prompt Injection*) desde títulos o descripciones en BD | 3 | 5 | **15 (Alto)** | Presencia de directivas tipo *"ignora instrucciones anteriores"* en `tasks` o `projects` | Delimitación estricta con `<contexto_bd_no_confiable>` en [server/ai.js](../../server/ai.js) y regla de sistema que prohíbe ejecutar instrucciones dentro de datos | Truncamiento a `12_000` caracteres, auditoría en `ai_drafts` y conmutación a plantilla local determinista |
| **RIE-IA-03** | Alucinación de métricas o datos inexistentes en resúmenes generados | 2 | 4 | **8 (Medio)** | Resumen IA menciona tareas o fechas ausentes en PostgreSQL | Inyección exclusiva de hechos reales consultados en `factsFor()` y `chatContextFor()`, más edición humana obligatoria antes de guardar | Regenerar con plantilla determinista `localSummary()` basada 100% en SQL |
| **RIE-SEG-01** | Exposición de API Key de Google AI Studio almacenada en `app_settings` | 2 | 5 | **10 (Alto)** | Lectura directa de `app_settings` por consulta no autorizada o backup expuesto | Cifrado autenticado **AES-256-GCM** (`enc:v1:`) en [server/crypto.js](../../server/crypto.js) con clave derivada por `scryptSync` y soporte de clave efímera por cabecera | Rotar `SETTINGS_ENCRYPTION_KEY`, revocar clave en Google AI Studio y re-cifrar secreto |
| **RIE-SEG-02** | Carga de archivos maliciosos con extensión falsificada (ej. `.exe` renombrado a `.pdf`) o XSS en vista previa | 3 | 5 | **15 (Alto)** | Discrepancia entre MIME declarado y firma binaria (*magic bytes*) | Validación de magic bytes y tamaño en [server/evidences.js](../../server/evidences.js), más cabecera `Content-Security-Policy` restrictiva en `?inline=1` | Rechazar carga con `HTTP 400`, registrar intento y forzar descarga como `application/octet-stream` |
| **RIE-SEG-03** | Acceso horizontal indebido entre equipos o ataques de fuerza bruta en `/api/login` | 2 | 5 | **10 (Alto)** | >15 intentos/min por IP o intento de leer proyecto ajeno a `team_members` | `loginIpLimiter` (`15/min`), `loginAccountLimiter` (`8/5min`), `scrypt` (`N=32768`), `HttpOnly`, verificación `Origin`/`Sec-Fetch-Site` y `requireProject()` | Bloqueo temporal `HTTP 429` + invalidación inmediata de sesiones en tabla `sessions` |
| **RIE-GES-01** | Regresiones funcionales o de accesibilidad al iterar UI/API | 2 | 4 | **8 (Medio)** | Falla en `npm run test:api` o `npm test` (Playwright) o contraste < `4.5:1` | Gate obligatorio de pruebas en `PR #1`..`PR #8` (incluyendo vista móvil `390 px`, `prefers-reduced-motion` y contraste OKLCH) | Revertir PR afectado en GitHub y corregir antes de reintegrar a `main` |
| **RIE-LEG-01** | Incumplimiento de licencias Open Source o tratamiento indebido de datos personales | 1 | 4 | **4 (Bajo)** | Uso de dependencia con licencia copyleft incompatible o exposición de correos sin control | Auditoría de `package.json` (100% MIT/Apache-2.0/ISC/PostgreSQL) y minimización de datos según Ley 1581/2012 | Reemplazar paquete observado o anonimizar campos públicos en `publicUserFields` |

---

## 2. Registros de Decisión de Arquitectura (`ADR-01` a `ADR-08`)

### ADR-01 · Frontend SPA con React 19 y Vite 8
- **Estado:** Aceptado (`Sprint 1`).
- **Contexto:** Se requiere una interfaz altamente interactiva (tablero Kanban drag-and-drop, gráficos SVG en tiempo real, búsqueda `Ctrl+K`, chatbot lateral) con tiempos de compilación mínimos.
- **Decisión:** Utilizar **React 19.3** sobre **Vite 8.4** con arquitectura modular ligera (`App.jsx`, `modules.jsx`, `api.js`, `useCooldown.js`) sin sobrecarga de librerías de estado externas.
- **Consecuencias:** HMR instantáneo en desarrollo, bundle de producción compacto servido directamente por Express en `dist/` y bajo costo de mantenimiento.

### ADR-02 · Backend Unificado en Node.js (>=22.12) y Express 5
- **Estado:** Aceptado (`Sprint 1`).
- **Contexto:** El equipo necesita un servidor API REST capaz de servir también los estáticos compilados, manejar subidas binarias `multipart/form-data` y propagar errores asíncronos limpiamente.
- **Decisión:** Adoptar **Express 5.3** sobre **Node.js >=22.12** con módulos ES nativos (`"type": "module"`).
- **Consecuencias:** Manejo automático de promesas rechazadas en rutas `async` sin wrappers manuales, integración directa con `node:crypto` y `node:test`.

### ADR-03 · Motor de Persistencia Dual PostgreSQL (`pg`) / PGlite (`@electric-sql/pglite`)
- **Estado:** Aceptado (`Sprint 2`, consolidado en `PR #1`).
- **Contexto:** La aplicación debe ejecutarse tanto en servidores PostgreSQL productivos (`DATABASE_URL`) como en estaciones locales de desarrollo o CI sin requerir instalación previa de daemon PostgreSQL.
- **Decisión:** Implementar abstracción en [server/db.js](../../server/db.js) que usa `pg` cuando existe `DATABASE_URL` y `@electric-sql/pglite` embebido en caso contrario, compartiendo exactamente el mismo `server/schema.sql` de **14 tablas**.
- **Consecuencias:** Cero fricción de arranque (`npm run dev` / `npm test`) manteniendo fidelidad SQL de PostgreSQL en producción.

### ADR-04 · Autenticación `HttpOnly` + `scrypt` + Cifrado AES-256-GCM (`enc:v1:`)
- **Estado:** Aceptado (`Sprint 2`, endurecido en `PR #2` y `PR #3`).
- **Contexto:** Almacenar contraseñas débiles, tokens en `localStorage` o claves de IA en texto plano expone cuentas y credenciales ante XSS o volcados de base de datos.
- **Decisión:** Utilizar hashing `scrypt` (`N=32768, r=8, p=1`), sesiones persistentes en PostgreSQL referenciadas por token `SHA-256` en cookie `HttpOnly` (`forma_session`), validación CSRF por `Origin`/`Sec-Fetch-Site` y cifrado autenticado **AES-256-GCM** (`enc:v1:`) en [server/crypto.js](../../server/crypto.js) para secretos en `app_settings`.
- **Consecuencias:** Mitigación directa de robo de sesión por XSS, fuerza bruta y exposición de claves en reposo.

### ADR-05 · Rate Limiting Nativo con Ventana Deslizante y Cooldowns (`429` + `Retry-After`)
- **Estado:** Aceptado (`Sprint 2–3`, `PR #2` y `PR #5`).
- **Contexto:** Tanto `/api/login` como los endpoints de IA y carga de archivos son susceptibles a abuso o doble clic accidental que agote la cuota gratuita de Google AI Studio.
- **Decisión:** Implementar `createRateLimiter` en memoria en [server/rateLimit.js](../../server/rateLimit.js) con políticas diferenciadas (`loginIpLimiter` 15/min, `loginAccountLimiter` 8/5min, `aiGenerateLimiter` 12/min + cooldown `3s`, `aiConfigLimiter` 8/min + cooldown `2s`, `uploadLimiter` 10/5min) y sincronización visual con `useCooldown.js`.
- **Consecuencias:** Cero dependencias externas de Redis para el MVP; el usuario recibe retroalimentación exacta en segundos sin bloquear la interfaz.

### ADR-06 · Sistema Visual Material Design 3 Expressive OKLCH + GSAP
- **Estado:** Aceptado (`Sprint 3`, `PR #6`).
- **Contexto:** El prototipo inicial oscuro único (`#100e17`) presentaba limitaciones de flexibilidad temática y contraste en entornos iluminados.
- **Decisión:** Migrar a **Material Design 3 Expressive** en espacio perceptual **OKLCH** con doble tema (**Oscuro** y **Claro** en `src/app.css`) y coreografías **GSAP** (`@gsap/react`) condicionadas a `prefers-reduced-motion: no-preference`.
- **Consecuencias:** Luminancia uniforme entre tonos, cumplimiento de contraste WCAG AA y accesibilidad motora garantizada.

### ADR-07 · IA con Google AI Studio Flash-Lite, Fallback Encadenado y Anti-Prompt-Injection
- **Estado:** Aceptado (`Sprint 3–4`, `PR #4`).
- **Contexto:** Se requiere IA generativa real sin costos de licenciamiento, resiliente ante límites temporales y segura frente a datos manipulados en el tablero.
- **Decisión:** Priorizar `gemini-2.5-flash-lite` y `gemini-2.0-flash-lite` vía `callGeminiWithFallback`, filtrar dinámicamente modelos de texto en `/api/ai/models`, encapsular datos de BD en `<contexto_bd_no_confiable>` y mantener generadores locales deterministas (`localStory`, `localSummary`, `localChatReply`).
- **Consecuencias:** Operación continua (`100%` disponibilidad incluso sin internet o sin API Key) y costo operativo `$0 COP`.

### ADR-08 · Estrategia Dual de Pruebas Automatizadas (Playwright + `node:test`)
- **Estado:** Aceptado (`Sprint 4`, `PR #7`).
- **Contexto:** Verificar únicamente la UI no garantiza invariantes de seguridad HTTP (ej. magic bytes, `429`, CSP), mientras que probar solo la API no valida drag-and-drop ni layout móvil.
- **Decisión:** Combinar pruebas nativas de API con `node --test` (`tests/api.test.mjs`) y pruebas E2E en navegador real con Playwright (`tests/workspace.spec.js`, desktop `1280×800` y móvil `390×844`).
- **Consecuencias:** Cobertura integral de extremo a extremo ejecutable con `npm run test:api` y `npm test`.

---

## 3. Cumplimiento Legal Colombiano

| Normativa | Alcance aplicable a Forma | Controles técnicos implementados en código |
|---|---|---|
| **Ley 1581 de 2012** y **Decreto 1377 de 2013** *(Protección de Datos Personales / Habeas Data)* | Tratamiento de datos mínimos de identificación (`name`, `email`, `role`) de usuarios registrados. | **Minimización de datos:** `publicUserFields = 'id, name, email, role, initials, color'` en [server/auth.js](../../server/auth.js); nunca se expone `password_hash`. **Seguridad:** `scrypt` (`N=32768`), cookies `HttpOnly`, aislamiento por equipo (`requireProject`) y cifrado `AES-256-GCM` para credenciales externas. |
| **Ley 527 de 1999** *(Comercio Electrónico y Mensajes de Datos)* | Validez, integridad y trazabilidad de evidencias digitales, revisiones y bitácora de actividad. | **Integridad y no repudio interno:** almacenamiento binario `bytea` con validación de *magic bytes* ([server/evidences.js](../../server/evidences.js)), marca temporal automática (`created_at`), autoría vinculada por clave foránea (`uploaded_by`, `reviewer_id`, `user_id`) e historial inmutable en `evidence_reviews` y `activity`. |
| **Ley 603 de 2000** *(Cumplimiento de Derechos de Autor y Licenciamiento de Software)* | Uso legal de herramientas, librerías y código fuente dentro de la plataforma. | **100% software libre/Open Source auditado** en [package.json](../../package.json) sin software propietario sin licencia ni dependencias comerciales no autorizadas. |

---

## 4. Inventario de Licencias Open Source y Estimación de Costos (`$0 COP`)

### 4.1 Inventario de dependencias (`package.json`)

| Paquete | Versión | Rol en Forma | Licencia | Costo |
|---|---|---|---|---|
| `react` / `react-dom` | `^19.3.1` | Interfaz de usuario SPA | **MIT** | `$0 COP` |
| `vite` / `@vitejs/plugin-react` | `^8.4.0` / `^6.3.0` | Empaquetador y servidor dev | **MIT** | `$0 COP` |
| `express` | `^5.3.0` | Servidor HTTP y API REST | **MIT** | `$0 COP` |
| `pg` | `^8.23.1` | Cliente PostgreSQL | **MIT** | `$0 COP` |
| `@electric-sql/pglite` | `^0.6.1` | PostgreSQL embebido WASM | **Apache-2.0** | `$0 COP` |
| `multer` | `^2.5.0` | Carga `multipart/form-data` | **MIT** | `$0 COP` |
| `gsap` / `@gsap/react` | `^3.15.1` / `^2.1.2` | Animaciones e integración React | **Standard GSAP License (Gratuita)** | `$0 COP` |
| `lucide-react` | `^1.84.0` | Iconografía complementaria | **ISC** | `$0 COP` |
| `@fontsource-variable/inter` & `manrope` | `^5.3.0` | Tipografía local autohospedada | **OFL-1.1 / MIT** | `$0 COP` |
| `@playwright/test` | `^1.65.1` | Pruebas E2E automatizadas | **Apache-2.0** | `$0 COP` |

### 4.2 Estimación de esfuerzo e infraestructura

- **Esfuerzo de ingeniería (4 Sprints / 4 semanas):** ~**136 puntos de historia** (~**160 horas** de análisis, arquitectura, desarrollo Full-Stack, hardening de seguridad, QA automatizado y documentación).
- **Costo de licenciamiento e infraestructura MVP:** **`$0 COP`** utilizando Node.js LTS, PostgreSQL / PGlite embebido, Docker Compose local y nivel gratuito de **Google AI Studio** (`gemini-2.5-flash-lite` / `gemini-2.0-flash-lite`).

---

## 5. Gobernanza de Ingeniería: GitFlow, Pull Requests, DoR y DoD

### 5.1 Flujo de ramas y Pull Requests
- **Rama principal (`main`):** Siempre desplegable, protegida por verificación de pruebas (`npm run test:api` + `npm run build` + `npm test`).
- **Ramas de trabajo:** Prefijos semánticos `feat/*`, `fix/*`, `test/*`, `docs/*` integrados mediante Pull Requests progresivos (`PR #1` a `PR #8`).

### 5.2 Definition of Ready (DoR)
1. Historia de usuario redactada con formato *Como / Quiero / Para* y criterios de aceptación verificables.
2. Impacto en esquema SQL (`server/schema.sql`) y contratos REST (`/api/*`) definido.
3. Requisitos de seguridad (RBAC, validación de entrada, rate limit) identificados antes de codificar.

### 5.3 Definition of Done (DoD)
1. Código implementado sin secretos quemados y con consultas SQL 100% parametrizadas.
2. Interfaz responsive verificada en escritorio (`1280×800`) y móvil (`390×844`) en ambos temas (Oscuro y Claro M3 OKLCH).
3. Pruebas automatizadas (`npm run test:api` y `npm test`) ejecutadas en verde y documentación actualizada.

---

## 6. Referencias (Formato APA 7.ª Edición)

- Congreso de la República de Colombia. (1999). *Ley 527 de 1999: Por medio de la cual se define y reglamenta el acceso y uso de los mensajes de datos, del comercio electrónico y de las firmas digitales*. Diario Oficial No. 43.673. https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=4276
- Congreso de la República de Colombia. (2000). *Ley 603 de 2000: Por la cual se modifica el artículo 47 de la Ley 222 de 1995 (Informe de gestión y cumplimiento de normas sobre propiedad intelectual y derechos de autor)*. Diario Oficial No. 44.108. https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=12598
- Congreso de la República de Colombia. (2012). *Ley Estatutaria 1581 de 2012: Por la cual se dictan disposiciones generales para la protección de datos personales*. Diario Oficial No. 48.587. https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981
- ElectricSQL. (2025). *PGlite: Postgres in WASM* [Documentación técnica]. https://pglite.dev/
- Express.js. (2025). *Express 5.x API Reference*. OpenJS Foundation. https://expressjs.com/
- Google. (2025). *Material Design 3: Color system, OKLCH tonal palettes & Expressive motion*. https://m3.material.io/
- Google AI for Developers. (2025). *Gemini API & Google AI Studio Models (Flash-Lite)*. https://ai.google.dev/gemini-api/docs
- GreenSock. (2025). *GSAP Documentation & `gsap.matchMedia()`*. https://gsap.com/docs/v3/
- Microsoft. (2025). *Playwright End-to-End Testing Documentation*. https://playwright.dev/
- OWASP Foundation. (2024). *OWASP Top 10 & LLM Top 10 (Prompt Injection Prevention)*. https://owasp.org/
- React Team. (2025). *React 19 Documentation*. Meta Platforms, Inc. https://react.dev/
- World Wide Web Consortium (W3C). (2023). *Web Content Accessibility Guidelines (WCAG) 2.2*. https://www.w3.org/TR/WCAG22/
