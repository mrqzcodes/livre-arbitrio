// RD-10: o que a primeira visita baixa e guarda, no Chromium real e no build de
// produção. O apoio reprova qualquer erro ou aviso no console: um arquivo que
// faltasse sem internet, ou uma fonte pré-carregada e não usada, apareceria lá.
import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

const fontePrincipal = '/fontes/SourceSerif4Variable-Roman.ttf.woff2';

test('a Source Serif 4 romana é pré-carregada e pedida uma só vez pela página e uma pelo service worker', async ({
  page: pagina,
  context: contexto,
}) => {
  const pedidos = [];
  pagina.on('request', (pedido) => {
    if (!pedido.serviceWorker()) pedidos.push(new URL(pedido.url()).pathname);
  });
  // O que o service worker pede ao instalar chega pelo contexto, não pela
  // página. A fonte vem da cópia do navegador; só se ela falhar o pedido se
  // repete na rede (gerar-sw.mjs).
  const pedidosDoServiceWorker = [];
  contexto.on('request', (pedido) => {
    if (pedido.serviceWorker())
      pedidosDoServiceWorker.push(new URL(pedido.url()).pathname);
  });
  await pagina.goto('/');
  await expect(
    pagina.getByRole('heading', { name: 'Boas-vindas ao Livre Arbítrio' }),
  ).toBeVisible();
  await expect(
    pagina.locator('link[rel="preload"][as="font"]'),
  ).toHaveAttribute('href', fontePrincipal);
  const estados = await pagina.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts]
      .filter(
        (fonte) =>
          fonte.family.includes('Source Serif 4') && fonte.style === 'normal',
      )
      .map((fonte) => fonte.status);
  });
  expect(estados).toEqual(['loaded']);
  expect(pedidos.filter((caminho) => caminho === fontePrincipal)).toHaveLength(
    1,
  );
  // A instalação terminou quando o cache do app (la-*) já tem a fonte.
  await expect
    .poll(() =>
      pagina.evaluate(async (fonte) => {
        await navigator.serviceWorker.ready;
        const nomes = (await caches.keys()).filter((nome) =>
          nome.startsWith('la-'),
        );
        for (const nome of nomes)
          if (await (await caches.open(nome)).match(fonte)) return true;
        return false;
      }, fontePrincipal),
    )
    .toBe(true);
  expect(
    pedidosDoServiceWorker.filter((caminho) => caminho === fontePrincipal),
  ).toHaveLength(1);
});

test('depois da primeira visita o app abre e guarda um registro sem internet', async ({
  page: pagina,
  context: contexto,
}) => {
  // Abre todas as rotas do app, uma a uma.
  test.setTimeout(60_000);
  await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
  await entrarPeloComecar(pagina);
  const guardados = await pagina.evaluate(async () => {
    await navigator.serviceWorker.ready;
    const [nome] = await caches.keys();
    const pedidos = await (await caches.open(nome)).keys();
    return pedidos.map((pedido) => new URL(pedido.url).pathname);
  });
  expect(guardados).toContain(fontePrincipal);
  expect(
    guardados.filter((caminho) =>
      /catalogo|_sitemap|expo-router|OFL-|LICENSE-/.test(caminho),
    ),
  ).toEqual([]);

  await contexto.setOffline(true);
  await pagina.reload();
  // Uma escolha com prazo: as rotas de retorno e de apagar o pedido valem
  // para ela.
  await guardarRegistro(pagina, {
    texto: 'Caminhei no intervalo.',
    pilar: 'Lazer',
    parte: 'Descanso',
    emocao: 'Calma',
    prazo: '7 dias',
  });
  await pagina.goto('/meu-diario');
  await pagina.getByRole('link', { name: /Caminhei no intervalo\./ }).click();
  await expect(pagina).toHaveURL(/\/registro\?id=/);
  const doRegistro = new URL(pagina.url()).search;
  // Todas as rotas do app. `null`: qualquer título de página (h1).
  for (const [rota, titulo] of [
    ['/meu-diario', 'Meu diário'],
    ['/meu-diario/linha-do-tempo', 'Meu diário'],
    ['/meu-diario/calendario', 'Meu diário'],
    ['/evolucao', 'Evolução'],
    ['/meu-diario/evolucao', 'Evolução'],
    ['/escolhas-e-retornos', 'Escolhas e retornos'],
    ['/mais', 'Mais'],
    ['/pilares', 'Pilares'],
    ['/leituras', 'Leituras'],
    ['/modo-vitrine', 'Modo vitrine'],
    ['/novo-registro', 'Novo registro'],
    [`/registro${doRegistro}`, null],
    [`/registro/apagar${doRegistro}`, null],
    [`/registro/retorno${doRegistro}`, null],
    [`/registro/apagar-pedido${doRegistro}`, null],
    ['/privacidade-e-dados', 'Privacidade e dados'],
    ['/privacidade-e-dados/exportar', 'Exportar'],
    ['/privacidade-e-dados/importar', null],
    ['/privacidade-e-dados/instalar', null],
    ['/privacidade-e-dados/apagar', null],
  ]) {
    await pagina.goto(rota);
    await expect(
      pagina
        .getByRole('heading', { level: 1, ...(titulo ? { name: titulo } : {}) })
        .first(),
      `sem internet: ${rota.split('?')[0]}`,
    ).toBeAttached();
  }
});

test('a cor da barra do navegador segue o tema escolhido no app, já na abertura', async ({
  page: pagina,
}) => {
  const coresDaBarra = () =>
    pagina.evaluate(() => [
      ...new Set(
        [...document.querySelectorAll('meta[name="theme-color"]')].map(
          (meta) => meta.content,
        ),
      ),
      getComputedStyle(document.documentElement)
        .getPropertyValue('--la-fundo')
        .trim(),
    ]);
  await pagina.emulateMedia({ colorScheme: 'light' });
  await entrarPeloComecar(pagina);
  const [claro, fundoClaro] = await coresDaBarra();
  expect(claro).toBe(fundoClaro);
  await pagina.goto('/privacidade-e-dados');
  await pagina.getByRole('radio', { name: 'Escuro' }).click();
  await expect.poll(async () => (await coresDaBarra())[0]).not.toBe(claro);
  const [escuro, fundoEscuro] = await coresDaBarra();
  expect(escuro).toBe(fundoEscuro);

  // Sem o bundle, só o script do <head> roda: a cor já nasce certa.
  await pagina.route('**/_expo/static/js/**', (rota) =>
    rota.fulfill({ contentType: 'text/javascript', body: '' }),
  );
  await pagina.reload();
  expect(await coresDaBarra()).toEqual([escuro, escuro]);
});
