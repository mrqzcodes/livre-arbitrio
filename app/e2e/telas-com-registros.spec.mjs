// VF-14: as telas com registros no Chromium real, no build de produção. O
// jsdom não pega erro do navegador (ex.: estilo em lista dentro de Link asChild).
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from './apoio.mjs';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const arquivoFicticio = join(
  mkdtempSync(join(tmpdir(), 'livre-arbitrio-')),
  'registros.json',
);
// 200 registros, semente 1: dia final 2026-12-15, com escolhas aguardando
// (mais de um pedido de retorno) e escolhas antes do prazo.
execFileSync(
  process.execPath,
  [
    join(raiz, 'scripts', 'gerar-registros-ficticios.mjs'),
    arquivoFicticio,
    '200',
    '1',
  ],
  { stdio: 'ignore' },
);

test('telas com registros abrem, com pedidos de retorno e console limpo', async ({
  page: pagina,
}) => {
  await pagina.clock.setFixedTime(new Date('2026-12-16T12:00:00-03:00'));
  await pagina.goto('/');
  await pagina.getByRole('button', { name: 'Começar' }).click();
  await expect(pagina).toHaveURL(/\/meu-diario$/);

  await pagina.goto('/privacidade-e-dados/importar');
  const [seletor] = await Promise.all([
    pagina.waitForEvent('filechooser'),
    pagina.getByRole('button', { name: 'Escolher arquivo' }).click(),
  ]);
  await seletor.setFiles(arquivoFicticio);
  await expect(pagina.getByText('Importação concluída')).toBeVisible();

  // Cabeçalho das três abas, com o link das outras escolhas aguardando.
  await pagina.goto('/meu-diario/linha-do-tempo');
  await expect(
    pagina.getByRole('heading', { name: 'Como foram suas escolhas?' }),
  ).toBeVisible();
  await expect(
    pagina.getByRole('link', { name: /^Mais \d+ escolhas aguardando/ }),
  ).toBeVisible();
  await expect(pagina.getByRole('heading', { level: 2 }).nth(1)).toBeVisible();

  await pagina.getByRole('link', { name: 'Calendário' }).click();
  await expect(pagina).toHaveURL(/\/meu-diario\/calendario$/);
  await expect(
    pagina.getByRole('link', { name: /^Mais \d+ escolhas aguardando/ }),
  ).toBeVisible();

  await pagina.getByRole('link', { name: 'Evolução' }).click();
  await expect(pagina).toHaveURL(/\/meu-diario\/evolucao$/);
  await expect(
    pagina.getByRole('link', { name: /^Mais \d+ escolhas aguardando/ }),
  ).toBeVisible();

  await pagina
    .getByRole('link', { name: /^Mais \d+ escolhas aguardando/ })
    .click();
  await expect(pagina).toHaveURL(/\/escolhas-e-retornos$/);
  await expect(
    pagina.getByRole('heading', { name: 'Escolhas e retornos' }),
  ).toBeVisible();
  await expect(
    pagina.getByRole('heading', { name: 'Antes do prazo' }),
  ).toBeVisible();

  // Registro aberto de uma escolha antes do prazo: links de ação.
  const cartoes = pagina.getByRole('link', { name: /Retorno em/ });
  await cartoes.first().click();
  await expect(pagina).toHaveURL(/\/registro/);
  await expect(
    pagina.getByRole('link', { name: 'Responder antes do prazo' }),
  ).toBeVisible();
  await expect(
    pagina.getByRole('link', { name: 'Apagar pedido de retorno' }),
  ).toBeVisible();
});
