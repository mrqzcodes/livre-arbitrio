/* eslint-disable no-console -- o teste provoca o console da página de propósito */
// A conferência do console reprova de verdade: cada teste provoca um problema
// e `test.fail` exige que o teste falhe. Se a fixture parasse de ouvir, o
// teste passaria e o Playwright o marcaria como falha ("esperava falhar").
import { expect, test } from './apoio.mjs';
import { fixarDataEHora } from './passos.mjs';

test.fail('erro no console reprova', async ({ page: pagina }) => {
  await pagina.goto('/');
  await pagina.evaluate(() => console.error('erro fictício'));
});

test.fail('aviso no console reprova', async ({ page: pagina }) => {
  await pagina.goto('/');
  await pagina.evaluate(() => console.warn('aviso fictício'));
});

test.fail('exceção na página reprova', async ({ page: pagina }) => {
  await pagina.goto('/');
  await pagina.evaluate(
    () =>
      new Promise((resolver) => {
        setTimeout(() => {
          throw new Error('exceção fictícia');
        }, 0);
        setTimeout(resolver, 100);
      }),
  );
});

test.fail(
  'erro numa segunda aba do contexto reprova',
  async ({ context: contexto }) => {
    const segundaAba = await contexto.newPage();
    await segundaAba.goto('/');
    await segundaAba.evaluate(() => console.error('erro fictício'));
  },
);

// QA-05: com o requestAnimationFrame simulado, o Playwright dava por parado um
// elemento ainda em movimento, e o clique se perdia.
test('fixar a data muda só o Date: quadros e temporizadores são os do navegador', async ({
  page: pagina,
  context: contexto,
}) => {
  const ler = () =>
    pagina.evaluate(() => ({
      agora: [Date.now(), new Date().getTime()],
      comPartes: new Date(2026, 0, 2).getDate(),
      dataDeVerdade: new Date() instanceof Date,
      simulados: ['requestAnimationFrame', 'setTimeout', 'setInterval'].filter(
        (nome) => !String(window[nome]).includes('[native code]'),
      ),
    }));
  const esperado = (instante) => ({
    agora: [Date.parse(instante), Date.parse(instante)],
    comPartes: 2,
    dataDeVerdade: true,
    simulados: [],
  });

  await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
  await pagina.goto('/');
  expect(await ler()).toEqual(esperado('2026-12-10T15:00:00-03:00'));
  // De novo, com a página aberta: vale já e depois de recarregar.
  await fixarDataEHora(contexto, '2026-12-17T09:00:00-03:00');
  expect(await ler()).toEqual(esperado('2026-12-17T09:00:00-03:00'));
  await pagina.reload();
  expect(await ler()).toEqual(esperado('2026-12-17T09:00:00-03:00'));
});
