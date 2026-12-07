import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4312';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  use: {
    baseURL,
    trace: 'retain-on-failure',
    launchOptions: { executablePath: process.env.FORMA_BROWSER_PATH },
  },
  webServer: {
    command: 'node scripts/dev.mjs',
    url: baseURL + '/api/health',
    timeout: 60_000,
    env: {
      PORT: '4313',
      WEB_PORT: '4312',
      HOST: '127.0.0.1',
      DEMO_MODE: 'true',
      DATABASE_URL: '',
      PGLITE_DIR: 'memory://',
      AI_API_KEY: '',
      OPENAI_API_KEY: '',
      FORMA_AI_COOLDOWN_MS: '0',
    },
  },
});
