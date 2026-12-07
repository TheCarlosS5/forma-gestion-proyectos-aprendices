const jsonRef = name => ({ 'application/json': { schema: { $ref: `#/components/schemas/${name}` } } })
const errorRef = description => ({ description, content: jsonRef('Error') })
const authSecurity = [{ cookieAuth: [] }]

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Forma API — Seguimiento de Proyectos de Aprendices (ADSO)',
    version: '2.0.0',
    description: 'API REST de la plataforma Forma (Proyecto #11). Gestiona autenticación por sesiones HttpOnly, equipos, proyectos, tablero Kanban, comentarios, entregables, evidencias binarias en PostgreSQL y asistente IA.',
  },
  servers: [
    { url: '/api', description: 'Servidor local / producción' },
  ],
  tags: [
    { name: 'Salud', description: 'Estado del servicio, PostgreSQL y especificación API' },
    { name: 'Sesión', description: 'Autenticación por cookie HttpOnly y control de sesión' },
    { name: 'Workspace', description: 'Carga agregada filtrada por rol y pertenencia al equipo' },
    { name: 'Usuarios y Equipos', description: 'Gestión administrativa de cuentas y equipos' },
    { name: 'Proyectos', description: 'Gestión de proyectos formativos' },
    { name: 'Tareas', description: 'Tablero Kanban y comentarios colaborativos' },
    { name: 'Evidencias', description: 'Entregables, carga de archivos/enlaces y revisiones' },
    { name: 'Asistente IA', description: 'Generación de historias de usuario y resúmenes de avance' },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'forma_session',
        description: 'Cookie HttpOnly emitida por POST /api/login o por sesión automática cuando DEMO_MODE=true.',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        required: ['error'],
        properties: {
          error: { type: 'string', example: 'No se encontró este proyecto.' },
          code: { type: 'string', example: 'RATE_LIMITED' },
          retryAfter: { type: 'integer', example: 3 },
        },
      },
      AiStatus: {
        type: 'object',
        properties: {
          provider: { type: 'string', example: 'local' },
          configured: { type: 'boolean' },
          source: { type: 'string', example: 'local' },
          model: { type: 'string', example: 'local-template' },
          models: { type: 'array', items: { type: 'string' } },
          rateLimits: {
            type: 'object',
            properties: {
              cooldownSeconds: { type: 'integer', example: 3 },
              cooldownMs: { type: 'integer', example: 3000 },
              maxPerMinute: { type: 'integer', example: 12 },
            },
          },
        },
      },
      DbInfo: {
        type: 'object',
        properties: {
          connected: { type: 'boolean' },
          engine: { type: 'string', example: 'PostgreSQL' },
          external: { type: 'boolean' },
          database: { type: 'string', example: 'forma' },
          version: { type: 'string', example: '19.0' },
          location: { type: 'string' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['instructor', 'learner'] },
          initials: { type: 'string' },
          color: { type: 'string' },
        },
      },
      TeamMember: {
        type: 'object',
        required: ['userId'],
        properties: {
          userId: { type: 'string' },
          responsibility: { type: 'string' },
        },
      },
      Team: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string' },
          color: { type: 'string' },
          members: { type: 'array', items: { $ref: '#/components/schemas/TeamMember' } },
        },
      },
      Project: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string' },
          category: { type: 'string' },
          teamId: { type: 'string' },
          dueDate: { type: 'string', format: 'date', nullable: true },
          color: { type: 'string' },
          icon: { type: 'string' },
          status: { type: 'string', enum: ['active', 'paused', 'completed'] },
          ficha: { type: 'string' },
          sprint: { type: 'string' },
          totalTasks: { type: 'integer' },
          completedTasks: { type: 'integer' },
          progress: { type: 'integer', nullable: true },
        },
      },
      Task: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          projectId: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
          status: { type: 'string', enum: ['pending', 'in_progress', 'review', 'completed'] },
          priority: { type: 'string', enum: ['low', 'medium', 'high'] },
          assigneeId: { type: 'string', nullable: true },
          dueDate: { type: 'string', format: 'date', nullable: true },
          blockedReason: { type: 'string' },
        },
      },
      TaskComment: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          taskId: { type: 'string' },
          projectId: { type: 'string' },
          authorId: { type: 'string' },
          body: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Deliverable: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          projectId: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
          dueDate: { type: 'string', format: 'date', nullable: true },
        },
      },
      Evidence: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          projectId: { type: 'string' },
          deliverableId: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
          url: { type: 'string', nullable: true },
          fileName: { type: 'string', nullable: true },
          mimeType: { type: 'string', nullable: true },
          fileSize: { type: 'integer', nullable: true },
          status: { type: 'string', enum: ['submitted', 'approved', 'changes_requested'] },
          authorId: { type: 'string' },
          reviewNote: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      EvidenceReview: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          evidenceId: { type: 'string' },
          status: { type: 'string', enum: ['approved', 'changes_requested'] },
          reviewNote: { type: 'string' },
          reviewerId: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      AiDraft: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          projectId: { type: 'string' },
          authorId: { type: 'string' },
          kind: { type: 'string', enum: ['story', 'summary'] },
          text: { type: 'string' },
          prompt: { type: 'string' },
          model: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Workspace: {
        type: 'object',
        properties: {
          projects: { type: 'array', items: { $ref: '#/components/schemas/Project' } },
          teams: { type: 'array', items: { $ref: '#/components/schemas/Team' } },
          users: { type: 'array', items: { $ref: '#/components/schemas/User' } },
          tasks: { type: 'array', items: { $ref: '#/components/schemas/Task' } },
          taskComments: { type: 'array', items: { $ref: '#/components/schemas/TaskComment' } },
          deliverables: { type: 'array', items: { $ref: '#/components/schemas/Deliverable' } },
          evidences: { type: 'array', items: { $ref: '#/components/schemas/Evidence' } },
          evidenceReviews: { type: 'array', items: { $ref: '#/components/schemas/EvidenceReview' } },
          aiDrafts: { type: 'array', items: { $ref: '#/components/schemas/AiDraft' } },
          activity: { type: 'array', items: { type: 'object' } },
          dbInfo: { $ref: '#/components/schemas/DbInfo' },
          aiStatus: { $ref: '#/components/schemas/AiStatus' },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Salud'],
        summary: 'Verificar salud del API y PostgreSQL',
        security: [],
        responses: {
          200: {
            description: 'Servicio disponible y base de datos conectada',
            content: { 'application/json': { schema: { type: 'object', properties: { ok: { type: 'boolean' }, db: { $ref: '#/components/schemas/DbInfo' } } } } },
          },
        },
      },
    },
    '/docs': {
      get: {
        tags: ['Salud'],
        summary: 'Vista HTML interactiva de documentación REST',
        security: [],
        responses: { 200: { description: 'Documento HTML de referencia API', content: { 'text/html': { schema: { type: 'string' } } } } },
      },
    },
    '/openapi.json': {
      get: {
        tags: ['Salud'],
        summary: 'Especificación OpenAPI 3.0.3 en formato JSON',
        security: [],
        responses: { 200: { description: 'Especificación OpenAPI completa', content: { 'application/json': { schema: { type: 'object' } } } } },
      },
    },
    '/session': {
      get: {
        tags: ['Sesión'],
        summary: 'Consultar sesión activa y estado del modo demo',
        security: [],
        responses: {
          200: {
            description: 'Sesión actual',
            content: { 'application/json': { schema: { type: 'object', properties: { user: { $ref: '#/components/schemas/User', nullable: true }, demo: { type: 'boolean' } } } } },
          },
        },
      },
    },
    '/login': {
      post: {
        tags: ['Sesión'],
        summary: 'Iniciar sesión con correo y contraseña',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 1 } },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Sesión iniciada y cookie forma_session emitida',
            content: { 'application/json': { schema: { type: 'object', properties: { user: { $ref: '#/components/schemas/User' }, demo: { type: 'boolean' } } } } },
          },
          400: errorRef('Datos de entrada inválidos'),
          401: errorRef('Correo o contraseña incorrectos'),
          429: errorRef('Límite de 20 intentos por minuto excedido'),
        },
      },
    },
    '/logout': {
      post: {
        tags: ['Sesión'],
        summary: 'Cerrar sesión actual y revocar token en PostgreSQL',
        security: authSecurity,
        responses: { 204: { description: 'Sesión cerrada sin contenido' } },
      },
    },
    '/workspace': {
      get: {
        tags: ['Workspace'],
        summary: 'Obtener todo el espacio de trabajo autorizado para el usuario',
        security: authSecurity,
        responses: {
          200: { description: 'Estado completo del espacio de trabajo', content: jsonRef('Workspace') },
          401: errorRef('Inicia sesión para continuar'),
        },
      },
    },
    '/users': {
      post: {
        tags: ['Usuarios y Equipos'],
        summary: 'Crear cuenta de aprendiz o instructor (Instructor)',
        security: authSecurity,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', maxLength: 120 },
                  email: { type: 'string', format: 'email', maxLength: 254 },
                  role: { type: 'string', enum: ['learner', 'instructor'], default: 'learner' },
                  password: { type: 'string', minLength: 12, maxLength: 256 },
                  color: { type: 'string', maxLength: 32 },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Usuario creado', content: jsonRef('User') },
          400: errorRef('Datos inválidos'),
          401: errorRef('No autenticado'),
          403: errorRef('Requiere rol instructor'),
          409: errorRef('Ya existe una cuenta con ese correo'),
        },
      },
    },
    '/users/{id}': {
      patch: {
        tags: ['Usuarios y Equipos'],
        summary: 'Actualizar nombre, color o rol de una cuenta (Instructor)',
        security: authSecurity,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string', maxLength: 120 },
                  role: { type: 'string', enum: ['learner', 'instructor'] },
                  color: { type: 'string', maxLength: 32 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Usuario actualizado', content: jsonRef('User') },
          400: errorRef('No puedes cambiar tu propio rol de instructor o datos inválidos'),
          403: errorRef('Requiere rol instructor'),
          404: errorRef('Usuario no encontrado'),
        },
      },
    },
    '/teams': {
      post: {
        tags: ['Usuarios y Equipos'],
        summary: 'Crear equipo con integrantes y responsabilidades (Instructor)',
        security: authSecurity,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string', maxLength: 120 },
                  description: { type: 'string', maxLength: 1500 },
                  color: { type: 'string', maxLength: 32 },
                  members: { type: 'array', items: { $ref: '#/components/schemas/TeamMember' } },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Equipo creado', content: jsonRef('Team') },
          400: errorRef('Datos inválidos o integrantes repetidos'),
          403: errorRef('Requiere rol instructor'),
        },
      },
    },
    '/teams/{id}': {
      patch: {
        tags: ['Usuarios y Equipos'],
        summary: 'Actualizar equipo e integrantes (Instructor)',
        security: authSecurity,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string', maxLength: 120 },
                  description: { type: 'string', maxLength: 1500 },
                  color: { type: 'string', maxLength: 32 },
                  members: { type: 'array', items: { $ref: '#/components/schemas/TeamMember' } },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Equipo actualizado', content: jsonRef('Team') },
          403: errorRef('Requiere rol instructor'),
          404: errorRef('Equipo no encontrado'),
        },
      },
      delete: {
        tags: ['Usuarios y Equipos'],
        summary: 'Eliminar equipo sin proyectos asociados (Instructor)',
        security: authSecurity,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          204: { description: 'Equipo eliminado' },
          403: errorRef('Requiere rol instructor'),
          404: errorRef('Equipo no encontrado'),
          409: errorRef('El equipo tiene proyectos asignados'),
        },
      },
    },
    '/projects': {
      post: {
        tags: ['Proyectos'],
        summary: 'Crear proyecto formativo asignado a un equipo (Instructor)',
        security: authSecurity,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'teamId'],
                properties: {
                  name: { type: 'string', maxLength: 130 },
                  description: { type: 'string', maxLength: 2500 },
                  category: { type: 'string', maxLength: 80 },
                  teamId: { type: 'string' },
                  dueDate: { type: 'string', format: 'date', nullable: true },
                  status: { type: 'string', enum: ['active', 'paused', 'completed'] },
                  ficha: { type: 'string', maxLength: 40 },
                  sprint: { type: 'string', maxLength: 40 },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Proyecto creado', content: jsonRef('Project') },
          400: errorRef('Datos inválidos'),
          403: errorRef('Requiere rol instructor'),
          404: errorRef('Equipo no encontrado'),
        },
      },
    },
    '/projects/{id}': {
      patch: {
        tags: ['Proyectos'],
        summary: 'Actualizar proyecto, ficha, sprint o estado (Instructor)',
        security: authSecurity,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  category: { type: 'string' },
                  teamId: { type: 'string' },
                  dueDate: { type: 'string', format: 'date', nullable: true },
                  status: { type: 'string', enum: ['active', 'paused', 'completed'] },
                  ficha: { type: 'string' },
                  sprint: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Proyecto actualizado', content: jsonRef('Project') },
          403: errorRef('Requiere rol instructor'),
          404: errorRef('Proyecto o equipo no encontrado'),
        },
      },
      delete: {
        tags: ['Proyectos'],
        summary: 'Eliminar proyecto en cascada (Instructor)',
        security: authSecurity,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          204: { description: 'Proyecto eliminado' },
          403: errorRef('Requiere rol instructor'),
          404: errorRef('Proyecto no encontrado'),
        },
      },
    },
    '/tasks': {
      post: {
        tags: ['Tareas'],
        summary: 'Crear tarea en el tablero Kanban del proyecto',
        security: authSecurity,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['projectId', 'title'],
                properties: {
                  projectId: { type: 'string' },
                  title: { type: 'string', maxLength: 180 },
                  description: { type: 'string', maxLength: 8000 },
                  status: { type: 'string', enum: ['pending', 'in_progress', 'review', 'completed'] },
                  priority: { type: 'string', enum: ['low', 'medium', 'high'] },
                  assigneeId: { type: 'string', nullable: true },
                  dueDate: { type: 'string', format: 'date', nullable: true },
                  blockedReason: { type: 'string', maxLength: 600 },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Tarea creada', content: jsonRef('Task') },
          400: errorRef('Datos inválidos o responsable ajeno al equipo'),
          404: errorRef('Proyecto no accesible'),
        },
      },
    },
    '/tasks/{id}': {
      patch: {
        tags: ['Tareas'],
        summary: 'Actualizar tarea o mover entre columnas Kanban',
        security: authSecurity,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  status: { type: 'string', enum: ['pending', 'in_progress', 'review', 'completed'] },
                  priority: { type: 'string', enum: ['low', 'medium', 'high'] },
                  assigneeId: { type: 'string', nullable: true },
                  dueDate: { type: 'string', format: 'date', nullable: true },
                  blockedReason: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Tarea actualizada', content: jsonRef('Task') },
          400: errorRef('Datos inválidos'),
          404: errorRef('Tarea no encontrada o sin acceso'),
        },
      },
      delete: {
        tags: ['Tareas'],
        summary: 'Eliminar tarea del tablero',
        security: authSecurity,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          204: { description: 'Tarea eliminada' },
          404: errorRef('Tarea no encontrada o sin acceso'),
        },
      },
    },
    '/tasks/{id}/comments': {
      post: {
        tags: ['Tareas'],
        summary: 'Publicar comentario en una tarea',
        security: authSecurity,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', required: ['body'], properties: { body: { type: 'string', maxLength: 2000 } } } } },
        },
        responses: {
          201: { description: 'Comentario creado', content: jsonRef('TaskComment') },
          400: errorRef('Comentario inválido'),
          404: errorRef('Tarea no encontrada o sin acceso'),
        },
      },
    },
    '/deliverables': {
      post: {
        tags: ['Evidencias'],
        summary: 'Crear entregable de proyecto (Instructor)',
        security: authSecurity,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['projectId', 'title'],
                properties: {
                  projectId: { type: 'string' },
                  title: { type: 'string', maxLength: 160 },
                  description: { type: 'string', maxLength: 3000 },
                  dueDate: { type: 'string', format: 'date', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Entregable creado', content: jsonRef('Deliverable') },
          403: errorRef('Requiere rol instructor'),
          404: errorRef('Proyecto no encontrado'),
        },
      },
    },
    '/deliverables/{id}': {
      patch: {
        tags: ['Evidencias'],
        summary: 'Editar entregable existente (Instructor)',
        security: authSecurity,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { title: { type: 'string' }, description: { type: 'string' }, dueDate: { type: 'string', format: 'date', nullable: true } },
              },
            },
          },
        },
        responses: {
          200: { description: 'Entregable actualizado', content: jsonRef('Deliverable') },
          403: errorRef('Requiere rol instructor'),
          404: errorRef('Entregable no encontrado'),
        },
      },
      delete: {
        tags: ['Evidencias'],
        summary: 'Eliminar entregable y sus evidencias (Instructor)',
        security: authSecurity,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          204: { description: 'Entregable eliminado' },
          403: errorRef('Requiere rol instructor'),
          404: errorRef('Entregable no encontrado'),
        },
      },
    },
    '/evidences': {
      post: {
        tags: ['Evidencias'],
        summary: 'Subir evidencia (archivo binario <= 10 MB o enlace HTTPS)',
        security: authSecurity,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['deliverableId', 'title', 'url'],
                properties: {
                  deliverableId: { type: 'string' },
                  title: { type: 'string', maxLength: 160 },
                  description: { type: 'string', maxLength: 3000 },
                  url: { type: 'string', format: 'uri', example: 'https://github.com/equipo/repo' },
                },
              },
            },
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['deliverableId', 'title', 'file'],
                properties: {
                  deliverableId: { type: 'string' },
                  title: { type: 'string' },
                  description: { type: 'string' },
                  file: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Evidencia registrada', content: jsonRef('Evidence') },
          400: errorRef('Debe enviar un archivo o una URL HTTPS válida'),
          404: errorRef('Entregable no encontrado o sin acceso'),
          413: errorRef('El archivo supera el límite de 10 MB'),
        },
      },
    },
    '/evidences/{id}/file': {
      get: {
        tags: ['Evidencias'],
        summary: 'Descargar o previsualizar (?inline=1) archivo de evidencia',
        security: authSecurity,
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'inline', in: 'query', schema: { type: 'string', enum: ['1'] }, description: 'Entrega vista previa segura para texto, imágenes raster o PDF.' },
        ],
        responses: {
          200: { description: 'Contenido binario del archivo', content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } } },
          404: errorRef('Archivo no encontrado o sin permiso sobre el proyecto'),
        },
      },
    },
    '/evidences/{id}/review': {
      patch: {
        tags: ['Evidencias'],
        summary: 'Aprobar o solicitar cambios en una evidencia (Instructor)',
        security: authSecurity,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: { type: 'string', enum: ['approved', 'changes_requested'] },
                  reviewNote: { type: 'string', maxLength: 3000, description: 'Obligatorio cuando status=changes_requested' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Revisión guardada', content: jsonRef('Evidence') },
          400: errorRef('Observaciones requeridas al solicitar cambios'),
          403: errorRef('Requiere rol instructor'),
          404: errorRef('Evidencia no encontrada'),
        },
      },
    },
    '/evidences/{id}': {
      delete: {
        tags: ['Evidencias'],
        summary: 'Eliminar evidencia (autor si no aprobada, o instructor)',
        security: authSecurity,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          204: { description: 'Evidencia eliminada' },
          403: errorRef('No tienes permiso para eliminar esta evidencia'),
          404: errorRef('Evidencia no encontrada'),
        },
      },
    },
    '/ai/status': {
      get: {
        tags: ['Asistente IA'],
        summary: 'Consultar motor IA activo y políticas de cooldown/rate-limit',
        security: authSecurity,
        responses: {
          200: {
            description: 'Estado sin exponer claves secretas',
            content: jsonRef('AiStatus'),
          },
          401: errorRef('Sesión requerida'),
        },
      },
    },
    '/ai/config': {
      post: {
        tags: ['Asistente IA'],
        summary: 'Guardar o limpiar API Key cifrada de Google AI Studio en el espacio',
        security: authSecurity,
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', properties: { apiKey: { type: 'string' }, model: { type: 'string' }, clear: { type: 'boolean' } } } } },
        },
        responses: {
          200: { description: 'Configuración actualizada sin exponer la clave', content: jsonRef('AiStatus') },
          400: errorRef('API Key o modelo inválido'),
          401: errorRef('Sesión requerida'),
          403: errorRef('Requiere rol instructor'),
          429: errorRef('Cooldown o límite de solicitudes alcanzado'),
        },
      },
    },
    '/ai/models': {
      post: {
        tags: ['Asistente IA'],
        summary: 'Listar modelos Gemini gratuitos de texto (Lite) disponibles para la API Key',
        security: authSecurity,
        parameters: [{ name: 'x-gemini-api-key', in: 'header', required: false, schema: { type: 'string' } }],
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object', properties: { apiKey: { type: 'string' }, model: { type: 'string' } } } } },
        },
        responses: {
          200: { description: 'Lista filtrada de modelos de texto gratuitos sin video/imagen/audio' },
          401: errorRef('Sesión requerida'),
          403: errorRef('Requiere rol administrativo o clave personal'),
          429: errorRef('Cooldown o límite alcanzado'),
        },
      },
    },
    '/ai/test': {
      post: {
        tags: ['Asistente IA'],
        summary: 'Probar conexión con Google AI Studio usando clave del navegador, espacio o .env',
        security: authSecurity,
        parameters: [{ name: 'x-gemini-api-key', in: 'header', required: false, schema: { type: 'string' } }],
        requestBody: {
          required: false,
          content: { 'application/json': { schema: { type: 'object', properties: { apiKey: { type: 'string' }, model: { type: 'string' } } } } },
        },
        responses: {
          200: { description: 'Conexión exitosa con latencia en ms y modelos descubiertos' },
          400: errorRef('API Key ausente o rechazada por Google AI Studio'),
          401: errorRef('Sesión requerida'),
          403: errorRef('Requiere rol administrativo o clave personal'),
          429: errorRef('Límite gratuito temporal o cooldown alcanzado (incluye Retry-After)'),
          502: errorRef('Error de red o proveedor externo'),
        },
      },
    },
    '/ai/chat': {
      post: {
        tags: ['Asistente IA'],
        summary: 'Chatbot contextual por rol (Copiloto / Tutor) con defensa anti-prompt-injection',
        security: authSecurity,
        parameters: [{ name: 'x-gemini-api-key', in: 'header', required: false, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['message'],
                properties: {
                  message: { type: 'string', maxLength: 1500 },
                  projectId: { type: 'string' },
                  model: { type: 'string' },
                  history: { type: 'array', items: { type: 'object', properties: { role: { type: 'string' }, text: { type: 'string' } } } },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Respuesta contextual del rol y modelo usado' },
          400: errorRef('Mensaje inválido'),
          401: errorRef('Sesión requerida'),
          404: errorRef('Proyecto no accesible para el usuario'),
          429: errorRef('Cooldown o límite por minuto alcanzado (incluye Retry-After)'),
          502: errorRef('Proveedor de IA externo no disponible'),
        },
      },
    },
    '/ai': {
      post: {
        tags: ['Asistente IA'],
        summary: 'Generar borrador de historia de usuario o resumen de avance',
        security: authSecurity,
        parameters: [{ name: 'x-gemini-api-key', in: 'header', required: false, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['projectId', 'kind'],
                properties: {
                  projectId: { type: 'string' },
                  kind: { type: 'string', enum: ['story', 'summary'] },
                  prompt: { type: 'string', maxLength: 1500 },
                  from: { type: 'string', format: 'date' },
                  to: { type: 'string', format: 'date' },
                  model: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Texto generado por IA o plantilla contextual local',
            content: { 'application/json': { schema: { type: 'object', properties: { text: { type: 'string' }, model: { type: 'string' } } } } },
          },
          400: errorRef('Parámetros inválidos'),
          401: errorRef('Sesión requerida'),
          404: errorRef('Proyecto no accesible'),
          429: errorRef('Cooldown o límite por minuto alcanzado (incluye Retry-After)'),
          502: errorRef('Proveedor de IA externo no disponible'),
        },
      },
    },
    '/ai/drafts': {
      post: {
        tags: ['Asistente IA'],
        summary: 'Guardar borrador editado junto con su prompt',
        security: authSecurity,
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['projectId', 'kind', 'text'],
                properties: {
                  projectId: { type: 'string' },
                  kind: { type: 'string', enum: ['story', 'summary'] },
                  text: { type: 'string', maxLength: 15000 },
                  prompt: { type: 'string', maxLength: 1500 },
                  model: { type: 'string', maxLength: 100 },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Borrador guardado', content: jsonRef('AiDraft') },
          400: errorRef('Datos inválidos'),
          404: errorRef('Proyecto no accesible'),
        },
      },
    },
    '/ai/drafts/{id}': {
      delete: {
        tags: ['Asistente IA'],
        summary: 'Eliminar borrador guardado (autor o instructor)',
        security: authSecurity,
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          204: { description: 'Borrador eliminado' },
          403: errorRef('Solo el autor o un instructor puede eliminar este borrador'),
          404: errorRef('Borrador no encontrado'),
        },
      },
    },
  },
}

const docsHtml = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Forma · Documentación API REST (OpenAPI 3.0)</title>
  <style>
    :root {
      color-scheme: dark light;
      font-family: Inter, system-ui, sans-serif;
      --bg: oklch(0.145 0.018 286);
      --card: oklch(0.205 0.025 286);
      --border: oklch(0.305 0.028 286);
      --text: oklch(0.955 0.012 286);
      --muted: oklch(0.765 0.024 286);
      --primary: oklch(0.815 0.125 292);
      --secondary: oklch(0.835 0.105 162);
      background: var(--bg);
      color: var(--text);
    }
    @media (prefers-color-scheme: light) {
      :root {
        --bg: oklch(0.982 0.008 286);
        --card: oklch(0.948 0.012 286);
        --border: oklch(0.84 0.018 286);
        --text: oklch(0.19 0.022 286);
        --muted: oklch(0.41 0.025 286);
        --primary: oklch(0.47 0.165 292);
        --secondary: oklch(0.45 0.118 162);
      }
    }
    body { max-width: 1020px; margin: 0 auto; padding: 32px 20px 64px; line-height: 1.5; }
    h1 { margin: 0 0 8px; font-size: 2rem; color: var(--primary); }
    p.lead { color: var(--muted); margin: 0 0 24px; }
    .meta { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 28px; }
    .pill { padding: 6px 12px; border-radius: 999px; background: var(--card); border: 1px solid var(--border); font-size: .85rem; color: var(--muted); text-decoration: none; }
    .pill strong { color: var(--secondary); }
    .route { display: grid; grid-template-columns: 82px minmax(180px, 260px) 1fr; gap: 12px; align-items: center; padding: 12px 14px; margin-bottom: 8px; border-radius: 12px; background: var(--card); border: 1px solid var(--border); }
    .method { text-align: center; font-weight: 700; font-size: .78rem; padding: 4px 8px; border-radius: 8px; }
    .GET { background: color-mix(in oklch, var(--secondary) 18%, transparent); color: var(--secondary); }
    .POST { background: color-mix(in oklch, var(--primary) 20%, transparent); color: var(--primary); }
    .PATCH { background: oklch(0.835 0.095 62 / 0.18); color: oklch(0.835 0.095 62); }
    .DELETE { background: oklch(0.805 0.118 8 / 0.18); color: oklch(0.805 0.118 8); }
    code { font-family: ui-monospace, Consolas, monospace; font-size: .88rem; color: var(--text); }
    span.desc { color: var(--muted); font-size: .9rem; }
    @media (max-width: 680px) { .route { grid-template-columns: 76px 1fr; } span.desc { grid-column: 1 / -1; } }
  </style>
</head>
<body>
  <h1>Forma API REST</h1>
  <p class="lead">${openApiSpec.info.description}</p>
  <div class="meta">
    <span class="pill">OpenAPI <strong>${openApiSpec.openapi}</strong></span>
    <span class="pill">Versión <strong>${openApiSpec.info.version}</strong></span>
    <a class="pill" href="/api/openapi.json">Descargar <strong>openapi.json</strong></a>
    <a class="pill" href="/">Volver a <strong>Forma</strong></a>
  </div>
  ${Object.entries(openApiSpec.paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, def]) =>
      `<div class="route"><span class="method ${method.toUpperCase()}">${method.toUpperCase()}</span><code>/api${path}</code><span class="desc">${def.summary}</span></div>`
    )
  ).join('\n  ')}
</body>
</html>`

export function registerApiDocs(api) {
  api.get('/openapi.json', (req, res) => res.json(openApiSpec))
  api.get('/docs', (req, res) => {
    res.type('text/html; charset=utf-8').send(docsHtml)
  })
}
