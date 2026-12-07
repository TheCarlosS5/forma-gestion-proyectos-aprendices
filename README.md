# Forma — Plataforma de seguimiento de proyectos de aprendices

**Proyecto #11 (ADSO · SENA):** Plataforma web dinámica para el seguimiento de actividades, equipos, tablero Kanban, entregables, evidencias, chatbot conversacional por rol y generación asistida por Inteligencia Artificial de historias de usuario y resúmenes de avance.

- **Autor:** Carlos Stiven Gutiérrez Ramírez · Ficha 3407799 · Análisis y Desarrollo de Software (ADSO) · SENA · Diciembre de 2026
- **Repositorio oficial:** [https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices](https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices)

## Capacidades principales

- **Gestión integral de proyectos y Kanban:** Equipos de 3 a 4 aprendices, proyectos con ficha ADSO y sprint, tablero Kanban de 4 columnas (*Pendiente*, *En proceso*, *En revisión*, *Completado*) con *drag-and-drop*, bloqueos, prioridades y comentarios colaborativos.
- **Entregables y evidencias binarias:** Carga de archivos hasta 10 MB almacenados como `bytea` en PostgreSQL o enlaces HTTPS de GitHub, con flujo de revisión (`approved` / `changes_requested`), historial de dictámenes y vista previa segura en línea (`?inline=1`).
- **Asistente IA y Chatbot por rol:** Generación de historias de usuario y resúmenes de avance basados en hechos reales de PostgreSQL, más **Chatbot conversacional por rol** (*Copiloto* para el rol coordinador/líder técnico `'instructor'` y *Tutor* para `'learner'`) sobre `POST /api/ai/chat`, compatible con **Google AI Studio (`gemini-2.5-flash-lite`, `gemini-2.0-flash-lite`)**, OpenAI o plantilla contextual local sin costo.
- **Diseño Material Design 3 Expressive (OKLCH):** Interfaz responsiva (`390 px` móvil a escritorio) con tema **claro y oscuro** en espacio perceptual **OKLCH**, tokens tonales M3 y respeto automático de `prefers-reduced-motion`.
- **Seguridad, cifrado y resiliencia:** Autenticación `scrypt` + sesiones `HttpOnly` SHA-256, validación de origen CSRF, cifrado autenticado **AES-256-GCM** (`enc:v1:...`) para claves de IA en `app_settings`, aislamiento anti-prompt-injection (`<contexto_bd_no_confiable>`) y **rate limiting con cooldowns en vivo (`HTTP 429` + `Retry-After`)**.

## Documentación técnica del proyecto

Toda la documentación técnica del proyecto se encuentra indexada y organizada en [docs/00-INDICE-MAESTRO.md](docs/00-INDICE-MAESTRO.md) y [docs/README.md](docs/README.md):

- **Cobertura verificada:** **40 RF** (`RF-01`–`RF-40`), **10 RNF** (`RNF-01`–`RNF-10`), **37 HU** (`HU-01`–`HU-37`) + **2 HU fuera de alcance** (`HU-OOS-01`, `HU-OOS-02`), **37 CU** (`CU-01`–`CU-37`), **14 tablas** SQL, **30 rutas / 34 operaciones** REST, **5 diagramas**, **10 capturas** reales y **7 documentos `.docx`**.
- **Índice Maestro:** [docs/00-INDICE-MAESTRO.md](docs/00-INDICE-MAESTRO.md)
- **Documento Maestro SRS unificado (`.docx`, Arial 12 negro):** [docs/SRS_Forma_Proyecto_11.docx](docs/SRS_Forma_Proyecto_11.docx)
- **Documentos aparte (`.docx`, Arial 12 negro):**
  1. [Plan Scrum (4 semanas) y Criterios de Evaluación Técnica](docs/documentos-aparte/01_Plan_Scrum_y_Rubrica.docx)
  2. [Arquitectura, Modelo ER, UML y PostgreSQL](docs/documentos-aparte/02_Arquitectura_BD_y_UML.docx)
  3. [Diseño de API REST y Plan de Pruebas](docs/documentos-aparte/03_Diseno_API_y_Plan_Pruebas.docx)
  4. [Uso responsable de IA y Bitácora de Prompts](docs/documentos-aparte/04_Bitacora_IA_y_Prompts.docx)
  5. [Prototipo propio, Backlog priorizado y Evidencias](docs/documentos-aparte/05_Prototipo_Backlog_y_Evidencias.docx)
- **Fuentes Markdown, API y SQL:**
  1. [Especificación funcional (40 RF, 10 RNF), 37 Historias de Usuario (+ 2 OOS) con 37 Casos de Uso (CU), Trazabilidad E2E y Scrum](docs/fuentes-markdown/01-especificacion-funcional-y-scrum.md)
  2. [Arquitectura de software, modelo Entidad-Relación (14 tablas), UML y conexión PostgreSQL](docs/fuentes-markdown/02-arquitectura-bd-y-uml.md)
  3. [Diseño de la API REST (30 rutas / 34 operaciones), pruebas con trazabilidad y despliegue](docs/fuentes-markdown/03-api-rest-y-plan-de-pruebas.md)
  4. [Uso responsable de IA, bitácora de prompts y sustentación](docs/fuentes-markdown/04-uso-ia-y-bitacora-prompts.md)
  5. [Prototipo propio de Forma, backlog por sprint y evidencias](docs/fuentes-markdown/05-prototipo-backlog-y-evidencias.md)
  6. [Riesgos, gobernanza legal, seguridad y ADRs (`06-riesgos-gobernanza-legal-y-adrs.md`)](docs/fuentes-markdown/06-riesgos-gobernanza-legal-y-adrs.md)
  7. [Colección Postman](docs/api/Forma_API.postman_collection.json) · [OpenAPI 3.0.3](docs/api/openapi.json) · [Esquema SQL](database/schema_and_seed.sql)

## Ejecutar en local

Requiere **Node.js 22.12 o superior**.

```powershell
npm.cmd ci
npm.cmd run db:setup
npm.cmd run dev
```

Abre [Forma](http://127.0.0.1:5173). La base de datos se inicializa con proyectos reales de prueba ADSO (Fichas `2904112` y `2904115`), equipos, tareas en los cuatro estados Kanban, comentarios, entregables, evidencias con archivos reales en PostgreSQL y borradores de IA.

| Rol técnico (`users.role`) | Correo | Contraseña |
|---|---|---|
| Rol coordinador / líder técnico (`instructor`) | `instructor@forma.demo` | `FormaDemo2026!` |
| Rol coordinador ADSO (`instructor`) | `carlos.mendoza@sena.edu.co` | `FormaDemo2026!` |
| Rol aprendiz (`learner`) | `aprendiz@forma.demo` | `FormaDemo2026!` |
| Rol aprendiz ADSO (`learner`) | `camila.herrera@sena.edu.co` | `FormaDemo2026!` |

## Base de datos real (PostgreSQL 19 / PGlite)

- **Modo inmediato (PGlite embebido):** Si no defines `DATABASE_URL`, Node.js ejecuta **PostgreSQL embebido** con persistencia real en disco dentro de `.data/postgres/`.
- **Servidor PostgreSQL externo (ej. PostgreSQL 19 en Windows):**
  1. Inicia el servicio `postgresql-x64-19` y crea la base de datos `forma` (`CREATE DATABASE forma;`).
  2. Copia `.env.example` a `.env` y configura `DATABASE_URL=postgresql://postgres:TU_CONTRASENA@localhost:5432/forma` y `SEED_ADSO=true`.
  3. Ejecuta `npm.cmd run db:setup` para crear las 14 tablas, cargar los datos de prueba reales y verificar los conteos en consola.
- Para reiniciar los datos de prueba desde cero en cualquier momento:
  ```powershell
  npm.cmd run db:reset
  ```

## Asistente de IA y Chatbot por rol (Google AI Studio gratis o plantilla local)

El asistente genera historias de usuario, resúmenes de avance y respuestas conversacionales por rol utilizando los registros reales de PostgreSQL (tareas completadas, bloqueos activos, entregables y equipo).
- **Sin costo ni clave externa:** Funciona de inmediato con plantilla contextual y asistente local.
- **Con API Key gratuita de Google AI Studio:** Obtén una clave gratis en [Google AI Studio](https://aistudio.google.com/apikey), abre **Asistente IA -> Configurar Google AI Studio**, pégala y haz clic en **Probar conexión** (puede guardarse en el navegador o, con rol `'instructor'`, cifrada con **AES-256-GCM** en PostgreSQL para todo el espacio). Usa modelos Flash-Lite gratuitos (`gemini-2.5-flash-lite`, `gemini-2.0-flash-lite`) con rate limiting y cooldowns en vivo (`HTTP 429` + `Retry-After`). También soporta `GEMINI_API_KEY` o `AI_API_KEY` en `.env`.

## Compilación y despliegue en servidor

### Ejecución local en producción
```powershell
npm.cmd run build
npm.cmd start
```

La compilación optimizada se sirve desde [Forma en el puerto 3001](http://127.0.0.1:3001) y la documentación interactiva de endpoints en [API Docs](http://127.0.0.1:3001/api/docs).

### Despliegue con Docker Compose (Producción segura · Forma + PostgreSQL 17)
```powershell
Copy-Item .env.production.example .env
# Edita .env con contraseñas reales (DEMO_MODE=false) y SETTINGS_ENCRYPTION_KEY
docker compose up -d --build
```

### Despliegue gratuito en Render ($0 · Blueprint 1-clic)
El repositorio incluye [`render.yaml`](render.yaml) configurado en **Plan Free ($0/mes)** con servicio web Docker + PostgreSQL gratuito:
1. Abre el enlace directo de Blueprint: [Desplegar Forma en Render](https://render.com/deploy?repo=https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices).
2. Inicia sesión con tu cuenta de GitHub y haz clic en **Apply** (Render creará automáticamente la base `forma-db` y el servicio web `forma-adso` con `TRUST_PROXY=1`, `SETTINGS_ENCRYPTION_KEY` autogenerada y SSL automático en `server/db.js`).
3. Espera a que termine el build Docker (~2–3 minutos) y abre la URL pública `https://forma-adso.onrender.com` (o la asignada por tu cuenta).
4. *(Opcional)* Si deseas cerrar el modo demostración en producción, cambia `DEMO_MODE=false` en **Environment** de Render y define `ADMIN_EMAIL` y `ADMIN_PASSWORD` (>= 12 caracteres).

## Pruebas automatizadas

```powershell
# Pruebas rápidas de API REST, rate limiting y PostgreSQL (sin navegador)
npm.cmd run test:api

# Pruebas E2E con Playwright (tema OKLCH, PDF, Kanban, evidencias, chatbot IA)
npx.cmd playwright install chromium --only-shell
npm.cmd test
```

Si ya tienes Chromium, Edge o Brave instalado, puedes indicar su ruta con `FORMA_BROWSER_PATH`:

```powershell
$env:FORMA_BROWSER_PATH="$env:LOCALAPPDATA\BraveSoftware\Brave-Browser\Application\brave.exe"
npm.cmd test
```
