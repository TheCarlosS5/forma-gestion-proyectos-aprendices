# Documentación Técnica del Proyecto — Forma (Proyecto #11 ADSO)

- **Autor:** Carlos Stiven Gutiérrez Ramírez · Ficha 3407799 · Análisis y Desarrollo de Software (ADSO) · SENA · Diciembre de 2026
- **Repositorio:** [https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices](https://github.com/TheCarlosS5/forma-gestion-proyectos-aprendices)

Esta carpeta organiza toda la documentación técnica del proyecto formativo **Forma — Plataforma de seguimiento de proyectos de aprendices** en formato Word (`.docx` con tipografía uniforme **Arial 12, color negro**), fuentes Markdown con diagramas vectoriales, especificación OpenAPI 3.0.3 y capturas reales de interfaz.

> **Punto de entrada recomendado:** Consulta el **[Índice Maestro (00-INDICE-MAESTRO.md)](00-INDICE-MAESTRO.md)** para el inventario verificado completo, historial de versiones, criterios de estado y mapa de lectura.

## 1. Documento Maestro (Todo en Uno · Tipo SRS IEEE 830)

- **[SRS_Forma_Proyecto_11.docx](SRS_Forma_Proyecto_11.docx)**  
  Especificación de Requisitos de Software (IEEE 830) completa en un solo documento Word (Arial 12, color negro): planteamiento del problema, objetivos, alcance, **40 Requisitos Funcionales (`RF-01` a `RF-40`)**, **10 Requisitos No Funcionales (`RNF-01` a `RNF-10`, ISO/IEC 25010)**, **37 Historias de Usuario (`HU-01` a `HU-37`) + 2 Historias Fuera de Alcance (`HU-OOS-01`, `HU-OOS-02`) con sus 37 Casos de Uso (`CU-01` a `CU-37`)**, matriz de trazabilidad extremo a extremo (`HU ↔ RF ↔ CU ↔ Vista ↔ Tabla BD ↔ Endpoint ↔ CP ↔ Estado`), arquitectura, modelo ER (**14 tablas**), diccionario de datos, UML, API REST (**30 rutas / 34 operaciones**), plan de pruebas, cronograma Scrum de 4 semanas, criterios de evaluación técnica (100 puntos), bitácora de IA/prompts y matriz de riesgos/ADRs.

## 2. Documentos Aparte (`documentos-aparte/` · Arial 12, color negro · 7 `.docx` totales)

1. **[01_Plan_Scrum_y_Rubrica.docx](documentos-aparte/01_Plan_Scrum_y_Rubrica.docx)** — Planteamiento, objetivos, alcance, especificación funcional (`40 RF`, `10 RNF`, `37 HU + 2 OOS`, `37 CU`), cronograma de 4 semanas (Sprints 1–4) y criterios de evaluación técnica sobre 100 puntos.
2. **[02_Arquitectura_BD_y_UML.docx](documentos-aparte/02_Arquitectura_BD_y_UML.docx)** — Arquitectura de 3 capas, modelo Entidad-Relación (**14 tablas**), **5 diagramas** vectoriales, diccionario de datos, diagrama de clases UML y guía de conexión a PostgreSQL 19 / PGlite.
3. **[03_Diseno_API_y_Plan_Pruebas.docx](documentos-aparte/03_Diseno_API_y_Plan_Pruebas.docx)** — Contrato completo de la API REST (**30 rutas / 34 operaciones** bajo `/api`), rate limiting (`HTTP 429` + `Retry-After`), plan de pruebas con trazabilidad RF/HU, resultados reales de usabilidad (`390 px` y `1280 px`) y despliegue Docker.
4. **[04_Bitacora_IA_y_Prompts.docx](documentos-aparte/04_Bitacora_IA_y_Prompts.docx)** — Uso responsable de IA, chatbot por rol (`Copiloto` / `Tutor`), modelos `gemini-2.5-flash-lite` / `gemini-2.0-flash-lite`, cifrado **AES-256-GCM**, protección anti-prompt-injection, bitácora de prompts y guía de sustentación técnica.
5. **[05_Prototipo_Backlog_y_Evidencias.docx](documentos-aparte/05_Prototipo_Backlog_y_Evidencias.docx)** — **10 capturas** reales del prototipo propio de Forma (tema claro/oscuro OKLCH, escritorio y móvil `390 px`), backlog priorizado por Sprint (Sprints 1–4) y registro de participación técnica.
6. *Documento maestro adicional:* [SRS_Forma_Proyecto_11.docx](SRS_Forma_Proyecto_11.docx) y documento de Riesgos/Gobernanza/ADRs (7 documentos `.docx` en el paquete documental completo).

## 3. Fuentes Markdown, Capturas y Diagramas

- **[00-INDICE-MAESTRO.md](00-INDICE-MAESTRO.md)** — Índice Maestro de documentación técnica, inventario exacto y criterios de estado.
- **[01-especificacion-funcional-y-scrum.md](fuentes-markdown/01-especificacion-funcional-y-scrum.md)** — SRS IEEE 830 (`40 RF`, `10 RNF`, `37 HU + 2 OOS`, `37 CU`, Trazabilidad E2E y Scrum).
- **[02-arquitectura-bd-y-uml.md](fuentes-markdown/02-arquitectura-bd-y-uml.md)** — Arquitectura, Modelo ER (**14 tablas**), UML y PostgreSQL.
- **[03-api-rest-y-plan-de-pruebas.md](fuentes-markdown/03-api-rest-y-plan-de-pruebas.md)** — API REST (**30 rutas / 34 operaciones**), seguridad y plan de pruebas.
- **[04-uso-ia-y-bitacora-prompts.md](fuentes-markdown/04-uso-ia-y-bitacora-prompts.md)** — Uso responsable de IA, chatbot por rol y bitácora de prompts.
- **[05-prototipo-backlog-y-evidencias.md](fuentes-markdown/05-prototipo-backlog-y-evidencias.md)** — Prototipo propio M3 Expressive OKLCH, backlog y **10 capturas**.
- **[06-riesgos-gobernanza-legal-y-adrs.md](fuentes-markdown/06-riesgos-gobernanza-legal-y-adrs.md)** — Matriz de riesgos, gobernanza legal (Ley 1581 / propiedad intelectual) y Registros de Decisiones Arquitectónicas (ADRs).
- Capturas reales de interfaz (**10 capturas**): [prototipo-capturas/](prototipo-capturas/)
- Diagramas vectoriales renderizados (**5 diagramas**): [diagramas/](diagramas/)
- Esquema SQL independiente (**14 tablas**): [../database/schema_and_seed.sql](../database/schema_and_seed.sql)

## 4. Documentación Interactiva de API, Postman y Despliegue

- **OpenAPI 3.0.3:** [api/openapi.json](api/openapi.json) y en vivo en `/api/docs` o `/api/openapi.json` (**30 rutas / 34 operaciones**)
- **Colección Postman:** [api/Forma_API.postman_collection.json](api/Forma_API.postman_collection.json)
- **Despliegue con Docker:** [../Dockerfile](../Dockerfile) y [../docker-compose.yml](../docker-compose.yml)
