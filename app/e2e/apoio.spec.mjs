/* eslint-disable no-console -- o teste provoca o console da página de propósito */
// A conferência do console reprova de verdade: cada teste provoca um problema
// e `test.fail` exige que o teste falhe. Se a fixture parasse de ouvir, o
// teste passaria e o Playwright o marcaria como falha ("esperava falhar").
import { test } from './apoio.mjs';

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
