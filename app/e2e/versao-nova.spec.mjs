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
import { expect, test } from './apoio.mjs';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const porta = Number(process.env.PORTA_E2E ?? 4173) + 1;
const endereco = `http://127.0.0.1:${porta}`;
const pastaDoBundle = join('_expo', 'static', 'js', 'web');
// Só existe na versão 1, como um arquivo com hash que a publicação nova apaga.
const soNaVersao1 = '/_expo/static/js/web/parte-da-versao-1.js';

let pasta;
let servidor;

test.beforeAll(async () => {
  pasta = mkdtempSync(join(tmpdir(), 'duas-versoes-'));
  cpSync(join(raiz, 'app', 'dist'), pasta, { recursive: true });
  writeFileSync(join(pasta, soNaVersao1), '// versão 1\n');
  gerar(pasta);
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

// Como na Vercel: o bundle muda de nome, o antigo some e o HTML aponta o novo.
function publicarVersao2() {
  const antigo = readdirSync(join(pasta, pastaDoBundle)).find((nome) =>
    nome.startsWith('entry-'),
  );
  const novo = 'entry-versao2.js';
  renameSync(
    join(pasta, pastaDoBundle, antigo),
    join(pasta, pastaDoBundle, novo),
  );
  rmSync(join(pasta, soNaVersao1));
  for (const nome of readdirSync(pasta, { recursive: true })) {
    if (!nome.endsWith('.html')) continue;
    const html = readFileSync(join(pasta, nome), 'utf8');
    writeFileSync(join(pasta, nome), html.replaceAll(antigo, novo));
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
  const aba = await contexto.newPage();
  await aba.goto(endereco);
  await aba.getByRole('button', { name: 'Começar' }).click();
  await expect(
    aba.getByRole('heading', { name: 'Meu diário', level: 1 }),
  ).toBeVisible();
  await aba.evaluate(() => navigator.serviceWorker.ready);
  await aba.reload();

  const abaDoRascunho = await contexto.newPage();
  await abaDoRascunho.goto(`${endereco}/novo-registro`);
  const caixa = abaDoRascunho.getByRole('textbox');
  await caixa.fill('Rascunho fictício em outra aba.');
  await abaDoRascunho.evaluate(() => (window.semRecarga = true));

  publicarVersao2();
  // A recarga ainda pode vir do cache antigo; é ela que baixa a versão nova.
  await aba.reload();
  await aba.evaluate(() => (window.semRecarga = true));
  await expect.poll(() => cachesDoApp(aba)).toHaveLength(2);
  await aba.evaluate(async () => {
    const registro = await navigator.serviceWorker.ready;
    await registro.update();
  });
  await expect
    .poll(() =>
      aba.evaluate(async () => {
        const registro = await navigator.serviceWorker.getRegistration();
        return !registro.installing && !registro.waiting;
      }),
    )
    .toBe(true);
  // A troca não recarrega nenhuma aba.
  expect(await aba.evaluate(() => window.semRecarga)).toBe(true);

  await aba.reload();
  expect(await bundleDaPagina(aba)).toContain('entry-versao2.js');

  // A outra aba: mesma página, mesmo rascunho, e o arquivo que só a versão 1
  // tinha ainda chega, pelo cache anterior.
  expect(await abaDoRascunho.evaluate(() => window.semRecarga)).toBe(true);
  await expect(caixa).toHaveValue('Rascunho fictício em outra aba.');
  expect(
    await abaDoRascunho.evaluate(
      async (caminho) => (await fetch(caminho)).text(),
      soNaVersao1,
    ),
  ).toBe('// versão 1\n');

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
  expect(await bundleDaPagina(reaberta)).toContain('entry-versao2.js');
});
