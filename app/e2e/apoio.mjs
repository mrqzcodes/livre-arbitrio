// Base dos testes de ponta a ponta: importe `test` e `expect` daqui, não de
// @playwright/test. Todo teste falha se o console tiver erro, aviso ou violação
// de CSP, ou se a página lançar exceção.
import { expect, test as testeBase } from '@playwright/test';

export const test = testeBase.extend({
  pagina: async ({ page: pagina }, usar) => {
    const problemas = [];
    pagina.on('console', (mensagem) => {
      if (['error', 'warning'].includes(mensagem.type())) {
        problemas.push(`${mensagem.type()}: ${mensagem.text()}`);
      }
    });
    pagina.on('pageerror', (erro) =>
      problemas.push(`exceção: ${erro.message}`),
    );
    await usar(pagina);
    expect(problemas, 'mensagens no console').toEqual([]);
  },
});

export { expect };
