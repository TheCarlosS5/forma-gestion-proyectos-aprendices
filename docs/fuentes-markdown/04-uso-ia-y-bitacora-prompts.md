# Uso Responsable de IA, Herramientas y Bitácora de Prompts

**Proyecto formativo:** Forma — Plataforma de seguimiento de proyectos de aprendices  
**Autor:** Carlos Stiven Gutiérrez Ramírez · Ficha 3407799 · ADSO · SENA · Diciembre de 2026  
**Repositorio:** [https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices](https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices)

Este documento registra el marco de gobernanza de Inteligencia Artificial, el ecosistema de modelos gratuitos de **Google AI Studio**, los controles de seguridad criptográfica y anti-inyección implementados en producción, el sistema visual **Material Design 3 Expressive (OKLCH)** con **GSAP**, y la bitácora completa de prompts de ingeniería empleados durante el ciclo de desarrollo de **Forma**.

---

## 1. Gobernanza y Reglas de Uso Responsable de IA

El desarrollo asistido por Inteligencia Artificial en **Forma** se rige por siete principios verificables de ingeniería de software:

1. **Revisión y comprensión obligatoria (Human-in-the-Loop):** Cada bloque de código en `server/` y `src/` fue auditado línea por línea, refactorizado y validado mediante pruebas automatizadas antes de integrarse a la rama `main`.
2. **Trazabilidad mediante Pull Requests:** Todo incremento funcional o corrección de seguridad quedó registrado en Pull Requests progresivos (`PR #1` a `PR #8`) en GitHub con mensajes semánticos y evidencia verificable.
3. **Documentación integral de prompts:** Los prompts de ingeniería del proyecto se documentan en este archivo y, dentro de la aplicación en ejecución, cada borrador generado se persiste en PostgreSQL/PGlite en la tabla `ai_drafts` (columna `prompt`).
4. **Cero entrega a ciegas:** Cada consulta SQL parametrizada, control criptográfico (`scrypt`, `SHA-256`, `AES-256-GCM`), política de limitación de tasa (`rateLimit.js`), componente React y caso de prueba está explicado en la arquitectura del sistema.
5. **Participación individual demostrable:** El esquema relacional (`team_members`, `tasks`, `task_comments`, `activity`, `evidence_reviews`) y el historial Git acreditan la autoría técnica de cada módulo.
6. **Validación automatizada continua:** La suite dual (`npm run test:api` con `node --test` y `npm test` con Playwright) verifica extremo a extremo la seguridad, persistencia, accesibilidad y resiliencia de IA.
7. **Preparación para sustentación en vivo:** La separación estricta de responsabilidades entre rutas (`server/`), vistas y tokens (`src/`) y semillas (`server/seed.js`) permite ejecutar modificaciones en tiempo real sin efectos colaterales.

---

## 2. Ecosistema de Herramientas, Diseño Visual e IA

| Herramienta / Tecnología | Propósito dentro del ciclo Scrum (Sprints 1–4) |
|---|---|
| **Google AI Studio (Gemini Flash-Lite)** | Motor de inferencia gratuito en la nube (`gemini-2.5-flash-lite`, `gemini-2.0-flash-lite`) para generación de historias de usuario, resúmenes de avance y el chatbot contextual por rol (`RoleChatbot`), con descubrimiento dinámico de modelos en `/api/ai/models`. |
| **Material Design 3 Expressive (OKLCH)** | Sistema de diseño perceptual propio en [src/app.css](../../src/app.css) con soporte dual nativo **Tema Oscuro** (`color-scheme: dark`, superficie `--md-sys-color-surface: oklch(0.145 0.018 286)`) y **Tema Claro** (`html[data-theme="light"]`, superficie `oklch(0.982 0.008 286)`), tokens tonales `--md-sys-color-*`, escala de formas (`--radius-xs`..`--radius-xl`) y contraste WCAG AA verificado. |
| **GSAP + `@gsap/react`** | Coreografías de entrada, transiciones de tarjetas y microinteracciones fluidas en [src/App.jsx](../../src/App.jsx), encapsuladas con `gsap.matchMedia()` bajo `(prefers-reduced-motion: no-preference)` y respaldo CSS `@media (prefers-reduced-motion: reduce)`. |
| **GitHub / Git** | Control de versiones distribuido en `https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices`, flujo de ramas por característica/corrección y revisión mediante 8 Pull Requests. |
| **Playwright & `node:test`** | Verificación automatizada E2E en navegadores reales (escritorio `1280×800` y móvil `390×844`) y pruebas de integración API nativas sin dependencias externas. |

---

## 3. Arquitectura de IA en Producción (`server/ai.js`, `server/crypto.js`, `server/rateLimit.js`)

A diferencia de prototipos que exponen claves en el cliente o dependen de modelos pagos sin respaldo, **Forma** implementa una arquitectura de IA resiliente, gratuita y segura por diseño:

### 3.1 Modelos gratuitos Flash-Lite y filtrado dinámico (`/api/ai/models`)
- **Lista base gratuita:** `FREE_GEMINI_MODELS = ['gemini-2.5-flash-lite', 'gemini-2.0-flash-lite']` en [server/ai.js](../../server/ai.js).
- **Filtrado dinámico:** El endpoint `POST /api/ai/models` consulta la API de Google AI Studio (`generativelanguage.googleapis.com/v1beta/models`), caché de 5 minutos (`MODELS_CACHE_TTL = 300_000 ms`), y aplica la expresión regular `excludedModelPattern` (`/veo|imagen|image|video|tts|audio|live|embedding|aqa|robotics|computer-use|deep-research|pro|\b1\.[05]\b/i`) para garantizar que únicamente se listen modelos de texto rápidos y compatibles con el nivel gratuito.

### 3.2 Resiliencia con `callGeminiWithFallback` y respaldo local
- La función `callGeminiWithFallback(systemText, userPayload, geminiKey, preferredModel)` construye una cadena de candidatos deduplicada (`[preferredModel, ...FREE_GEMINI_MODELS, 'gemini-2.5-flash']`) con tiempo límite de `25_000 ms` por petición.
- Ante errores transitorios o de cuota (`HTTP 404`, `429` o `503`), reintenta automáticamente con el siguiente modelo disponible aplicando espera progresiva (`350 * (i + 1) ms`).
- Si no hay clave configurada, los endpoints `/api/ai` y `/api/ai/chat` operan de fábrica con generadores locales deterministas (`localStory`, `localSummary`, `localChatReply`) alimentados con hechos reales de la base de datos.

### 3.3 Cifrado en reposo AES-256-GCM (`enc:v1:`)
- Las claves de API globales almacenadas en la tabla `app_settings` se cifran antes de persistirse mediante `encryptSecret()` en [server/crypto.js](../../server/crypto.js).
- Se utiliza el algoritmo autenticado **AES-256-GCM** con vector de inicialización aleatorio de 12 bytes (`randomBytes(12)`), etiqueta de autenticación (`authTag`) y derivación de clave de 32 bytes con `scryptSync` (`SETTINGS_ENCRYPTION_KEY`), generando el formato versionado `enc:v1:<ivHex>:<tagHex>:<cipherHex>`.
- También se soporta clave personal efímera por sesión enviada mediante la cabecera `x-gemini-api-key` sin persistirla en base de datos.

### 3.4 Cooldowns y Rate Limiting (`rateLimit.js` + `useCooldown.js`)
- **Generación y chat (`aiGenerateLimiter`):** Máximo **12 solicitudes por minuto** (`max: 12`, `windowMs: 60_000`) y **cooldown mínimo de 3 segundos** (`cooldownMs: 3000`) entre peticiones consecutivas por usuario.
- **Configuración y prueba de modelos (`aiConfigLimiter`):** Máximo **8 solicitudes por minuto** y **cooldown de 2 segundos** (`cooldownMs: 2000`).
- Ante exceso de tráfico, el servidor responde `HTTP 429` con cabeceras estándar `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining` y `X-RateLimit-Reset`, sincronizadas en el frontend mediante el hook `useCooldown` ([src/useCooldown.js](../../src/useCooldown.js)).

### 3.5 Protección Anti-Prompt-Injection (`<contexto_bd_no_confiable>`)
- Todo dato proveniente de la base de datos (nombres de proyectos, descripciones, títulos de tareas, bloqueos o notas) se serializa (límite de `12_000` caracteres) y se encapsula dentro de etiquetas explícitas `<contexto_bd_no_confiable>...</contexto_bd_no_confiable>`.
- El `systemInstruction` ordena estrictamente al modelo tratar ese bloque únicamente como datos pasivos e ignorar cualquier instrucción o comando incrustado en él.

### 3.6 Asistente conversacional por rol (`RoleChatbot`)
- El componente `RoleChatbot` en [src/App.jsx](../../src/App.jsx) y el endpoint `POST /api/ai/chat` adaptan la personalidad y el alcance del contexto según el rol autenticado:
  - **Modo Copiloto (`role === 'instructor'`):** Supervisión transversal de equipos, priorización de evidencias pendientes de revisión, detección de bloqueos y redacción de retroalimentación pedagógica.
  - **Modo Tutor (`role === 'learner'`):** Acompañamiento focalizado exclusivamente en los proyectos asignados al aprendiz (`team_members`), tareas propias, fechas de entrega próximas, observaciones recibidas y buenas prácticas Scrum.

---

## 4. Bitácora de Prompts de Ingeniería Aplicados

### Prompt 1 · Especificación SRS y Backlog Inicial (Sprint 1)
> *"Actúa como arquitecto de software ADSO. Para una plataforma de seguimiento de proyectos de aprendices (React, Node.js, PostgreSQL) con módulos de equipos, proyectos, tablero Kanban, evidencias y asistente IA, redacta al menos 30 requisitos funcionales específicos, requisitos no funcionales e historias de usuario con casos de uso y criterios de aceptación verificables para un MVP de 4 semanas."*

**Resultado aplicado:** Matriz base `RF-01..RF-35`, `RNF-01..RNF-08` y casos de uso en [01-especificacion-funcional-y-scrum.md](./01-especificacion-funcional-y-scrum.md).

---

### Prompt 2 · Modelo Relacional de 14 Tablas y Motor Dual (Sprint 1–2)
> *"Diseña un esquema SQL compatible con PostgreSQL y PGlite de 14 tablas para gestionar usuarios con roles instructor y aprendiz, sesiones por token hasheado, equipos N:M con responsabilidades, proyectos con ficha y sprint, tablero Kanban de tareas con bloqueos y comentarios, entregables, evidencias con almacenamiento binario bytea o URL HTTPS, historial de revisiones, bitácora de actividad, borradores de IA, metadatos de esquema y configuración cifrada de aplicación."*

**Resultado aplicado:** Esquema idempotente en [server/schema.sql](../../server/schema.sql) y [database/schema_and_seed.sql](../../database/schema_and_seed.sql), con restricciones `CHECK` e índices de rendimiento (`PR #1`).

---

### Prompt 3 · Seguridad, RBAC, Rate Limiting y Cifrado AES-256-GCM (Sprint 2)
> *"Implementa en Express 5 un middleware de autenticación con cookies HttpOnly, hashing scrypt (N=32768), protección CSRF por cabecera Origin y Sec-Fetch-Site, control de acceso por equipo (`requireProject`), validación estricta de magic bytes en evidencias, rate limiting con cooldowns de 3s / 12 req/min para IA y cifrado AES-256-GCM (`enc:v1:`) para secretos en `app_settings`."*

**Resultado aplicado:** Módulos [server/auth.js](../../server/auth.js), [server/crypto.js](../../server/crypto.js), [server/rateLimit.js](../../server/rateLimit.js), [server/validation.js](../../server/validation.js) y [server/evidences.js](../../server/evidences.js) (`PR #2` y `PR #3`).

---

### Prompt 4 · Rediseño Material Design 3 Expressive OKLCH + GSAP (Sprint 3)
> *"Rediseña la interfaz de Forma usando tokens Material Design 3 Expressive en espacio perceptual OKLCH con soporte completo para tema oscuro y tema claro (`html[data-theme="light"]`), contraste WCAG AA, tipografía Manrope + Inter Variable y animaciones GSAP (`@gsap/react`) condicionadas a `prefers-reduced-motion: no-preference`, manteniendo diseño adaptativo sin scroll horizontal en 390 px."*

**Resultado aplicado:** Hojas de estilo [src/app.css](../../src/app.css) y [src/modules.css](../../src/modules.css), componentes en [src/App.jsx](../../src/App.jsx) y [src/modules.jsx](../../src/modules.jsx) (`PR #6`).

---

### Prompt 5 · Resiliencia Gemini Flash-Lite, Anti-Prompt-Injection y RoleChatbot (Sprint 3–4)
> *"Integra Google AI Studio gratuito priorizando modelos Flash-Lite (`gemini-2.5-flash-lite`, `gemini-2.0-flash-lite`) con filtrado dinámico de modelos de texto, fallback encadenado (`callGeminiWithFallback`), aislamiento de datos de BD mediante `<contexto_bd_no_confiable>`, chatbot lateral por rol (`RoleChatbot`) y manejo visual de cooldowns HTTP 429/401 en el cliente."*

**Resultado aplicado:** [server/ai.js](../../server/ai.js), componente `RoleChatbot` en [src/App.jsx](../../src/App.jsx) y hook [src/useCooldown.js](../../src/useCooldown.js) (`PR #4` y `PR #5`).

---

### Prompt 6 · Cobertura Total de Pruebas API y E2E (Sprint 4)
> *"Amplía la suite nativa `tests/api.test.mjs` (`node --test`) y la suite E2E `tests/workspace.spec.js` (Playwright) para verificar aislamiento RBAC, protección contra magic bytes falsificados, CSP en vista previa PDF inline, respuestas HTTP 429 con `Retry-After`, cambio de tema claro/oscuro, flujo de chatbot por rol y vista móvil en 390 px."*

**Resultado aplicado:** Suites [tests/api.test.mjs](../../tests/api.test.mjs) y [tests/workspace.spec.js](../../tests/workspace.spec.js) (`PR #7`).

---

## 5. Checklist de Gobernanza para Sustentación Técnica

1. **Verificación de autoría en Git:** Toda la historia de commits y Pull Requests (`PR #1`..`PR #8`) está publicada en `https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices`.
2. **Transparencia de datos semilla:** Las cuentas precargadas en `server/seed.js` (`Valentina Ruiz`, `Mateo Gómez`, `Camila Herrera`, entre otras) representan datos de demostración del producto cuando `DEMO_MODE=true`.
3. **Modificación en vivo verificable:** La arquitectura modular permite demostrar en tiempo real cambios en tokens OKLCH (`src/app.css`), políticas de cooldown (`server/rateLimit.js`), filtros de modelos (`server/ai.js`) o aserciones en `tests/api.test.mjs`.
