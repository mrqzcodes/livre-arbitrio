// QA-02: zoom de 200% e movimento reduzido no Chromium real.
// Zoom de 200% em janela de 1280 px equivale a 640 px de largura; no celular,
// 320 px. O cabeçalho de Calendário e Evolução é conferido também em 959 e
// 960 px, de um lado e do outro da passagem para duas colunas.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditar } from './apoio-acessibilidade.mjs';
import { expect, test } from './apoio.mjs';
import { entrarPeloComecar, fixarDataEHora, fusoDosTestes } from './passos.mjs';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
let pastaTemporaria;
let arquivoFicticio;

const excecoes = [];

test.beforeAll(() => {
  pastaTemporaria = mkdtempSync(join(tmpdir(), 'livre-arbitrio-'));
  arquivoFicticio = join(pastaTemporaria, 'registros.json');
  execFileSync(
    process.execPath,
    [
      join(raiz, 'scripts', 'gerar-registros-ficticios.mjs'),
      arquivoFicticio,
      '200',
      '1',
    ],
    { stdio: 'pipe' },
  );
});
test.afterAll(() => {
  if (pastaTemporaria)
    rmSync(pastaTemporaria, { recursive: true, force: true });
});

async function importarRegistros(pagina) {
  await pagina.goto('/privacidade-e-dados/importar');
  const [seletor] = await Promise.all([
    pagina.waitForEvent('filechooser'),
    pagina.getByRole('button', { name: 'Escolher arquivo' }).click(),
  ]);
  await seletor.setFiles(arquivoFicticio);
  await expect(pagina.getByText('Importação concluída')).toBeVisible();
}

const telasComRegistros = [
  ['Meu diário', '/meu-diario'],
  ['Linha do tempo', '/meu-diario/linha-do-tempo'],
  ['Calendário', '/meu-diario/calendario'],
  ['Evolução', '/meu-diario/evolucao'],
  ['Pilares', '/pilares'],
  ['Escolhas e retornos', '/escolhas-e-retornos'],
  ['Privacidade e dados', '/privacidade-e-dados'],
  ['Exportar', '/privacidade-e-dados/exportar'],
  ['Importar', '/privacidade-e-dados/importar'],
  ['Novo registro', '/novo-registro'],
];

test.describe('zoom de 200%', () => {
  test.use({ ...fusoDosTestes, viewport: { width: 1280, height: 800 } });

  test('sem rolagem horizontal, texto cortado ou controles sobrepostos em 320, 640, 959 e 960 px', async ({
    page: pagina,
    context: contexto,
  }) => {
    test.setTimeout(240_000);
    await fixarDataEHora(contexto, '2026-12-16T12:00:00-03:00');
    await entrarPeloComecar(pagina);
    await importarRegistros(pagina);
    for (const largura of [320, 640, 959, 960]) {
      await pagina.setViewportSize({ width: largura, height: 800 });
      for (const [nome, caminho] of telasComRegistros) {
        await pagina.goto(caminho);
        await expect(pagina.getByRole('main')).toBeVisible();
        await expect(
          pagina.getByRole('heading', { level: 1 }).first(),
        ).toBeVisible();
        // Alvos e axe já são conferidos em acessibilidade.spec.mjs.
        await auditar(pagina, `${largura} px · ${nome}`, excecoes, {
          axe: false,
          alvos: false,
        });
      }
    }
  });
});

test.describe('movimento reduzido', () => {
  test.use({ ...fusoDosTestes, viewport: { width: 1280, height: 800 } });

  const telasComBaterias = [
    ['Meu diário', '/meu-diario'],
    ['Calendário', '/meu-diario/calendario'],
    ['Pilares', '/pilares'],
  ];
  const ondasEmAnimacao = (pagina) =>
    pagina.evaluate(() =>
      [...document.querySelectorAll('[data-testid="onda"]')].map(
        (onda) => onda.getAnimations().length,
      ),
    );

  test('sem a preferência, a onda anima; com reduzir movimento, nenhuma anima', async ({
    browser,
  }) => {
    test.setTimeout(180_000);
    const contexto = await browser.newContext({
      ...fusoDosTestes,
      viewport: { width: 1280, height: 800 },
      reducedMotion: 'no-preference',
    });
    const pagina = await contexto.newPage();
    await fixarDataEHora(contexto, '2026-12-16T12:00:00-03:00');
    await entrarPeloComecar(pagina);
    await importarRegistros(pagina);
    // Prova de que o seletor enxerga a onda: em movimento normal, anima.
    await pagina.goto('/meu-diario');
    await expect(
      pagina.getByRole('img', { name: /^Leve/ }).first(),
    ).toBeVisible();
    const comMovimento = await ondasEmAnimacao(pagina);
    expect(comMovimento.length).toBeGreaterThan(0);
    expect(comMovimento.every((quantas) => quantas > 0)).toBe(true);

    // Mesmo armazenamento, agora com a preferência ligada.
    const estado = await contexto.storageState({ indexedDB: true });
    await contexto.close();
    const reduzido = await browser.newContext({
      ...fusoDosTestes,
      viewport: { width: 1280, height: 800 },
      reducedMotion: 'reduce',
      storageState: estado,
    });
    const paginaReduzida = await reduzido.newPage();
    await fixarDataEHora(reduzido, '2026-12-16T12:00:00-03:00');
    for (const [nome, caminho] of telasComBaterias) {
      await paginaReduzida.goto(caminho);
      await expect(
        paginaReduzida.locator('[data-testid="onda"]').first(),
      ).toBeVisible();
      const ondas = await ondasEmAnimacao(paginaReduzida);
      expect(ondas.length, `${nome}: ondas na tela`).toBeGreaterThan(0);
      expect(ondas, `${nome}: animações por onda`).toEqual(ondas.map(() => 0));
    }
    await reduzido.close();
  });
});
