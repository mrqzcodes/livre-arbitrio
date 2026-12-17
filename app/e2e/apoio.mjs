// Base dos testes de ponta a ponta: importe `test` e `expect` daqui, não de
// @playwright/test. Em todo teste, a conferência do console vale para TODAS as
// páginas do contexto (inclusive abas abertas durante o teste): erro, aviso,
// violação de CSP no console ou exceção não tratada reprovam o teste ao fim.
// Fica de fora: o console do service worker (sem teste que o cubra).
// A fixture `problemasDoConsole` entrega a lista; um teste que PROVOCA um
// problema de propósito confere a lista e a esvazia.
import { expect, test as testeBase } from '@playwright/test';

export const test = testeBase.extend({
  problemasDoConsole: [
    async ({ context: contexto }, usar) => {
      const problemas = [];
      contexto.on('console', (mensagem) => {
        if (['error', 'warning'].includes(mensagem.type())) {
          problemas.push(`${mensagem.type()}: ${mensagem.text()}`);
        }
      });
      contexto.on('weberror', (erroDaPagina) =>
        problemas.push(`exceção: ${erroDaPagina.error().message}`),
      );
      await usar(problemas);
      expect(problemas, 'mensagens no console').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
