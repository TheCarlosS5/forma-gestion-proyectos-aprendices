# Forma — Plataforma de seguimiento de proyectos de aprendices

**Proyecto #11 (ADSO · SENA):** Plataforma web dinámica para el seguimiento de actividades, equipos, tablero Kanban, entregables, evidencias y generación asistida por Inteligencia Artificial de historias de usuario y resúmenes de avance.

## Documentación técnica del proyecto

Toda la documentación solicitada por el instructor se encuentra organizada en [docs/README.md](docs/README.md):

- **Documento Maestro SRS unificado (`.docx`, Arial 12 negro):** [docs/SRS_Forma_Proyecto_11.docx](docs/SRS_Forma_Proyecto_11.docx)
- **Documentos aparte (`.docx`, Arial 12 negro):**
  1. [Plan Scrum (4 semanas) y Rúbrica (100 pts)](docs/documentos-aparte/01_Plan_Scrum_y_Rubrica.docx)
  2. [Arquitectura, Modelo ER, UML y PostgreSQL](docs/documentos-aparte/02_Arquitectura_BD_y_UML.docx)
  3. [Diseño de API REST y Plan de Pruebas](docs/documentos-aparte/03_Diseno_API_y_Plan_Pruebas.docx)
  4. [Uso responsable de IA y Bitácora de Prompts](docs/documentos-aparte/04_Bitacora_IA_y_Prompts.docx)
  5. [Prototipo propio, Backlog priorizado y Evidencias](docs/documentos-aparte/05_Prototipo_Backlog_y_Evidencias.docx)
- **Fuentes Markdown, API y SQL:**
  1. [Especificación funcional (35 RF, 8 RNF), 32 Historias de Usuario con 32 Casos de Uso (CU), Scrum y rúbrica](docs/fuentes-markdown/01-especificacion-funcional-y-scrum.md)
  2. [Arquitectura de software, modelo Entidad-Relación, UML y conexión PostgreSQL](docs/fuentes-markdown/02-arquitectura-bd-y-uml.md)
  3. [Diseño de la API REST, pruebas con trazabilidad y despliegue](docs/fuentes-markdown/03-api-rest-y-plan-de-pruebas.md)
  4. [Uso responsable de IA, bitácora de prompts y sustentación](docs/fuentes-markdown/04-uso-ia-y-bitacora-prompts.md)
  5. [Prototipo propio de Forma, backlog por sprint y evidencias](docs/fuentes-markdown/05-prototipo-backlog-y-evidencias.md)
  6. [Colección Postman](docs/api/Forma_API.postman_collection.json) · [OpenAPI 3.0.3](docs/api/openapi.json) · [Esquema SQL](database/schema_and_seed.sql)

## Ejecutar en local

Requiere **Node.js 22.12 o superior**.

```powershell
npm.cmd ci
npm.cmd run db:setup
npm.cmd run dev
```

Abre [Forma](http://127.0.0.1:5173). La base de datos se inicializa con proyectos reales de prueba ADSO (Fichas `2904112` y `2904115`), equipos, tareas en los cuatro estados Kanban, comentarios, entregables, evidencias con archivos reales en PostgreSQL y borradores de IA.

| Rol | Correo | Contraseña |
|---|---|---|
| Instructor | `instructor@forma.demo` | `FormaDemo2026!` |
| Instructor ADSO | `carlos.mendoza@sena.edu.co` | `FormaDemo2026!` |
| Aprendiz | `aprendiz@forma.demo` | `FormaDemo2026!` |
| Aprendiz ADSO | `camila.herrera@sena.edu.co` | `FormaDemo2026!` |

## Base de datos real (PostgreSQL 19 / PGlite)

- **Modo inmediato (PGlite embebido):** Si no defines `DATABASE_URL`, Node.js ejecuta **PostgreSQL 19 embebido** con persistencia real en disco dentro de `.data/postgres/`.
- **Servidor PostgreSQL externo (ej. PostgreSQL 19 en Windows):**
  1. Inicia el servicio `postgresql-x64-19` y crea la base de datos `forma` (`CREATE DATABASE forma;`).
  2. Copia `.env.example` a `.env` y configura `DATABASE_URL=postgresql://postgres:TU_CONTRASENA@localhost:5432/forma` y `SEED_ADSO=true`.
  3. Ejecuta `npm.cmd run db:setup` para crear las tablas, cargar los datos de prueba reales y verificar los conteos en consola.
- Para reiniciar los datos de prueba desde cero en cualquier momento:
  ```powershell
  npm.cmd run db:reset
  ```

## Asistente de IA (Google AI Studio gratis o plantilla local)

El asistente genera historias de usuario y resúmenes de avance utilizando los registros reales de PostgreSQL (tareas completadas, bloqueos activos, entregables y equipo).
- **Sin costo ni clave externa:** Funciona de inmediato con plantilla contextual local.
- **Con API Key gratuita de Google AI Studio:** Obtén una clave gratis en [Google AI Studio](https://aistudio.google.com/apikey), abre **Asistente IA -> Configurar Google AI Studio**, pégala y haz clic en **Probar conexión** (puede guardarse en el navegador o, si eres instructor, para todo el espacio en PostgreSQL). También soporta `GEMINI_API_KEY` o `AI_API_KEY` en `.env`.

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
# Edita .env con contraseñas reales (DEMO_MODE=false)
docker compose up -d --build
```

## Pruebas automatizadas

```powershell
# Pruebas rápidas de API REST y PostgreSQL (sin navegador)
npm.cmd run test:api

# Pruebas E2E con Playwright
npx.cmd playwright install chromium --only-shell
npm.cmd test
```

Si ya tienes Chromium, Edge o Brave instalado, puedes indicar su ruta con `FORMA_BROWSER_PATH`:

```powershell
$env:FORMA_BROWSER_PATH="$env:LOCALAPPDATA\BraveSoftware\Brave-Browser\Application\brave.exe"
npm.cmd test
```
