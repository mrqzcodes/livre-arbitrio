import { defineConfig, devices } from '@playwright/test';

const porta = Number(process.env.PORTA_E2E ?? 4173);

// Testes contra o build de produção (app/dist), servido com os cabeçalhos do
// vercel.json. Rode `npm run e2e` na raiz: ele faz o build antes.
export default defineConfig({
  testDir: 'e2e',
  // Com PASTA_DO_SITE, roda só a prova de movimento (RD-01), que pede um build
  // com o catálogo: `npm run prova-de-movimento` em app/.
  testMatch: process.env.PASTA_DO_SITE ? '**/*.prova.mjs' : '**/*.spec.mjs',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://127.0.0.1:${porta}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node e2e/servidor-de-producao.mjs',
    url: `http://127.0.0.1:${porta}/`,
    reuseExistingServer: false,
  },
});
