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

test('a Source Serif 4 romana é pré-carregada e pedida uma só vez pela página', async ({
  page: pagina,
}) => {
  const pedidos = [];
  pagina.on('request', (pedido) => {
    if (!pedido.serviceWorker()) pedidos.push(new URL(pedido.url()).pathname);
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
});

test('depois da primeira visita o app abre e guarda um registro sem internet', async ({
  page: pagina,
  context: contexto,
}) => {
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
  await guardarRegistro(pagina, {
    texto: 'Caminhei no intervalo.',
    pilar: 'Lazer',
    parte: 'Descanso',
    emocao: 'Calma',
  });
  for (const [rota, titulo] of [
    ['/meu-diario/linha-do-tempo', 'Meu diário'],
    ['/meu-diario/calendario', 'Meu diário'],
    ['/meu-diario/evolucao', 'Meu diário'],
    ['/pilares', 'Pilares'],
    ['/escolhas-e-retornos', 'Escolhas e retornos'],
    ['/leituras', 'Leituras'],
    ['/modo-vitrine', 'Modo vitrine'],
    ['/privacidade-e-dados', 'Privacidade e dados'],
    ['/privacidade-e-dados/exportar', 'Exportar'],
  ]) {
    await pagina.goto(rota);
    await expect(
      pagina.getByRole('heading', { name: titulo, level: 1 }).first(),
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
