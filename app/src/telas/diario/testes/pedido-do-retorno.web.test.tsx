import axe from 'axe-core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { PedidoDoRetorno } from '../pedido-do-retorno';
import { registroEm } from './fixtures';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {} }),
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));

function simularEsquema(esquema: 'light' | 'dark') {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (consulta: string) => ({
      matches: consulta.includes(esquema),
      media: consulta,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

function escolha(id: string, dia: number): RegistroCompleto {
  const base = registroEm(2020, 1, dia, 9, 0, {
    id,
    tipo: 'escolha',
    texto: 'Vou conversar com meu irmão.',
    pilares: [{ pilar: 'relacionamento', parte: 'relacionamento.familia' }],
    emocoes: ['esperanca'],
  });
  return {
    ...base,
    registro: { ...base.registro, prazo_retorno: '7_dias' },
  } as RegistroCompleto;
}

describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
  beforeEach(() => simularEsquema(esquema));

  it('o pedido em uma linha não tem violações', async () => {
    const raiz = document.createElement('div');
    document.body.appendChild(raiz);
    const react = createRoot(raiz);
    await act(async () => {
      react.render(
        <ProvedorDeTema>
          <PedidoDoRetorno escolha={escolha('a', 5)} hoje="2020-02-01" />
        </ProvedorDeTema>,
      );
    });
    expect(raiz.textContent).toContain('Como foi sua escolha de 5 de janeiro?');
    // O contraste vem dos pares de tokens (contraste.test.ts).
    const resultado = await axe.run(raiz, {
      rules: {
        'color-contrast': { enabled: false },
        region: { enabled: false },
      },
    });
    expect(
      resultado.violations.map(
        (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
      ),
    ).toEqual([]);
    await act(async () => react.unmount());
    raiz.remove();
  });
});
