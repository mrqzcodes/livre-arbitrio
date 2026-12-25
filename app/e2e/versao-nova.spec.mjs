// F0-09c: a versão nova entra ao recarregar, sem fechar as abas e sem tocar em
// quem está escrevendo. Duas versões do build: uma cópia do app/dist servida à
// parte, "publicada" de novo no meio do teste.
import { spawn } from 'node:child_process';
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gerar } from '../../scripts/gerar-sw.mjs';
import { portaEmUso } from '../../scripts/porta-em-uso.mjs';
import { expect, test } from './apoio.mjs';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const porta = Number(process.env.PORTA_E2E ?? 4173) + 1;
const endereco = `http://127.0.0.1:${porta}`;
const pastaDoBundle = join('_expo', 'static', 'js', 'web');

let pasta;
let servidor;

test.beforeAll(async () => {
  pasta = mkdtempSync(join(tmpdir(), 'duas-versoes-'));
  cpSync(join(raiz, 'app', 'dist'), pasta, { recursive: true });
  gerar(pasta);
  expect(await portaEmUso(porta), `porta ${porta} já ocupada`).toBe(false);
  servidor = spawn(
    process.execPath,
    [join(raiz, 'app', 'e2e', 'servidor-de-producao.mjs')],
    {
      env: {
        ...process.env,
        PASTA_DO_SITE: relative(raiz, pasta),
        PORTA_E2E: String(porta),
      },
    },
  );
  await expect
    .poll(() =>
      fetch(endereco).then(
        (resposta) => resposta.ok,
        () => false,
      ),
    )
    .toBe(true);
});

test.afterAll(() => {
  servidor?.kill();
  if (pasta) rmSync(pasta, { recursive: true, force: true });
});

// Como na Vercel: o bundle e os arquivos da tela Evolução mudam de nome, os
// antigos somem, e o HTML e o JS apontam os novos.
function publicarVersao2() {
  const trocados = readdirSync(join(pasta, pastaDoBundle))
    .filter((nome) => /^(entry|evolucao)-/.test(nome))
    .map((nome) => [nome, nome.replace('.js', '-versao2.js')]);
  for (const [antigo, novo] of trocados)
    renameSync(
      join(pasta, pastaDoBundle, antigo),
      join(pasta, pastaDoBundle, novo),
    );
  for (const nome of readdirSync(pasta, { recursive: true })) {
    if (!/\.(html|js)$/.test(nome) || nome === 'sw.js') continue;
    const arquivo = join(pasta, nome);
    const antes = readFileSync(arquivo, 'utf8');
    const depois = trocados.reduce(
      (conteudo, [antigo, novo]) => conteudo.replaceAll(antigo, novo),
      antes,
    );
    if (depois !== antes) writeFileSync(arquivo, depois);
  }
  gerar(pasta);
}

const bundleDaPagina = (pagina) =>
  pagina.evaluate(() =>
    document.querySelector('script[src*="/entry-"]').getAttribute('src'),
  );
const cachesDoApp = (pagina) =>
  pagina.evaluate(async () =>
    (await caches.keys()).filter((nome) => nome.startsWith('la-')),
  );

test('a versão nova entra ao recarregar, sem mexer na aba que está escrevendo', async ({
  context: contexto,
}) => {
  test.slow();
  // A aba do rascunho é a da primeira visita e nunca recarrega.
  const abaDoRascunho = await contexto.newPage();
  await abaDoRascunho.goto(endereco);
  await abaDoRascunho.getByRole('button', { name: 'Começar' }).click();
  await abaDoRascunho.getByRole('button', { name: 'Novo registro' }).click();
  const caixa = abaDoRascunho.getByRole('textbox');
  await caixa.fill('Rascunho fictício em outra aba.');
  await abaDoRascunho.evaluate(() => (window.semRecarga = true));
  await expect
    .poll(
      () =>
        abaDoRascunho.evaluate(() =>
          Boolean(navigator.serviceWorker.controller),
        ),
      { timeout: 30_000 },
    )
    .toBe(true);

  const aba = await contexto.newPage();
  await aba.goto(endereco);

  publicarVersao2();
  // A recarga ainda pode vir do cache antigo; é ela que baixa a versão nova.
  await aba.reload();
  await aba.evaluate(() => (window.semRecarga = true));
  await aba.evaluate(async () => {
    const registro = await navigator.serviceWorker.ready;
    await registro.update();
  });
  // Folga para máquina carregada: instalar pede cada arquivo do build.
  await expect
    .poll(() => cachesDoApp(aba), { timeout: 30_000 })
    .toHaveLength(2);
  await expect
    .poll(
      () =>
        aba.evaluate(async () => {
          const registro = await navigator.serviceWorker.getRegistration();
          return !registro.installing && !registro.waiting;
        }),
      { timeout: 30_000 },
    )
    .toBe(true);
  // A troca não recarrega nenhuma aba.
  expect(await aba.evaluate(() => window.semRecarga)).toBe(true);

  await aba.reload();
  expect(await bundleDaPagina(aba)).toContain('-versao2.js');

  // A outra aba abre uma tela que ainda não tinha carregado, cujos arquivos a
  // publicação nova apagou, sem recarregar, e o rascunho continua lá.
  await abaDoRascunho.bringToFront();
  await abaDoRascunho.getByRole('button', { name: 'Fechar' }).click();
  await abaDoRascunho
    .getByRole('navigation', { name: 'Menu' })
    .getByRole('link', { name: 'Evolução' })
    .click();
  await expect(
    abaDoRascunho.getByRole('heading', { name: 'Evolução', level: 1 }),
  ).toBeVisible();
  expect(await abaDoRascunho.evaluate(() => window.semRecarga)).toBe(true);
  await abaDoRascunho
    .getByRole('navigation', { name: 'Menu' })
    .getByRole('link', { name: 'Meu diário' })
    .click();
  await abaDoRascunho.getByRole('button', { name: 'Novo registro' }).click();
  await expect(caixa).toHaveValue('Rascunho fictício em outra aba.');

  // Sem nenhuma janela aberta, a próxima abertura limpa o cache anterior, sem
  // rede também, e o diário segue lá.
  await aba.close();
  await abaDoRascunho.close();
  const reaberta = await contexto.newPage();
  await reaberta.goto(`${endereco}/meu-diario`);
  await expect.poll(() => cachesDoApp(reaberta)).toHaveLength(1);
  await contexto.setOffline(true);
  await reaberta.reload();
  await expect(
    reaberta.getByRole('heading', { level: 1, name: 'Meu diário' }),
  ).toBeVisible();
  expect(await bundleDaPagina(reaberta)).toContain('-versao2.js');
});
