import { defineConfig } from 'vitest/config';

// Vitest sólo corre las pruebas de contrato. Los recorridos de navegador (tests/e2e) son de Playwright: `npm run test:e2e`.
export default defineConfig({
  test: {
    include: ['tests/contratos/**/*.test.ts'],
    environment: 'node',
    // Los contratos leen las hojas originales vía ?raw.
    css: { include: [/\.css\?raw$/] },
  },
});
