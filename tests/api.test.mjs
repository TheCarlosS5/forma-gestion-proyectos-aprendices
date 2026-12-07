import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

process.env.PORT = '0'
process.env.HOST = '127.0.0.1'
process.env.PGLITE_DIR = 'memory://'
process.env.DEMO_MODE = 'true'
process.env.AI_API_KEY = ''
process.env.GEMINI_API_KEY = ''
process.env.FORMA_AI_COOLDOWN_MS = '0'

const { startServer } = await import('../server/index.js')
const { resetRateLimiters } = await import('../server/rateLimit.js')

async function request(baseUrl, path, { method = 'GET', json, body, cookie, headers: extraHeaders = {} } = {}) {
  const headers = { ...extraHeaders }
  if (cookie) headers.Cookie = cookie
  let payload = body
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(json)
  }
  const res = await fetch(`${baseUrl}${path}`, { method, headers, body: payload })
  const setCookie = res.headers.get('set-cookie')?.split(';')[0]
  const text = await res.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  return { status: res.status, data, cookie: setCookie, headers: res.headers }
}

test('API REST funcional, seguridad por roles, aislamiento y PostgreSQL en memoria', async () => {
  const { db, server } = await startServer()
  if (!server.listening) await once(server, 'listening')
  const { port } = server.address()
  const baseUrl = `http://127.0.0.1:${port}`

  try {
    const health = await request(baseUrl, '/api/health')
    assert.equal(health.status, 200)
    assert.equal(health.data.ok, true)
    assert.equal(health.data.db.connected, true)

    const openapi = await request(baseUrl, '/api/openapi.json')
    assert.equal(openapi.status, 200)
    assert.ok(openapi.data.paths['/projects'])

    const docsHtml = await request(baseUrl, '/api/docs')
    assert.equal(docsHtml.status, 200)
    assert.match(String(docsHtml.data), /Forma API REST/)

    const badLogin = await request(baseUrl, '/api/login', {
      method: 'POST',
      json: { email: 'instructor@forma.demo', password: 'WrongPassword123' },
    })
    assert.equal(badLogin.status, 401)

    const instLogin = await request(baseUrl, '/api/login', {
      method: 'POST',
      json: { email: 'instructor@forma.demo', password: 'FormaDemo2026!' },
    })
    assert.equal(instLogin.status, 200)
    const instCookie = instLogin.cookie

    const learnerLogin = await request(baseUrl, '/api/login', {
      method: 'POST',
      json: { email: 'aprendiz@forma.demo', password: 'FormaDemo2026!' },
    })
    assert.equal(learnerLogin.status, 200)
    const learnerCookie = learnerLogin.cookie

    const outsiderUser = await request(baseUrl, '/api/users', {
      method: 'POST',
      cookie: instCookie,
      json: { name: 'Externo API', email: 'externo.api@forma.demo', role: 'learner', password: 'FormaDemo2026!' },
    })
    assert.equal(outsiderUser.status, 201)

    const outsiderLogin = await request(baseUrl, '/api/login', {
      method: 'POST',
      json: { email: 'externo.api@forma.demo', password: 'FormaDemo2026!' },
    })
    const outsiderCookie = outsiderLogin.cookie

    const forbiddenProject = await request(baseUrl, '/api/projects', {
      method: 'POST',
      cookie: learnerCookie,
      json: { name: 'No autorizado', teamId: 'team-brote' },
    })
    assert.equal(forbiddenProject.status, 403)

    const team = await request(baseUrl, '/api/teams', {
      method: 'POST',
      cookie: instCookie,
      json: { name: 'Equipo API Test', members: [{ userId: 'demo-learner', responsibility: 'Backend' }] },
    })
    assert.equal(team.status, 201)

    const project = await request(baseUrl, '/api/projects', {
      method: 'POST',
      cookie: instCookie,
      json: { name: 'Proyecto API Test', description: 'Pruebas automatizadas', teamId: team.data.id, ficha: '2904112', sprint: 'Sprint 4' },
    })
    assert.equal(project.status, 201)

    const task = await request(baseUrl, '/api/tasks', {
      method: 'POST',
      cookie: learnerCookie,
      json: { projectId: project.data.id, title: 'Probar endpoints REST', priority: 'high', assigneeId: 'demo-learner' },
    })
    assert.equal(task.status, 201)

    const comment = await request(baseUrl, `/api/tasks/${task.data.id}/comments`, {
      method: 'POST',
      cookie: learnerCookie,
      json: { body: 'Pruebas unitarias ejecutadas.' },
    })
    assert.equal(comment.status, 201)

    const deliverable = await request(baseUrl, '/api/deliverables', {
      method: 'POST',
      cookie: instCookie,
      json: { projectId: project.data.id, title: 'Entrega API Sprint 4' },
    })
    assert.equal(deliverable.status, 201)

    const form = new FormData()
    form.append('deliverableId', deliverable.data.id)
    form.append('title', 'Evidencia SQL')
    form.append('file', new Blob(['SELECT 1;'], { type: 'text/plain' }), 'check.sql')
    const evidence = await request(baseUrl, '/api/evidences', {
      method: 'POST',
      cookie: learnerCookie,
      body: form,
    })
    assert.equal(evidence.status, 201)

    const outsiderDownload = await request(baseUrl, `/api/evidences/${evidence.data.id}/file`, { cookie: outsiderCookie })
    assert.equal(outsiderDownload.status, 404)

    const inlinePreview = await request(baseUrl, `/api/evidences/${evidence.data.id}/file?inline=1`, { cookie: learnerCookie })
    assert.equal(inlinePreview.status, 200)
    assert.equal(inlinePreview.data, 'SELECT 1;')

    const story = await request(baseUrl, '/api/ai', {
      method: 'POST',
      cookie: learnerCookie,
      json: { projectId: project.data.id, kind: 'story', prompt: 'Validar despliegue en Docker' },
    })
    assert.equal(story.status, 200)
    assert.match(story.data.text, /Criterios de aceptación/)

    const aiStatusInit = await request(baseUrl, '/api/ai/status', { cookie: learnerCookie })
    assert.equal(aiStatusInit.status, 200)
    assert.equal(aiStatusInit.data.provider, 'local')
    assert.ok(aiStatusInit.data.models.every(m => /lite/i.test(m) && !/veo|imagen|video|audio|tts/i.test(m)))

    const learnerConfigDenied = await request(baseUrl, '/api/ai/config', {
      method: 'POST',
      cookie: learnerCookie,
      json: { apiKey: 'AIzaSyDummyKeyForSecurityTest123456', model: 'gemini-3.5-flash-lite' },
    })
    assert.equal(learnerConfigDenied.status, 403)

    const instConfigSaved = await request(baseUrl, '/api/ai/config', {
      method: 'POST',
      cookie: instCookie,
      json: { apiKey: 'AIzaSyDummyKeyForSecurityTest123456', model: 'gemini-2.5-flash-lite' },
    })
    assert.equal(instConfigSaved.status, 200)
    assert.equal(instConfigSaved.data.provider, 'gemini')
    assert.equal(instConfigSaved.data.model, 'gemini-2.5-flash-lite')
    assert.equal(JSON.stringify(instConfigSaved.data).includes('AIzaSyDummyKey'), false)

    const instConfigCleared = await request(baseUrl, '/api/ai/config', {
      method: 'POST',
      cookie: instCookie,
      json: { clear: true },
    })
    assert.equal(instConfigCleared.status, 200)
    assert.equal(instConfigCleared.data.provider, 'local')

    const instChat = await request(baseUrl, '/api/ai/chat', {
      method: 'POST',
      cookie: instCookie,
      json: { message: '¿Qué evidencias faltan por revisar?', projectId: project.data.id },
    })
    assert.equal(instChat.status, 200)
    assert.equal(instChat.data.role, 'instructor')
    assert.equal(instChat.data.model, 'local-assistant')
    assert.match(instChat.data.reply, /revis|pendiente/i)

    const learnerChat = await request(baseUrl, '/api/ai/chat', {
      method: 'POST',
      cookie: learnerCookie,
      json: { message: '¿Qué tareas tengo pendientes?', projectId: project.data.id },
    })
    assert.equal(learnerChat.status, 200)
    assert.equal(learnerChat.data.role, 'learner')
    assert.match(learnerChat.data.reply, /tarea|proyecto/i)

    const outsiderChatDenied = await request(baseUrl, '/api/ai/chat', {
      method: 'POST',
      cookie: outsiderCookie,
      json: { message: 'Resumen', projectId: project.data.id },
    })
    assert.equal(outsiderChatDenied.status, 404)

    const delProject = await request(baseUrl, `/api/projects/${project.data.id}`, { method: 'DELETE', cookie: instCookie })
    assert.equal(delProject.status, 204)

    const delTeam = await request(baseUrl, `/api/teams/${team.data.id}`, { method: 'DELETE', cookie: instCookie })
    assert.equal(delTeam.status, 204)
  } catch (error) {
    console.error('API TEST ERROR:', error)
    throw error
  } finally {
    server.closeAllConnections?.()
    await new Promise(resolve => server.close(resolve))
    await db.close()
  }
})

test('Modo producción (DEMO_MODE=false) rechaza cuentas demo y autentica instructor y aprendiz reales', async () => {
  const script = `
    import assert from 'node:assert/strict';
    import { once } from 'node:events';
    const { startServer } = await import('./server/index.js');
    const { db, server } = await startServer();
    if (!server.listening) await once(server, 'listening');
    const { port } = server.address();
    const base = 'http://127.0.0.1:' + port;
    try {
      const sess = await fetch(base + '/api/session');
      const sessJson = await sess.json();
      assert.equal(sessJson.demo, false);
      assert.equal(sessJson.user, null);

      const demoAttempt = await fetch(base + '/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'instructor@forma.demo', password: 'FormaDemo2026!' }),
      });
      assert.equal(demoAttempt.status, 401);

      const instLogin = await fetch(base + '/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin.prod@sena.edu.co', password: 'ProdAdminPassword2026!' }),
      });
      assert.equal(instLogin.status, 200);
      const instCookie = instLogin.headers.get('set-cookie').split(';')[0];

      const createdUser = await fetch(base + '/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: instCookie },
        body: JSON.stringify({ name: 'Aprendiz Producción', email: 'aprendiz.prod@sena.edu.co', role: 'learner', password: 'ProdLearnerPassword2026!' }),
      });
      assert.equal(createdUser.status, 201);

      const learnerLogin = await fetch(base + '/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'aprendiz.prod@sena.edu.co', password: 'ProdLearnerPassword2026!' }),
      });
      assert.equal(learnerLogin.status, 200);
      assert.equal((await learnerLogin.json()).user.role, 'learner');
    } finally {
      server.closeAllConnections?.();
      await new Promise(resolve => server.close(resolve));
      await db.close();
    }
  `
  await execFileAsync(process.execPath, ['--input-type=module', '-e', script], {
    env: {
      ...process.env,
      PORT: '0',
      HOST: '127.0.0.1',
      PGLITE_DIR: 'memory://',
      DEMO_MODE: 'false',
      SEED_ADSO: 'false',
      ADMIN_EMAIL: 'admin.prod@sena.edu.co',
      ADMIN_PASSWORD: 'ProdAdminPassword2026!',
      ADMIN_NAME: 'Instructor Producción',
    },
  })
})

test('Seguridad, cooldowns reales (429 + Retry-After), cifrado, magic bytes, CSP PDF y CRUD completo', async () => {
  resetRateLimiters()
  const prevCooldown = process.env.FORMA_AI_COOLDOWN_MS
  process.env.FORMA_AI_COOLDOWN_MS = '3000'
  const { db, server } = await startServer()
  if (!server.listening) await once(server, 'listening')
  const { port } = server.address()
  const baseUrl = `http://127.0.0.1:${port}`

  try {
    // 1. OpenAPI contract check (>= 30 paths)
    const specRes = await request(baseUrl, '/api/openapi.json')
    assert.equal(specRes.status, 200)
    assert.ok(Object.keys(specRes.data.paths).length >= 30)

    // 2. Origin CSRF check & JSON array rejection
    const evilOrigin = await request(baseUrl, '/api/login', {
      method: 'POST',
      json: { email: 'instructor@forma.demo', password: 'FormaDemo2026!' },
      headers: { Origin: 'https://evil.example' },
    })
    assert.equal(evilOrigin.status, 403)

    const loginInst = await request(baseUrl, '/api/login', {
      method: 'POST',
      json: { email: 'instructor@forma.demo', password: 'FormaDemo2026!' },
    })
    assert.equal(loginInst.status, 200)
    const instCookie = loginInst.cookie

    const arrayBody = await request(baseUrl, '/api/projects', { method: 'POST', json: [], cookie: instCookie })
    assert.equal(arrayBody.status, 400)

    // 3. Cifrado AES-256-GCM en app_settings y clear: "false"
    const saveCfg = await request(baseUrl, '/api/ai/config', {
      method: 'POST',
      cookie: instCookie,
      json: { apiKey: 'AIzaSyTestSecretKey1234567890', model: 'gemini-2.5-flash-lite' },
    })
    assert.equal(saveCfg.status, 200)
    const stored = await db.query("SELECT value FROM app_settings WHERE key = 'gemini_api_key'")
    assert.ok(stored.rows[0]?.value?.startsWith('enc:v1:'))
    assert.ok(!stored.rows[0].value.includes('AIzaSyTestSecretKey'))

    resetRateLimiters()
    const notCleared = await request(baseUrl, '/api/ai/config', {
      method: 'POST',
      cookie: instCookie,
      json: { clear: 'false', model: 'gemini-2.5-flash-lite' },
    })
    assert.equal(notCleared.status, 200)
    assert.equal(notCleared.data.source, 'workspace')

    // Limpiar para que /api/ai use plantilla local
    resetRateLimiters()
    const cleared = await request(baseUrl, '/api/ai/config', { method: 'POST', cookie: instCookie, json: { clear: true } })
    assert.equal(cleared.status, 200)
    assert.equal(cleared.data.source, 'local')

    // 4. Cooldown real en IA (3s -> 429 + Retry-After)
    const ai1 = await request(baseUrl, '/api/ai', {
      method: 'POST',
      cookie: instCookie,
      json: { projectId: 'project-plantas', kind: 'story', prompt: 'Probar cooldown 1' },
    })
    assert.equal(ai1.status, 200)
    const ai2 = await request(baseUrl, '/api/ai', {
      method: 'POST',
      cookie: instCookie,
      json: { projectId: 'project-plantas', kind: 'story', prompt: 'Probar cooldown 2' },
    })
    assert.equal(ai2.status, 429)
    assert.equal(ai2.data.code, 'RATE_LIMITED')
    assert.ok(Number(ai2.headers.get('retry-after')) >= 1)

    // 5. CRUD faltantes + RBAC + Magic Bytes + PDF inline CSP
    const loginLearner = await request(baseUrl, '/api/login', {
      method: 'POST',
      json: { email: 'aprendiz@forma.demo', password: 'FormaDemo2026!' },
    })
    assert.equal(loginLearner.status, 200)
    const learnerCookie = loginLearner.cookie

    // Aprendiz no puede consultar /api/ai/models sin clave personal
    const modelsForbidden = await request(baseUrl, '/api/ai/models', { method: 'POST', cookie: learnerCookie, json: {} })
    assert.equal(modelsForbidden.status, 403)

    // PATCH /users/:id (no self-demotion)
    const selfDemote = await request(baseUrl, '/api/users/demo-instructor', {
      method: 'PATCH', cookie: instCookie, json: { role: 'learner' },
    })
    assert.equal(selfDemote.status, 400)

    const patchTeam = await request(baseUrl, '/api/teams/team-brote', {
      method: 'PATCH', cookie: instCookie, json: { description: 'Descripción actualizada en test' },
    })
    assert.equal(patchTeam.status, 200)

    const patchProj = await request(baseUrl, '/api/projects/project-plantas', {
      method: 'PATCH', cookie: instCookie, json: { sprint: 'Sprint 4' },
    })
    assert.equal(patchProj.status, 200)

    const patchDeliv = await request(baseUrl, '/api/deliverables/deliverable-plantas', {
      method: 'PATCH', cookie: instCookie, json: { title: 'Prototipo navegable v2' },
    })
    assert.equal(patchDeliv.status, 200)

    // Magic bytes falsos, archivo 0 bytes, URL privada
    const fakePdf = new FormData()
    fakePdf.append('deliverableId', 'deliverable-plantas')
    fakePdf.append('title', 'PDF falso')
    fakePdf.append('file', new Blob(['NOT_A_PDF'], { type: 'application/pdf' }), 'falso.pdf')
    assert.equal((await request(baseUrl, '/api/evidences', { method: 'POST', body: fakePdf, cookie: learnerCookie })).status, 400)

    const emptyFile = new FormData()
    emptyFile.append('deliverableId', 'deliverable-plantas')
    emptyFile.append('title', 'Archivo vacío')
    emptyFile.append('file', new Blob([], { type: 'text/plain' }), 'vacio.txt')
    assert.equal((await request(baseUrl, '/api/evidences', { method: 'POST', body: emptyFile, cookie: learnerCookie })).status, 400)

    const privUrl = await request(baseUrl, '/api/evidences', {
      method: 'POST', cookie: learnerCookie, json: { deliverableId: 'deliverable-plantas', title: 'Local', url: 'https://127.0.0.1/repo' },
    })
    assert.equal(privUrl.status, 400)

    // PDF real válido + CSP frame-ancestors 'self'
    const realPdf = new FormData()
    realPdf.append('deliverableId', 'deliverable-plantas')
    realPdf.append('title', 'PDF real válido')
    realPdf.append('file', new Blob(['%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF'], { type: 'application/pdf' }), 'valido.pdf')
    const createdPdf = await request(baseUrl, '/api/evidences', { method: 'POST', body: realPdf, cookie: learnerCookie })
    assert.equal(createdPdf.status, 201)
    const pdfInline = await fetch(`${baseUrl}/api/evidences/${createdPdf.data.id}/file?inline=1`, { headers: { Cookie: learnerCookie } })
    assert.equal(pdfInline.status, 200)
    assert.ok(pdfInline.headers.get('content-security-policy')?.includes("frame-ancestors 'self'"))

    // Review changes_requested sin nota -> 400; con nota -> 200; delete -> 204
    assert.equal((await request(baseUrl, `/api/evidences/${createdPdf.data.id}/review`, {
      method: 'PATCH', cookie: instCookie, json: { status: 'changes_requested', reviewNote: '' },
    })).status, 400)
    assert.equal((await request(baseUrl, `/api/evidences/${createdPdf.data.id}/review`, {
      method: 'PATCH', cookie: instCookie, json: { status: 'changes_requested', reviewNote: 'Falta portada' },
    })).status, 200)
    assert.equal((await request(baseUrl, `/api/evidences/${createdPdf.data.id}`, {
      method: 'DELETE', cookie: learnerCookie,
    })).status, 204)

    // Aprendiz no puede borrar tarea asignada a otro (project-plantas-task-0 pertenece a demo-learner; probemos con task de demo-lucia en project-aula)
    const taskLucia = await request(baseUrl, '/api/tasks/project-aula-task-0', { method: 'DELETE', cookie: learnerCookie })
    assert.equal(taskLucia.status, 403)

    // Rate limit en /api/login
    resetRateLimiters()
    let got429 = false
    for (let i = 0; i < 16; i++) {
      const r = await request(baseUrl, '/api/login', {
        method: 'POST', json: { email: `brute-${i}@forma.demo`, password: 'WrongPassword123!' },
      })
      if (r.status === 429) {
        got429 = true
        assert.ok(Number(r.headers.get('retry-after')) >= 1)
        assert.ok(r.headers.get('x-ratelimit-limit'))
        break
      }
    }
    assert.ok(got429)

    // Logout
    assert.equal((await request(baseUrl, '/api/logout', { method: 'POST', cookie: instCookie })).status, 204)
  } finally {
    process.env.FORMA_AI_COOLDOWN_MS = prevCooldown
    server.closeAllConnections?.()
    await new Promise(resolve => server.close(resolve))
    await db.close()
  }
})

test('DEMO_MODE=false con SEED_ADSO=true no falla por FK y bloquea cuentas demo/adso', async () => {
  const script = `
    import assert from 'node:assert/strict';
    import { once } from 'node:events';
    const { startServer } = await import('./server/index.js');
    const { db, server } = await startServer();
    if (!server.listening) await once(server, 'listening');
    const { port } = server.address();
    const base = 'http://127.0.0.1:' + port;
    try {
      const adsoAttempt = await fetch(base + '/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'carlos.mendoza@sena.edu.co', password: 'FormaDemo2026!' }),
      });
      assert.equal(adsoAttempt.status, 401);

      const adminLogin = await fetch(base + '/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin.adso@sena.edu.co', password: 'ProdAdsoPassword2026!' }),
      });
      assert.equal(adminLogin.status, 200);
    } finally {
      server.closeAllConnections?.();
      await new Promise(resolve => server.close(resolve));
      await db.close();
    }
  `
  await execFileAsync(process.execPath, ['--input-type=module', '-e', script], {
    env: {
      ...process.env,
      PORT: '0',
      HOST: '127.0.0.1',
      PGLITE_DIR: 'memory://',
      DEMO_MODE: 'false',
      SEED_ADSO: 'true',
      ADMIN_EMAIL: 'admin.adso@sena.edu.co',
      ADMIN_PASSWORD: 'ProdAdsoPassword2026!',
      ADMIN_NAME: 'Admin ADSO',
    },
  })
})
