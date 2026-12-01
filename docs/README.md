# Documentación del Proyecto — Forma (Proyecto #11 ADSO)

Esta carpeta organiza toda la documentación del proyecto formativo **Forma — Plataforma de seguimiento de proyectos de aprendices** en formato Word (`.docx` con tipografía uniforme **Arial 12, color negro**) y fuentes Markdown con diagramas Mermaid.

## 1. Documento Maestro (Todo en Uno · Tipo SRS)

- **[SRS_Forma_Proyecto_11.docx](SRS_Forma_Proyecto_11.docx)**  
  Especificación de Requisitos de Software (IEEE 830) completa en un solo documento Word (Arial 12, color negro): planteamiento del problema, objetivos, alcance, **35 Requisitos Funcionales (`RF-01` a `RF-35`)**, **8 Requisitos No Funcionales**, **32 Historias de Usuario (`HU-01` a `HU-32`) con sus 32 Casos de Uso (`CU-01` a `CU-32`)**, matriz de trazabilidad, arquitectura, modelo ER, diccionario de datos, UML, API REST, plan de pruebas, cronograma Scrum de 4 semanas, rúbrica de 100 puntos y bitácora de IA/prompts.

## 2. Documentos Aparte (`documentos-aparte/` · Arial 12, color negro)

1. **[01_Plan_Scrum_y_Rubrica.docx](documentos-aparte/01_Plan_Scrum_y_Rubrica.docx)** — Planteamiento, objetivos, alcance, cronograma de 4 semanas (Sprints 1–4) y rúbrica de evaluación sobre 100 puntos.
2. **[02_Arquitectura_BD_y_UML.docx](documentos-aparte/02_Arquitectura_BD_y_UML.docx)** — Arquitectura de 3 capas, modelo Entidad-Relación (13 tablas), diagramas gráficos, diccionario de datos, diagrama de clases UML y guía de conexión a PostgreSQL 19.
3. **[03_Diseno_API_y_Plan_Pruebas.docx](documentos-aparte/03_Diseno_API_y_Plan_Pruebas.docx)** — Contrato completo de la API REST (`/api`), plan de pruebas con trazabilidad RF/HU, resultados reales de usabilidad (`390 px` y `1280 px`) y despliegue Docker.
4. **[04_Bitacora_IA_y_Prompts.docx](documentos-aparte/04_Bitacora_IA_y_Prompts.docx)** — Cumplimiento de las 7 reglas de uso responsable de IA, herramientas, bitácora de prompts y guía de sustentación por integrante.
5. **[05_Prototipo_Backlog_y_Evidencias.docx](documentos-aparte/05_Prototipo_Backlog_y_Evidencias.docx)** — Capturas reales del prototipo propio de Forma (escritorio y móvil `390 px`), backlog priorizado por Sprint (Sprints 1–4) y plantilla de participación del equipo.

## 3. Fuentes Markdown, Capturas y Diagramas

- [01-especificacion-funcional-y-scrum.md](fuentes-markdown/01-especificacion-funcional-y-scrum.md)
- [02-arquitectura-bd-y-uml.md](fuentes-markdown/02-arquitectura-bd-y-uml.md)
- [03-api-rest-y-plan-de-pruebas.md](fuentes-markdown/03-api-rest-y-plan-de-pruebas.md)
- [04-uso-ia-y-bitacora-prompts.md](fuentes-markdown/04-uso-ia-y-bitacora-prompts.md)
- [05-prototipo-backlog-y-evidencias.md](fuentes-markdown/05-prototipo-backlog-y-evidencias.md)
- Capturas reales de interfaz: [prototipo-capturas/](prototipo-capturas/)
- Diagramas vectoriales renderizados: [diagramas/](diagramas/)
- Esquema SQL independiente: [../database/schema_and_seed.sql](../database/schema_and_seed.sql)

## 4. Documentación Interactiva de API, Postman y Despliegue

- **OpenAPI 3.0:** [api/openapi.json](api/openapi.json) y en vivo en `/api/docs` o `/api/openapi.json`
- **Colección Postman:** [api/Forma_API.postman_collection.json](api/Forma_API.postman_collection.json)
- **Despliegue con Docker:** [../Dockerfile](../Dockerfile) y [../docker-compose.yml](../docker-compose.yml)
