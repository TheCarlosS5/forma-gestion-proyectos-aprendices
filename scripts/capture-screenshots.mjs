import { once } from 'node:events'
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

process.env.PORT = '0'
process.env.HOST = '127.0.0.1'
process.env.PGLITE_DIR = 'memory://'
process.env.DEMO_MODE = 'true'
process.env.SEED_ADSO = 'true'
process.env.FORMA_AI_COOLDOWN_MS = '0'
process.env.AI_API_KEY = ''
process.env.GEMINI_API_KEY = ''

const { startServer } = await import('../server/index.js')

mkdirSync('docs/prototipo-capturas', { recursive: true })

const { db, server } = await startServer()
if (!server.listening) await once(server, 'listening')
const { port } = server.address()
const baseUrl = `http://127.0.0.1:${port}`

const executablePath = process.env.FORMA_BROWSER_PATH || undefined
const browser = await chromium.launch({ executablePath, headless: true })

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })
  const page = await context.newPage()

  await page.goto(baseUrl)
  await page.getByRole('heading', { name: /Hola,/ }).waitFor()
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'docs/prototipo-capturas/01-dashboard.png' })

  await page.goto(`${baseUrl}/#/proyectos`)
  await page.getByRole('heading', { name: 'Proyectos', exact: true }).waitFor()
  await page.waitForTimeout(350)
  await page.screenshot({ path: 'docs/prototipo-capturas/02-proyectos.png' })

  await page.goto(`${baseUrl}/#/tareas`)
  await page.getByRole('heading', { name: 'Tareas', exact: true }).waitFor()
  await page.waitForTimeout(350)
  await page.screenshot({ path: 'docs/prototipo-capturas/03-kanban.png' })

  await page.goto(`${baseUrl}/#/equipos`)
  await page.getByRole('heading', { name: 'Equipos', exact: true }).waitFor()
  await page.waitForTimeout(350)
  await page.screenshot({ path: 'docs/prototipo-capturas/04-equipos.png' })

  await page.goto(`${baseUrl}/#/evidencias`)
  await page.getByRole('heading', { name: 'Evidencias', exact: true }).waitFor()
  await page.waitForTimeout(350)
  await page.screenshot({ path: 'docs/prototipo-capturas/05-evidencias-desktop.png' })

  await page.goto(`${baseUrl}/#/asistente`)
  await page.getByRole('heading', { name: 'Asistente IA', exact: true }).waitFor()
  await page.waitForTimeout(350)
  await page.screenshot({ path: 'docs/prototipo-capturas/07-asistente-ia.png' })

  // 10: Configuración Google AI Studio
  await page.getByRole('button', { name: 'Configurar Google AI Studio' }).click()
  await page.getByLabel('API Key de Google AI Studio (gratuita)').waitFor()
  await page.waitForTimeout(250)
  await page.screenshot({ path: 'docs/prototipo-capturas/10-config-google-ai-studio.png' })

  // 08: Dashboard en tema claro OKLCH
  await page.goto(baseUrl)
  await page.getByRole('heading', { name: /Hola,/ }).waitFor()
  await page.getByRole('button', { name: 'Cambiar tema visual' }).click()
  await page.waitForTimeout(350)
  await page.screenshot({ path: 'docs/prototipo-capturas/08-dashboard-tema-claro.png' })

  // Volver a oscuro y capturar Chatbot por rol (09)
  await page.getByRole('button', { name: 'Cambiar tema visual' }).click()
  await page.getByRole('button', { name: /Copiloto IA|Tutor IA/ }).click()
  const chat = page.getByRole('complementary', { name: 'Chatbot por rol' })
  await chat.waitFor()
  await chat.getByRole('button', { name: '¿Qué evidencias están pendientes por revisar?' }).click()
  await chat.getByText('Respuesta local · PostgreSQL').waitFor()
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'docs/prototipo-capturas/09-chatbot-roles.png' })

  // 06: Evidencias móvil 390px
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  const mobilePage = await mobileCtx.newPage()
  await mobilePage.goto(`${baseUrl}/#/evidencias/proj-adso-inventarios`)
  await mobilePage.getByRole('heading', { name: 'Evidencias', exact: true }).waitFor()
  await mobilePage.waitForTimeout(350)
  await mobilePage.screenshot({ path: 'docs/prototipo-capturas/06-evidencias-movil-390px.png' })
  await mobileCtx.close()
  await context.close()
  console.log('10 capturas generadas correctamente en docs/prototipo-capturas/')
} finally {
  await browser.close()
  server.closeAllConnections?.()
  await new Promise(resolve => server.close(resolve))
  await db.close()
}
