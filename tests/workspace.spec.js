import { expect, test } from '@playwright/test';

const demoPassword = 'FormaDemo2026!';

async function login(client, email, password = demoPassword) {
  await json(await client.post('/api/login', { data: { email, password } }), 200);
}

async function json(response, status) {
  expect(response.status(), await response.text()).toBe(status);
  return response.json();
}

test('creates a project and moves a task through the dashboard and Kanban', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Hola, Valentina.' })).toBeVisible();
  await page.getByRole('link', { name: 'Nuevo proyecto' }).click();

  const dialog = page.getByRole('dialog', { name: 'Nuevo proyecto' });
  await dialog.getByLabel('Nombre del proyecto').fill('Proyecto desde la interfaz');
  await dialog.getByLabel('Objetivo del proyecto').fill('Organizar un prototipo para su revisión');
  await dialog.getByLabel('Equipo responsable').selectOption({ label: 'Equipo Brote' });
  await dialog.getByRole('button', { name: 'Crear proyecto' }).click();
  await expect(page.getByRole('heading', { name: 'Proyecto desde la interfaz' })).toBeVisible();

  await page.getByRole('button', { name: 'Nueva tarea' }).click();
  const taskDialog = page.getByRole('dialog', { name: 'Nueva tarea' });
  await taskDialog.getByLabel('Título').fill('Diseñar el prototipo');
  await taskDialog.getByRole('button', { name: 'Crear tarea' }).click();
  await expect(page.getByRole('region', { name: 'Pendiente' }).getByText('Diseñar el prototipo')).toBeVisible();
  await page.getByRole('button', { name: 'Opciones de Diseñar el prototipo' }).click();
  await page.getByRole('button', { name: 'En proceso', exact: true }).click();
  await expect(page.getByRole('region', { name: 'En proceso' }).getByText('Diseñar el prototipo')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('region', { name: 'En proceso' }).getByText('Diseñar el prototipo')).toBeVisible();
  const originalCard = page.getByRole('article').filter({ hasText: 'Diseñar el prototipo' });
  await originalCard.dragTo(page.getByRole('region', { name: 'En revisión' }));
  await expect(page.getByRole('region', { name: 'En revisión' }).getByText('Diseñar el prototipo')).toBeVisible();
  expect(errors).toEqual([]);
});

test('shows mobile navigation and keeps all screens including Kanban and Evidences within 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/proyectos/project-plantas');
  await expect(page.getByRole('heading', { name: 'Plantas en Casa' })).toBeVisible();
  await page.getByLabel('Columna del tablero').selectOption('review');
  await expect(page.getByRole('region', { name: 'En revisión' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  for (const hash of ['/', '/#/proyectos', '/#/tareas', '/#/equipos', '/#/evidencias', '/#/evidencias/proj-adso-inventarios', '/#/asistente']) {
    await page.goto(hash);
    await expect(page.locator('#main-content')).toBeVisible();
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth, `Horizontal overflow on ${hash}`).toBeLessThanOrEqual(390);
  }

  await page.getByRole('button', { name: /Copiloto IA|Tutor IA/ }).click();
  const chatPanel = page.getByRole('complementary', { name: 'Chatbot por rol' });
  await expect(chatPanel).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await chatPanel.getByRole('button', { name: 'Cerrar chatbot' }).click();
  await expect(chatPanel).toBeHidden();
});

test('onboards a learner and preserves the explicit signed-out state', async ({ page }) => {
  await page.goto('/#/equipos');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  const account = page.getByRole('dialog', { name: 'Crear cuenta' });
  await account.getByLabel('Nombre completo').fill('Sofía Pruebas');
  await account.getByLabel('Correo electrónico').fill('sofia-pruebas@forma.demo');
  await account.getByLabel('Contraseña (mínimo 12 caracteres)').fill(demoPassword);
  await account.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(account).toBeHidden();
  await page.getByRole('button', { name: 'Nuevo equipo' }).click();
  const team = page.getByRole('dialog', { name: 'Nuevo equipo' });
  await team.getByLabel('Nombre del equipo').fill('Equipo de pruebas');
  await team.getByLabel('Integrantes').selectOption({ label: 'Sofía Pruebas · Aprendiz' });
  await team.getByRole('button', { name: 'Añadir' }).click();
  await team.getByLabel('Responsabilidad de Sofía Pruebas').fill('Validación');
  await team.getByRole('button', { name: 'Crear equipo' }).click();
  await expect(page.getByRole('heading', { name: 'Equipo de pruebas' })).toBeVisible();

  await page.getByLabel('Cuenta de Valentina Ruiz').click();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  await page.reload();
  await page.getByLabel('Correo electrónico').fill('sofia-pruebas@forma.demo');
  await page.getByLabel('Contraseña').fill(demoPassword);
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Hola, Sofía.' })).toBeVisible();
  await page.goto('/#/equipos');
  await expect(page.getByRole('heading', { name: 'Equipo de pruebas' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Crear cuenta' })).toHaveCount(0);
});

test('submits a learner evidence, reviews it, and saves an editable story', async ({ page }) => {
  await page.goto('/#/evidencias/project-plantas');
  await page.getByLabel('Cuenta de Valentina Ruiz').click();
  await page.getByRole('button', { name: 'Entrar como aprendiz' }).click();
  await expect(page.getByLabel('Cuenta de Mateo Gómez')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Hola, Mateo.' })).toBeVisible();
  await page.goto('/#/evidencias/project-plantas');
  await page.getByRole('button', { name: 'Subir evidencia', exact: true }).click();

  const upload = page.getByRole('dialog', { name: 'Subir evidencia' });
  await upload.getByLabel('Título').fill('Informe desde la interfaz');
  await upload.getByLabel('Seleccionar archivo').setInputFiles({
    name: 'informe.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Informe de revisión'),
  });
  await upload.getByRole('button', { name: 'Enviar evidencia' }).click();
  const evidence = page.getByRole('article').filter({ hasText: 'Informe desde la interfaz' });
  await expect(evidence).toBeVisible();
  await expect(evidence.getByRole('button', { name: 'Revisar' })).toHaveCount(0);

  await page.getByLabel('Cuenta de Mateo Gómez').click();
  await page.getByRole('button', { name: 'Entrar como instructor' }).click();
  await expect(page.getByRole('heading', { name: 'Hola, Valentina.' })).toBeVisible();
  await page.goto('/#/evidencias/project-plantas');
  await evidence.getByRole('button', { name: 'Revisar' }).click();
  const review = page.getByRole('dialog', { name: 'Revisar evidencia' });
  await review.getByLabel('Observaciones (opcional)').fill('Cumple con lo solicitado.');
  await review.getByRole('button', { name: 'Guardar revisión' }).click();
  await expect(evidence.getByText('Cumple con lo solicitado.', { exact: false })).toBeVisible();

  await page.goto('/#/asistente/project-plantas');
  await expect(page.getByText('Motor activo: Plantilla contextual local')).toBeVisible();
  await page.getByRole('button', { name: 'Configurar Google AI Studio' }).click();
  await expect(page.getByLabel('API Key de Google AI Studio (gratuita)')).toBeVisible();
  await page.getByRole('button', { name: 'Ocultar configuración' }).click();
  await page.getByLabel('Contexto adicional (opcional)').fill('Consultar las evidencias del proyecto');
  await page.getByRole('button', { name: 'Generar borrador' }).click();
  const draft = page.getByLabel('Contenido del borrador');
  await expect(draft).toHaveValue(/criterios/i);
  await draft.fill('Como aprendiz, quiero ver mis evidencias para confirmar la entrega.');
  await page.getByRole('button', { name: 'Guardar borrador' }).click();
  await expect(page.getByRole('heading', { name: 'Borradores guardados' })).toBeVisible();
  await page.getByRole('button', { name: 'Convertir en tarea' }).click();
  const convert = page.getByRole('dialog', { name: 'Crear tarea desde la historia' });
  await convert.getByLabel('Título').fill('Consultar mis evidencias');
  await convert.getByRole('button', { name: 'Crear tarea' }).click();
  await expect(convert).toBeHidden();
  await page.goto('/#/proyectos/project-plantas');
  await expect(page.getByRole('region', { name: 'Pendiente' }).getByText('Consultar mis evidencias')).toBeVisible();

  await page.getByRole('button', { name: 'Consultar mis evidencias', exact: true }).click();
  const taskModal = page.getByRole('dialog', { name: 'Editar tarea' });
  await taskModal.getByPlaceholder('Escribe un avance o comentario…').fill('Primer comentario desde Playwright.');
  await taskModal.getByRole('button', { name: 'Enviar' }).click();
  await expect(taskModal.getByText('Primer comentario desde Playwright.')).toBeVisible();
  await taskModal.getByRole('button', { name: 'Cerrar' }).click();

  await page.getByRole('button', { name: 'Copiloto IA' }).click();
  const chat = page.getByRole('complementary', { name: 'Chatbot por rol' });
  await expect(chat.getByRole('heading', { name: 'Copiloto Instructor' })).toBeVisible();
  await chat.getByRole('button', { name: '¿Qué evidencias están pendientes por revisar?' }).click();
  await expect(chat.getByText('Respuesta local · PostgreSQL')).toBeVisible();
  await chat.getByRole('button', { name: 'Cerrar chatbot' }).click();

  await page.getByLabel('Cuenta de Valentina Ruiz').click();
  await page.getByRole('button', { name: 'Entrar como aprendiz' }).click();
  await page.getByRole('button', { name: 'Tutor IA' }).click();
  await expect(chat.getByRole('heading', { name: 'Tutor Aprendiz' })).toBeVisible();
  await chat.getByRole('button', { name: '¿Cuáles son mis tareas pendientes o bloqueadas?' }).click();
  await expect(chat.getByText('Respuesta local · PostgreSQL')).toBeVisible();
});

test('records project work, enforces membership, and drafts from project records', async ({ playwright, baseURL }) => {
  const instructor = await playwright.request.newContext({ baseURL });
  const learner = await playwright.request.newContext({ baseURL });
  const outsider = await playwright.request.newContext({ baseURL });

  try {
    await login(instructor, 'instructor@forma.demo');
    await login(learner, 'aprendiz@forma.demo');
    const { user } = await json(await learner.get('/api/session'), 200);
    const outsiderEmail = `externo-${Date.now()}@forma.demo`;
    await json(await instructor.post('/api/users', {
      data: { name: 'Aprendiz Externo', email: outsiderEmail, password: demoPassword, role: 'learner' },
    }), 201);
    await login(outsider, outsiderEmail);

    const team = await json(await instructor.post('/api/teams', {
      data: { name: 'Equipo Verificación', members: [{ userId: user.id, responsibility: 'Desarrollo' }] },
    }), 201);
    const project = await json(await instructor.post('/api/projects', {
      data: { name: 'Proyecto Verificación', description: 'Organizar entregas del equipo', teamId: team.id },
    }), 201);
    const task = await json(await learner.post('/api/tasks', {
      data: { projectId: project.id, title: 'Validar evidencia del prototipo', assigneeId: user.id },
    }), 201);
    for (const status of ['in_progress', 'review', 'completed']) {
      const client = status === 'completed' ? instructor : learner;
      const updated = await json(await client.patch(`/api/tasks/${task.id}`, { data: { status } }), 200);
      expect(updated.status).toBe(status);
    }

    const deliverable = await json(await instructor.post('/api/deliverables', {
      data: { projectId: project.id, title: 'Prototipo' },
    }), 201);
    const evidence = await json(await learner.post('/api/evidences', {
      multipart: {
        deliverableId: deliverable.id,
        title: 'Informe de pruebas',
        file: { name: 'pruebas.txt', mimeType: 'text/plain', buffer: Buffer.from('Pruebas completadas') },
      },
    }), 201);
    expect((await outsider.get(`/api/evidences/${evidence.id}/file`)).ok()).toBe(false);
    expect((await learner.patch(`/api/evidences/${evidence.id}/review`, {
      data: { status: 'approved' },
    })).status()).toBe(403);
    const reviewed = await json(await instructor.patch(`/api/evidences/${evidence.id}/review`, {
      data: { status: 'approved', reviewNote: 'Cumple con el entregable.' },
    }), 200);
    expect(reviewed.status).toBe('approved');
    expect(await (await learner.get(`/api/evidences/${evidence.id}/file`)).text()).toBe('Pruebas completadas');

    const workspace = await json(await learner.get('/api/workspace'), 200);
    expect(workspace.projects.find(item => item.id === project.id)).toMatchObject({ progress: 100, completedTasks: 1 });
    expect(workspace.evidences.find(item => item.id === evidence.id)).toMatchObject({ status: 'approved' });
    const externalWorkspace = await json(await outsider.get('/api/workspace'), 200);
    expect(externalWorkspace.projects.map(item => item.id)).not.toContain(project.id);

    const story = await json(await learner.post('/api/ai', {
      data: { projectId: project.id, kind: 'story', prompt: 'Consultar las entregas del equipo' },
    }), 200);
    expect(story.text).toMatch(/como|criterios/i);
    expect(story.model).toBe('local-template');
    const summary = await json(await learner.post('/api/ai', {
      data: { projectId: project.id, kind: 'summary' },
    }), 200);
    expect(summary.text).toContain('Validar evidencia del prototipo');

    const comment = await json(await learner.post(`/api/tasks/${task.id}/comments`, {
      data: { body: 'Evidencia verificada con pruebas funcionales.' },
    }), 201);
    expect(comment.body).toBe('Evidencia verificada con pruebas funcionales.');

    const inlineFile = await learner.get(`/api/evidences/${evidence.id}/file?inline=1`);
    expect(inlineFile.status()).toBe(200);
    expect(await inlineFile.text()).toBe('Pruebas completadas');

    const draft = await json(await learner.post('/api/ai/drafts', {
      data: { projectId: project.id, kind: 'story', text: story.text, prompt: 'Consultar las entregas del equipo', model: story.model },
    }), 201);
    expect(draft.prompt).toBe('Consultar las entregas del equipo');

    expect((await learner.delete(`/api/ai/drafts/${draft.id}`)).status()).toBe(204);
    expect((await instructor.delete(`/api/tasks/${task.id}`)).status()).toBe(204);
    expect((await instructor.delete(`/api/deliverables/${deliverable.id}`)).status()).toBe(204);
    expect((await instructor.delete(`/api/projects/${project.id}`)).status()).toBe(204);
    expect((await instructor.delete(`/api/teams/${team.id}`)).status()).toBe(204);
  } finally {
    await Promise.all([instructor.dispose(), learner.dispose(), outsider.dispose()]);
  }
});
