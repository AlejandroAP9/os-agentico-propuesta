import { defineConfig, devices } from '@playwright/test';

/**
 * Recorridos de punta a punta en tres perfiles: Chromium en celular y escritorio, y WebKit en celular (iPhone).
 * Sin PW_BASE_URL levanta su propio servidor de desarrollo en el puerto 4331 (o reutiliza uno ya abierto).
 * Con PW_BASE_URL prueba un despliegue: `PW_BASE_URL=https://os-agentico-propuesta-weld.vercel.app npm run test:e2e`.
 */
const { env } = (globalThis as typeof globalThis & { process: { env: Record<string, string | undefined> } }).process;
const base = env['PW_BASE_URL'];
const movil = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: { timeout: 12_000 },
  retries: env['CI'] ? 1 : 0,
  reporter: env['CI'] ? [['list'], ['html', { open: 'never' }]] : 'list',
  // Los service workers se bloquean por defecto: Playwright no ve las peticiones que pasan por ellos.
  // La PWA se prueba aparte, en tests/e2e/pwa.spec.ts, con serviceWorkers: 'allow'.
  use: { baseURL: base ?? 'http://localhost:4331', trace: 'retain-on-failure', serviceWorkers: 'block' },
  ...(base
    ? {}
    : {
        webServer: {
          command: 'npm run dev',
          url: 'http://localhost:4331/demo/hoy/',
          reuseExistingServer: !env['CI'],
          timeout: 120_000,
        },
      }),
  projects: [
    { name: 'chromium-movil', use: { ...movil, browserName: 'chromium' } },
    { name: 'chromium-escritorio', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    { name: 'webkit-movil', use: { ...devices['iPhone 13']!, ...movil, browserName: 'webkit' } },
  ],
});
