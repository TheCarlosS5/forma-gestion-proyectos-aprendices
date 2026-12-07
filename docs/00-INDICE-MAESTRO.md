# Índice Maestro de Documentación Técnica — Forma (Proyecto #11 ADSO)

## Control de Documento

| Campo | Valor |
|---|---|
| **Proyecto** | Forma — Plataforma de seguimiento de proyectos de aprendices (Proyecto #11) |
| **Programa / Ficha** | Análisis y Desarrollo de Software (ADSO) · SENA · Ficha `3407799` |
| **Autor** | Carlos Stiven Gutiérrez Ramírez · Ficha `3407799` · Análisis y Desarrollo de Software (ADSO) · SENA · Diciembre de 2026 |
| **Repositorio oficial** | [https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices](https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices) |
| **Versión vigente** | `v2.0.0` (Diciembre de 2026) |
| **Estado** | `Aprobado / Verificado contra código` |

## Historial de Versiones

| Versión | Fecha | Autor | Descripción del cambio | Estado |
|---|---|---|---|---|
| `v1.0.0` | Noviembre 2026 | Carlos Stiven Gutiérrez Ramírez | Línea base inicial SRS (35 RF, 8 RNF, 32 HU/CU, 13–14 tablas, 5 fuentes Markdown y 6 `.docx`). | Superada |
| `v1.1.0` | Noviembre 2026 | Carlos Stiven Gutiérrez Ramírez | Incorporación de PGlite embebido, vista previa segura `?inline=1` y pruebas Playwright E2E/API. | Superada |
| `v2.0.0` | Diciembre 2026 | Carlos Stiven Gutiérrez Ramírez | Consolidación Mercanex-grade: **40 RF**, **10 RNF** (ISO/IEC 25010), **37 HU + 2 OOS**, **37 CU**, **14 tablas**, **30 rutas / 34 operaciones** REST, Chatbot por rol (`/api/ai/chat`), tema M3 Expressive OKLCH claro/oscuro, cifrado **AES-256-GCM**, rate limiting `HTTP 429` + cooldowns, modelos `gemini-2.5-flash-lite`, matriz de trazabilidad E2E y documento `06-riesgos-gobernanza-legal-y-adrs.md`. | Vigente |

## Criterios de Estado

| Estado | Significado técnico y criterio de verificación |
|---|---|
| **Implementado y Verificado** | El requisito tiene código fuente activo en `server/` y/o `src/`, persistencia en PostgreSQL (`server/schema.sql`) y cobertura comprobada en `tests/api.test.mjs` o `tests/workspace.spec.js`. |
| **Implementado (Operación en vivo)** | Funcionalidad operativa y verificada en ejecución local (`npm run dev` / `npm start`) con validación de contratos OpenAPI 3.0.3. |
| **Fuera de Alcance (OOS)** | Capacidad documentada explícitamente fuera del MVP de 4 semanas (`HU-OOS-01`, `HU-OOS-02`), con estrategia de mitigación y trazabilidad para futuras iteraciones. |

---

## Inventario Exacto Verificado del Proyecto

| Dimensión técnica | Cantidad exacta | Rango / Evidencia verificada en repositorio |
|---|---|---|
| **Requisitos Funcionales (RF)** | **40** | `RF-01` a `RF-40` (Módulos A–G en [01-especificacion-funcional-y-scrum.md](fuentes-markdown/01-especificacion-funcional-y-scrum.md)) |
| **Requisitos No Funcionales (RNF)** | **10** | `RNF-01` a `RNF-10` mapeados a **ISO/IEC 25010** |
| **Historias de Usuario (HU)** | **37 + 2 OOS** | `HU-01` a `HU-37` en alcance + `HU-OOS-01`, `HU-OOS-02` fuera de alcance |
| **Casos de Uso (CU)** | **37** | `CU-01` a `CU-37` con flujo principal, alternativos, excepciones, reglas y postcondiciones |
| **Tablas SQL (PostgreSQL)** | **14** | `users`, `sessions`, `teams`, `team_members`, `projects`, `tasks`, `task_comments`, `deliverables`, `evidences`, `evidence_reviews`, `activity`, `ai_drafts`, `app_metadata`, `app_settings` ([schema_and_seed.sql](../database/schema_and_seed.sql)) |
| **Endpoints REST (`/api`)** | **30 rutas / 34 operaciones** | Verificados en [openapi.json](api/openapi.json) y [Forma_API.postman_collection.json](api/Forma_API.postman_collection.json) |
| **Diagramas vectoriales** | **5 diagramas** | Carpeta [diagramas/](diagramas/) |
| **Capturas reales de interfaz** | **10 capturas** | Carpeta [prototipo-capturas/](prototipo-capturas/) (escritorio, móvil `390 px`, tema claro/oscuro OKLCH y Chatbot IA) |
| **Documentos Word (`.docx`)** | **7 documentos** | `SRS_Forma_Proyecto_11.docx` + paquete en [documentos-aparte/](documentos-aparte/) |

---

## Mapa de Lectura y Navegación Documental

### 1. Fuentes Markdown (`fuentes-markdown/`)

| # | Documento | Contenido principal | Enlace |
|---|---|---|---|
| **00** | Índice Maestro | Inventario exacto, historial de versiones, criterios de estado y mapa de lectura. | [00-INDICE-MAESTRO.md](00-INDICE-MAESTRO.md) |
| **01** | Especificación Funcional y Scrum | SRS IEEE 830 completo: problema, objetivos, alcance, glosario §1.7, restricciones, interfaces externas, matriz RBAC, **40 RF**, **10 RNF** (ISO/IEC 25010), **37 HU + 2 OOS**, **37 CU**, matriz de trazabilidad E2E y plan Scrum de 4 semanas. | [01-especificacion-funcional-y-scrum.md](fuentes-markdown/01-especificacion-funcional-y-scrum.md) |
| **02** | Arquitectura, BD y UML | Arquitectura de 3 capas, modelo Entidad-Relación (**14 tablas**), diccionario de datos, diagrama de clases UML y conexión PostgreSQL 19 / PGlite. | [02-arquitectura-bd-y-uml.md](fuentes-markdown/02-arquitectura-bd-y-uml.md) |
| **03** | API REST y Plan de Pruebas | Contrato de **30 rutas / 34 operaciones** (`/api`), rate limiting (`HTTP 429`), plan de pruebas con casos `CP-*`, pruebas E2E Playwright y despliegue Docker. | [03-api-rest-y-plan-de-pruebas.md](fuentes-markdown/03-api-rest-y-plan-de-pruebas.md) |
| **04** | Uso de IA y Bitácora de Prompts | Gobernanza de IA, Chatbot por rol (`Copiloto` / `Tutor`), modelos `gemini-2.5-flash-lite`, cifrado AES-256-GCM, anti-prompt-injection y bitácora de prompts. | [04-uso-ia-y-bitacora-prompts.md](fuentes-markdown/04-uso-ia-y-bitacora-prompts.md) |
| **05** | Prototipo, Backlog y Evidencias | Sistema de diseño Material Design 3 Expressive (OKLCH claro/oscuro), backlog priorizado por Sprint y **10 capturas** reales de interfaz. | [05-prototipo-backlog-y-evidencias.md](fuentes-markdown/05-prototipo-backlog-y-evidencias.md) |
| **06** | Riesgos, Gobernanza Legal y ADRs | Matriz de riesgos técnicos y operativos, cumplimiento normativo (Ley 1581 de 2012, propiedad intelectual) y Registros de Decisiones Arquitectónicas (ADRs). | [06-riesgos-gobernanza-legal-y-adrs.md](fuentes-markdown/06-riesgos-gobernanza-legal-y-adrs.md) |

### 2. Documentos Word (`.docx` · Arial 12 negro)

| Archivo | Alcance | Enlace |
|---|---|---|
| Documento Maestro SRS | Especificación integral unificada del Proyecto #11. | [SRS_Forma_Proyecto_11.docx](SRS_Forma_Proyecto_11.docx) |
| Parte 01 | Plan Scrum (4 semanas) y Criterios de Evaluación Técnica. | [01_Plan_Scrum_y_Rubrica.docx](documentos-aparte/01_Plan_Scrum_y_Rubrica.docx) |
| Parte 02 | Arquitectura, Modelo ER (14 tablas), UML y PostgreSQL. | [02_Arquitectura_BD_y_UML.docx](documentos-aparte/02_Arquitectura_BD_y_UML.docx) |
| Parte 03 | Diseño de API REST (30 rutas / 34 ops) y Plan de Pruebas. | [03_Diseno_API_y_Plan_Pruebas.docx](documentos-aparte/03_Diseno_API_y_Plan_Pruebas.docx) |
| Parte 04 | Uso responsable de IA, Chatbot por rol y Bitácora de Prompts. | [04_Bitacora_IA_y_Prompts.docx](documentos-aparte/04_Bitacora_IA_y_Prompts.docx) |
| Parte 05 | Prototipo propio, Backlog priorizado y Evidencias visuales. | [05_Prototipo_Backlog_y_Evidencias.docx](documentos-aparte/05_Prototipo_Backlog_y_Evidencias.docx) |

### 3. Contratos de API, Esquema SQL, Diagramas y Capturas

- **OpenAPI 3.0.3 (30 rutas / 34 operaciones):** [api/openapi.json](api/openapi.json)
- **Colección Postman:** [api/Forma_API.postman_collection.json](api/Forma_API.postman_collection.json)
- **Esquema SQL y datos semilla ADSO (14 tablas):** [../database/schema_and_seed.sql](../database/schema_and_seed.sql)
- **Diagramas vectoriales (5 diagramas en [diagramas/](diagramas/)):**
  - [01-arquitectura.png](diagramas/01-arquitectura.png)
  - [02-modelo-er.png](diagramas/02-modelo-er.png)
  - [03-diagrama-uml.png](diagramas/03-diagrama-uml.png)
  - Colección completa de 5 diagramas disponible en [diagramas/](diagramas/).
- **Capturas reales de interfaz (10 capturas en [prototipo-capturas/](prototipo-capturas/)):**
  - [01-dashboard.png](prototipo-capturas/01-dashboard.png) · [02-proyectos.png](prototipo-capturas/02-proyectos.png) · [03-kanban.png](prototipo-capturas/03-kanban.png) · [04-equipos.png](prototipo-capturas/04-equipos.png) · [05-evidencias-desktop.png](prototipo-capturas/05-evidencias-desktop.png) · [06-evidencias-movil-390px.png](prototipo-capturas/06-evidencias-movil-390px.png) · [07-asistente-ia.png](prototipo-capturas/07-asistente-ia.png)
  - Colección completa de 10 capturas disponible en [prototipo-capturas/](prototipo-capturas/).
- **Guía general de la carpeta `docs/`:** [README.md](README.md)
