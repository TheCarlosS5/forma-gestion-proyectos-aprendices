import { randomUUID } from 'node:crypto'
import { demoEnabled, demoPassword, passwordHash } from './auth.js'

export async function provision(db) {
  await db.transaction(async tx => {
    if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
      if (process.env.ADMIN_PASSWORD.length < 12) throw new Error('ADMIN_PASSWORD debe tener al menos 12 caracteres')
      const name = process.env.ADMIN_NAME || 'Instructor'
      await tx.query(`INSERT INTO users (id,name,email,role,initials,color,password_hash)
        VALUES ($1,$2,$3,'instructor',$4,'violet',$5)
        ON CONFLICT (email) DO NOTHING`, [randomUUID(), name, process.env.ADMIN_EMAIL.trim().toLowerCase(),
        makeInitials(name), await passwordHash(process.env.ADMIN_PASSWORD)])
    }

    const shouldSeedAdso = demoEnabled || process.env.SEED_ADSO === 'true'
    if (!demoEnabled && !shouldSeedAdso) return

    const today = new Date()
    const date = offset => new Date(today.getTime() + offset * 86_400_000).toISOString().slice(0, 10)
    const ago = hours => new Date(today.getTime() - hours * 3_600_000)

    if (demoEnabled) {
      const baseSeed = await tx.query("INSERT INTO app_metadata (key) VALUES ('demo-v1') ON CONFLICT DO NOTHING RETURNING key")
      if (baseSeed.rows.length) {
        const accounts = [
          ['demo-instructor', 'Valentina Ruiz', 'instructor@forma.demo', 'instructor', 'violet'],
          ['demo-learner', 'Mateo Gómez', 'aprendiz@forma.demo', 'learner', 'blue'],
          ['demo-lucia', 'Lucía Torres', 'lucia@forma.demo', 'learner', 'pink'],
          ['demo-sara', 'Sara Méndez', 'sara@forma.demo', 'learner', 'orange'],
          ['demo-daniel', 'Daniel Rojas', 'daniel@forma.demo', 'learner', 'green'],
          ['demo-andres', 'Andrés Peña', 'andres@forma.demo', 'learner', 'mint'],
        ]
        for (const [id, name, email, role, color] of accounts) {
          const password = id === 'demo-instructor' || id === 'demo-learner' ? demoPassword : randomUUID()
          await tx.query('INSERT INTO users (id,name,email,role,initials,color,password_hash) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING',
            [id, name, email, role, makeInitials(name), color, await passwordHash(password)])
        }

        const teams = [
          ['team-brote', 'Equipo Brote', 'Diseño e implementación de soluciones sostenibles.', 'green',
            [['demo-learner', 'Desarrollo web'], ['demo-lucia', 'Diseño UX'], ['demo-daniel', 'Investigación']]],
          ['team-nexo', 'Equipo Nexo', 'Tecnología para experiencias de aprendizaje.', 'violet',
            [['demo-learner', 'Desarrollo'], ['demo-lucia', 'Investigación'], ['demo-sara', 'Diseño UX']]],
          ['team-raiz', 'Equipo Raíz', 'Herramientas digitales para comercios de barrio.', 'orange',
            [['demo-sara', 'Coordinación'], ['demo-andres', 'Desarrollo'], ['demo-daniel', 'Comunicaciones']]],
        ]
        for (const [id, name, description, color, members] of teams) {
          await tx.query('INSERT INTO teams (id,name,description,color) VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO NOTHING', [id, name, description, color])
          for (const [userId, responsibility] of members) {
            await tx.query('INSERT INTO team_members (team_id,user_id,responsibility) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [id, userId, responsibility])
          }
        }

        const projects = [
          ['project-plantas', 'Plantas en Casa', 'Guía interactiva para cultivar y cuidar plantas en espacios pequeños.', 'Sostenibilidad', 'team-brote', date(14), 'green', 'eco', 'active', '2904112', 'Sprint 3'],
          ['project-aula', 'Aula Conectada', 'Espacio digital para compartir recursos y organizar actividades académicas.', 'Educación', 'team-nexo', date(22), 'violet', 'school', 'active', '2904112', 'Sprint 2'],
          ['project-mercado', 'Mercado Local', 'Vitrina digital para descubrir negocios y productos del barrio.', 'Emprendimiento', 'team-raiz', date(32), 'orange', 'storefront', 'active', '2904115', 'Sprint 1'],
        ]
        for (const project of projects) {
          await tx.query(`INSERT INTO projects (id,name,description,category,team_id,due_date,color,icon,status,ficha,sprint)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`, project)
        }

        const backlog = [
          ['project-plantas', 'demo-learner', ['Entrevistar a cultivadores', 'Diseñar el flujo de registro', 'Crear el catálogo inicial', 'Definir recordatorios de riego', 'Configurar el repositorio', 'Diseñar las fichas de plantas', 'Implementar búsqueda', 'Validar el prototipo'], 6],
          ['project-aula', 'demo-lucia', ['Documentar el alcance', 'Mapear perfiles de uso', 'Diseñar biblioteca de recursos', 'Configurar almacenamiento', 'Prototipar la navegación', 'Implementar panel de clase', 'Redactar guía de uso'], 3],
          ['project-mercado', 'demo-sara', ['Entrevistar comercios', 'Registrar negocios piloto', 'Diseñar el catálogo', 'Validar la oferta inicial', 'Crear el perfil del negocio', 'Preparar demostración'], 1],
        ]
        for (const [projectId, userId, titles, completed] of backlog) {
          for (const [index, title] of titles.entries()) {
            const status = index < completed ? 'completed' : ['in_progress', 'review', 'pending'][(index - completed) % 3]
            await tx.query(`INSERT INTO tasks (id,project_id,title,description,status,priority,assignee_id,due_date)
              VALUES ($1,$2,$3,'',$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`, [projectId + '-task-' + index, projectId, title, status,
              ['high', 'medium', 'low'][index % 3], userId, date(index + 3)])
          }
        }

        const deliverables = [
          ['deliverable-plantas', 'project-plantas', 'Prototipo navegable', 'Sube el prototipo y la documentación de sus pantallas.', date(2)],
          ['deliverable-aula', 'project-aula', 'Documento de arquitectura', 'Describe los componentes y sus relaciones.', date(5)],
          ['deliverable-mercado', 'project-mercado', 'Investigación de usuarios', 'Presenta las conclusiones de las entrevistas.', date(8)],
        ]
        for (const row of deliverables) {
          await tx.query('INSERT INTO deliverables (id,project_id,title,description,due_date) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING', row)
        }
        await tx.query(`INSERT INTO evidences
          (id,deliverable_id,title,description,file_name,mime_type,file_data,status,author_id)
          VALUES ('evidence-demo','deliverable-plantas','Notas del prototipo','Avance de la primera revisión.',
            'notas-del-prototipo.txt','text/plain',$1,'submitted','demo-learner')
          ON CONFLICT (id) DO NOTHING`,
        [Buffer.from('Prototipo de Plantas en Casa\n\nSe completó el flujo inicial para registrar una planta. El prototipo se revisará con el equipo.')])

        const log = [
          ['project-plantas', 'demo-learner', 'evidence', 'Subió la evidencia «Notas del prototipo»', null, null, 1],
          ['project-aula', 'demo-lucia', 'task', 'Completó «Mapear perfiles de uso»', 'project-aula-task-1', 'completed', 3],
          ['project-mercado', 'demo-sara', 'task', 'Completó «Entrevistar comercios»', 'project-mercado-task-0', 'completed', 7],
          ['project-plantas', 'demo-learner', 'task', 'Completó «Diseñar las fichas de plantas»', 'project-plantas-task-5', 'completed', 24],
          ['project-aula', 'demo-instructor', 'deliverable', 'Creó «Documento de arquitectura»', null, null, 28],
        ]
        for (const [projectId, userId, kind, message, taskId, nextStatus, hours] of log) {
          await tx.query(`INSERT INTO activity (id,project_id,user_id,kind,message,task_id,next_status,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [randomUUID(), projectId, userId, kind, message, taskId, nextStatus, ago(hours)])
        }
      }
    }

    if (shouldSeedAdso) {
      const adsoSeed = await tx.query("INSERT INTO app_metadata (key) VALUES ('adso-v2') ON CONFLICT DO NOTHING RETURNING key")
      if (!adsoSeed.rows.length) return

      const adsoAccounts = [
        ['adso-inst-carlos', 'Carlos Mendoza', 'carlos.mendoza@sena.edu.co', 'instructor', 'purple'],
        ['adso-apr-camila', 'Camila Herrera', 'camila.herrera@sena.edu.co', 'learner', 'cyan'],
        ['adso-apr-julian', 'Julián Martínez', 'julian.martinez@sena.edu.co', 'learner', 'green'],
        ['adso-apr-paula', 'Paula Castro', 'paula.castro@sena.edu.co', 'learner', 'orange'],
        ['adso-apr-sebastian', 'Sebastián Vargas', 'sebastian.vargas@sena.edu.co', 'learner', 'blue'],
        ['adso-apr-laura', 'Laura Benítez', 'laura.benitez@sena.edu.co', 'learner', 'pink'],
      ]
      for (const [id, name, email, role, color] of adsoAccounts) {
        const pwd = demoEnabled ? demoPassword : randomUUID()
        await tx.query('INSERT INTO users (id,name,email,role,initials,color,password_hash) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (email) DO NOTHING',
          [id, name, email, role, makeInitials(name), color, await passwordHash(pwd)])
      }

      const agoraExtraMember = demoEnabled ? ['demo-learner', 'Pruebas y documentación'] : ['adso-apr-sebastian', 'Pruebas y documentación']
      const innovaExtraMember = demoEnabled ? ['demo-lucia', 'Experiencia de usuario'] : ['adso-apr-camila', 'Experiencia de usuario']
      const invTask5Assignee = demoEnabled ? 'demo-learner' : 'adso-apr-paula'
      const qrTask3Assignee = demoEnabled ? 'demo-lucia' : 'adso-apr-laura'

      const adsoTeams = [
        ['team-adso-agora', 'Equipo Ágora · Ficha 2904112', 'Célula ADSO enfocada en gestión empresarial con Laravel, MySQL y React.', 'blue',
          [['adso-apr-camila', 'Backend y API REST'], ['adso-apr-julian', 'Frontend e UI'], ['adso-apr-paula', 'Base de datos SQL'], agoraExtraMember]],
        ['team-adso-innova', 'Equipo Innova · Ficha 2904112', 'Equipo de desarrollo de soluciones educativas y control por QR.', 'violet',
          [['adso-apr-sebastian', 'Arquitectura y móvil'], ['adso-apr-laura', 'Análisis y UML'], innovaExtraMember]],
        ['team-adso-pulse', 'Equipo Pulse · Ficha 2904115', 'Célula de proyectos tecnológicos con FastAPI, PostgreSQL e IA.', 'green',
          [['adso-apr-camila', 'Integración IA y Python'], ['adso-apr-paula', 'Modelado PostgreSQL'], ['adso-apr-sebastian', 'QA y automatización'], ['adso-apr-laura', 'Documentación técnica']]],
      ]
      for (const [id, name, description, color, members] of adsoTeams) {
        await tx.query('INSERT INTO teams (id,name,description,color) VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO NOTHING', [id, name, description, color])
        for (const [userId, responsibility] of members) {
          await tx.query('INSERT INTO team_members (team_id,user_id,responsibility) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [id, userId, responsibility])
        }
      }

      const adsoProjects = [
        ['proj-adso-inventarios', 'Sistema de Gestión de Inventarios', 'Aplicación para registrar productos, categorías, proveedores, entradas, salidas y existencias en tiempo real (Laravel / MySQL / Bootstrap).', 'Gestión empresarial', 'team-adso-agora', date(10), 'blue', 'storefront', 'active', '2904112', 'Sprint 3'],
        ['proj-adso-qr', 'Control de Asistencia con Códigos QR', 'Registro automático de asistencia a clases mediante lectura de códigos QR, grupos, sesiones y reportes (Android / Firebase).', 'Educación y formación', 'team-adso-innova', date(16), 'violet', 'school', 'active', '2904112', 'Sprint 2'],
        ['proj-adso-documental', 'Gestor Documental Inteligente', 'Almacenamiento, clasificación y consulta de documentos con extracción de texto y resúmenes asistidos por IA (Python / FastAPI / PostgreSQL).', 'Innovación e IA', 'team-adso-pulse', date(19), 'green', 'code', 'active', '2904115', 'Sprint 3'],
        ['proj-adso-citas', 'Sistema de Citas Médicas', 'Administración de pacientes, profesionales, agendas y disponibilidad de citas sin historias clínicas (Laravel / MySQL).', 'Servicios y comunidad', 'team-adso-agora', date(-2), 'orange', 'insights', 'completed', '2904112', 'Sprint 4'],
      ]
      for (const project of adsoProjects) {
        await tx.query(`INSERT INTO projects (id,name,description,category,team_id,due_date,color,icon,status,ficha,sprint)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT (id) DO NOTHING`, project)
      }

      const adsoTasks = [
        ['task-inv-1', 'proj-adso-inventarios', 'Diseñar modelo ER de productos, categorías y movimientos', 'Definir llaves foráneas y restricciones CHECK para evitar existencias negativas.', 'completed', 'high', 'adso-apr-paula', date(-6), ''],
        ['task-inv-2', 'proj-adso-inventarios', 'Implementar CRUD de productos y proveedores', 'Controladores REST con validación de SKU único y paginación.', 'completed', 'high', 'adso-apr-camila', date(-3), ''],
        ['task-inv-3', 'proj-adso-inventarios', 'Construir registro de entradas y salidas con triggers', 'Actualizar stock automáticamente al confirmar movimientos de bodega.', 'review', 'high', 'adso-apr-camila', date(2), ''],
        ['task-inv-4', 'proj-adso-inventarios', 'Diseñar dashboard de alertas de stock mínimo', 'Mostrar tarjetas con productos por debajo del umbral configurado.', 'in_progress', 'medium', 'adso-apr-julian', date(4), ''],
        ['task-inv-5', 'proj-adso-inventarios', 'Generar reporte de kardex exportable a CSV', 'Consultar movimientos filtrados por rango de fechas y categoría.', 'pending', 'medium', invTask5Assignee, date(7), 'Falta definir formato de columnas requerido por contabilidad'],

        ['task-qr-1', 'proj-adso-qr', 'Levantar historias de usuario del módulo de sesiones', 'Documentar roles de instructor y aprendiz con criterios de aceptación.', 'completed', 'medium', 'adso-apr-laura', date(-5), ''],
        ['task-qr-2', 'proj-adso-qr', 'Generar código QR dinámico con expiración de 5 minutos', 'Evitar suplantación mediante firma temporal en el payload del QR.', 'in_progress', 'high', 'adso-apr-sebastian', date(3), ''],
        ['task-qr-3', 'proj-adso-qr', 'Diseñar pantalla de escaneo y confirmación inmediata', 'Probar contraste y lectura rápida en dispositivos de gama media.', 'review', 'medium', qrTask3Assignee, date(5), ''],
        ['task-qr-4', 'proj-adso-qr', 'Ejecutar pruebas funcionales de asistencia duplicada', 'Verificar rechazo cuando un aprendiz escanea dos veces la misma sesión.', 'pending', 'high', 'adso-apr-sebastian', date(9), ''],

        ['task-doc-1', 'proj-adso-documental', 'Crear esquema PostgreSQL con índices de búsqueda', 'Tabla documents, categories y summaries con búsqueda por texto.', 'completed', 'high', 'adso-apr-paula', date(-4), ''],
        ['task-doc-2', 'proj-adso-documental', 'Endpoint FastAPI para extracción de texto PDF', 'Extraer texto plano y validarlo antes de enviarlo al modelo IA.', 'completed', 'high', 'adso-apr-camila', date(-1), ''],
        ['task-doc-3', 'proj-adso-documental', 'Integrar resumen automático con API de IA', 'Limitar longitud y registrar el prompt utilizado en bitácora.', 'in_progress', 'high', 'adso-apr-camila', date(3), ''],
        ['task-doc-4', 'proj-adso-documental', 'Pruebas automatizadas con colección Postman', 'Validar códigos 200, 400, 401 y 413 en carga de documentos.', 'review', 'medium', 'adso-apr-sebastian', date(4), ''],
        ['task-doc-5', 'proj-adso-documental', 'Redactar guía de despliegue y sustentación', 'Incluir diagrama de arquitectura y pasos de variables de entorno.', 'pending', 'low', 'adso-apr-laura', date(11), ''],

        ['task-cit-1', 'proj-adso-citas', 'Modelar agendas médicas y franjas horarias', 'Prevenir traslapes por profesional y fecha.', 'completed', 'high', 'adso-apr-paula', date(-12), ''],
        ['task-cit-2', 'proj-adso-citas', 'Implementar reserva y cancelación de citas', 'Validar disponibilidad en tiempo real antes de confirmar.', 'completed', 'high', 'adso-apr-camila', date(-8), ''],
        ['task-cit-3', 'proj-adso-citas', 'Sustentación y pruebas de usabilidad finales', 'Validación aprobada con el instructor en Sprint 4.', 'completed', 'medium', 'adso-apr-julian', date(-2), ''],
      ]
      for (const task of adsoTasks) {
        await tx.query(`INSERT INTO tasks (id,project_id,title,description,status,priority,assignee_id,due_date,blocked_reason)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`, task)
      }

      const comments = [
        ['cmt-inv-1', 'task-inv-3', 'adso-apr-camila', 'Se añadió transacción SQL para que el descuento de inventario sea atómico al registrar una salida.', 5],
        ['cmt-inv-2', 'task-inv-3', 'adso-inst-carlos', 'Excelente enfoque. Recuerden adjuntar la evidencia de la prueba de concurrencia en Postman.', 2],
        ['cmt-doc-1', 'task-doc-3', 'adso-apr-camila', 'La extracción de texto funciona en PDF de hasta 10 MB; ahora estoy ajustando el prompt de resumen ejecutivo.', 4],
      ]
      for (const [id, taskId, authorId, body, hours] of comments) {
        await tx.query(`INSERT INTO task_comments (id,task_id,author_id,body,created_at)
          VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING`, [id, taskId, authorId, body, ago(hours)])
      }

      const adsoDeliverables = [
        ['del-inv-s1', 'proj-adso-inventarios', 'Sprint 1 · Requisitos y Modelo ER', 'Documento de alcance, historias de usuario y script SQL inicial.', date(-4)],
        ['del-inv-s2', 'proj-adso-inventarios', 'Sprint 2 · API REST y Base de Datos', 'Endpoints documentados y colección Postman validada.', date(4)],
        ['del-qr-s1', 'proj-adso-qr', 'Sprint 1 · Prototipo y Flujo QR', 'Pantallas en Figma e historias de usuario del módulo de asistencia.', date(3)],
        ['del-doc-s2', 'proj-adso-documental', 'Sprint 2 · Extractor y Esquema PostgreSQL', 'Repositorio GitHub y pruebas de API de extracción.', date(6)],
        ['del-cit-s4', 'proj-adso-citas', 'Sprint 4 · Producto MVP y Sustentación', 'Aplicación desplegada, pruebas funcionales y acta de sustentación.', date(-2)],
      ]
      for (const row of adsoDeliverables) {
        await tx.query('INSERT INTO deliverables (id,project_id,title,description,due_date) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING', row)
      }

      const sqlEvidence = `-- Modelo ER inicial: Sistema de Gestión de Inventarios (ADSO)\nCREATE TABLE categorias (\n  id SERIAL PRIMARY KEY,\n  nombre VARCHAR(80) NOT NULL UNIQUE\n);\nCREATE TABLE productos (\n  id SERIAL PRIMARY KEY,\n  sku VARCHAR(40) NOT NULL UNIQUE,\n  nombre VARCHAR(120) NOT NULL,\n  stock INT NOT NULL CHECK (stock >= 0),\n  categoria_id INT NOT NULL REFERENCES categorias(id)\n);\n`
      const docNotes = `# Historias de Usuario · Gestor Documental Inteligente\n\n## HU-01 Carga y clasificación automática\nComo aprendiz o administrativo, quiero subir documentos PDF y obtener categorías sugeridas por IA para agilizar la búsqueda.\n\n### Criterios de aceptación\n1. El sistema valida formato PDF y tamaño máximo de 10 MB.\n2. Extrae el contenido textual y genera un resumen de máximo 5 líneas.\n`

      await tx.query(`INSERT INTO evidences
        (id,deliverable_id,title,description,file_name,mime_type,file_data,status,author_id,review_note)
        VALUES ('ev-inv-sql','del-inv-s1','Script SQL Modelo ER Inventarios','Esquema relacional normalizado hasta 3FN con restricciones de stock.',
          'modelo-er-inventarios.sql','text/plain',$1,'approved','adso-apr-paula','Modelo normalizado correctamente; las llaves foráneas y CHECK cumplen la rúbrica.')
        ON CONFLICT (id) DO NOTHING`, [Buffer.from(sqlEvidence)])

      await tx.query(`INSERT INTO evidences
        (id,deliverable_id,title,description,url,status,author_id,review_note)
        VALUES ('ev-inv-repo','del-inv-s2','Repositorio Backend Laravel + Pruebas','Rama principal con controladores CRUD de productos y movimientos.',
          'https://github.com/sena-adso-2904112/sistema-inventarios','submitted','adso-apr-camila','')
        ON CONFLICT (id) DO NOTHING`)

      await tx.query(`INSERT INTO evidences
        (id,deliverable_id,title,description,file_name,mime_type,file_data,status,author_id,review_note)
        VALUES ('ev-doc-hu','del-doc-s2','Especificación de Historias de Usuario IA','Documentación Sprint 1 y 2 para el módulo de resumen documental.',
          'historias-usuario-documental.md','text/markdown',$1,'changes_requested','adso-apr-laura','Agregar criterio de aceptación para documentos escaneados sin capa de texto.')
        ON CONFLICT (id) DO NOTHING`, [Buffer.from(docNotes)])

      await tx.query(`INSERT INTO evidences
        (id,deliverable_id,title,description,url,status,author_id,review_note)
        VALUES ('ev-cit-mvp','del-cit-s4','Repositorio Final MVP Citas Médicas','Entrega final de Sprint 4 aprobada en sustentación.',
          'https://github.com/sena-adso-2904112/sistema-citas-medicas','approved','adso-apr-julian','Sustentación aprobada con modificación en vivo y pruebas funcionales completas.')
        ON CONFLICT (id) DO NOTHING`)

      const reviews = [
        ['rev-inv-1', 'ev-inv-sql', 'approved', 'Modelo normalizado correctamente; las llaves foráneas y CHECK cumplen la rúbrica.', 'adso-inst-carlos', 18],
        ['rev-doc-1', 'ev-doc-hu', 'changes_requested', 'Agregar criterio de aceptación para documentos escaneados sin capa de texto.', 'adso-inst-carlos', 8],
        ['rev-cit-1', 'ev-cit-mvp', 'approved', 'Sustentación aprobada con modificación en vivo y pruebas funcionales completas.', 'adso-inst-carlos', 48],
      ]
      for (const [id, evId, status, note, reviewerId, hours] of reviews) {
        await tx.query(`INSERT INTO evidence_reviews (id,evidence_id,status,review_note,reviewer_id,created_at) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (id) DO NOTHING`,
          [id, evId, status, note, reviewerId, ago(hours)])
      }

      const drafts = [
        ['draft-inv-story', 'proj-adso-inventarios', 'adso-apr-camila', 'story',
          'Historia de usuario · Control de stock mínimo\n\nComo encargado de bodega en «Sistema de Gestión de Inventarios», quiero recibir alertas visuales cuando un producto alcance su stock mínimo.\nPara gestionar reposiciones oportunas con proveedores.\n\nCriterios de aceptación\n1. Cada producto permite definir un umbral de stock mínimo >= 0.\n2. Al registrar una salida que iguale o reduzca el stock por debajo del umbral, aparece en el panel de alertas.\n3. El filtro de inventario permite listar únicamente productos en alerta.',
          'Alertas visuales cuando un producto alcance su stock mínimo en bodega', 'local-template', 14],
        ['draft-doc-summary', 'proj-adso-documental', 'adso-apr-laura', 'summary',
          'Resumen ejecutivo · Gestor Documental Inteligente\n\nDurante el Sprint 3 se completó el esquema PostgreSQL con búsqueda indexada y el extractor de texto PDF en FastAPI. Permanece abierto el ajuste de criterios para PDFs escaneados y la integración final de pruebas Postman.',
          '', 'local-template', 6],
      ]
      for (const [id, projectId, authorId, kind, text, prompt, model, hours] of drafts) {
        await tx.query(`INSERT INTO ai_drafts (id,project_id,author_id,kind,text,prompt,model,created_at)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO NOTHING`,
        [id, projectId, authorId, kind, text, prompt, model, ago(hours)])
      }

      const adsoLog = [
        ['proj-adso-inventarios', 'adso-apr-camila', 'evidence', 'Subió la evidencia «Repositorio Backend Laravel + Pruebas»', null, null, 2],
        ['proj-adso-documental', 'adso-inst-carlos', 'review', 'Pidió ajustes en «Especificación de Historias de Usuario IA»', null, null, 8],
        ['proj-adso-inventarios', 'adso-apr-paula', 'task', 'Completó «Diseñar modelo ER de productos, categorías y movimientos»', 'task-inv-1', 'completed', 12],
        ['proj-adso-documental', 'adso-apr-camila', 'task', 'Completó «Endpoint FastAPI para extracción de texto PDF»', 'task-doc-2', 'completed', 16],
        ['proj-adso-inventarios', 'adso-inst-carlos', 'review', 'Aprobó «Script SQL Modelo ER Inventarios»', null, null, 18],
        ['proj-adso-citas', 'adso-inst-carlos', 'review', 'Aprobó «Repositorio Final MVP Citas Médicas»', null, null, 48],
      ]
      for (const [projectId, userId, kind, message, taskId, nextStatus, hours] of adsoLog) {
        await tx.query(`INSERT INTO activity (id,project_id,user_id,kind,message,task_id,next_status,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [randomUUID(), projectId, userId, kind, message, taskId, nextStatus, ago(hours)])
      }
    }
  })
}

export function makeInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]?.toUpperCase()).join('')
}
