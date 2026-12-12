import axe from 'axe-core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { PedidoDoRetorno } from '../pedido-do-retorno';
import type { FonteDoPedido } from '../use-pedido-do-retorno';
import { registroEm } from './fixtures';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {} }),
  Link: ({ children }: { children: unknown }) => children,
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

  it('o cartão do pedido, com o link das outras, não tem violações', async () => {
    const registros = [escolha('a', 5), escolha('b', 6)];
    const fonte: FonteDoPedido = {
      observarRegistros: (ouvinte) => {
        ouvinte(registros);
        return () => {};
      },
      listarRegistros: async () => registros,
      listarMarcas: async () => [],
      marcarAgoraNao: async () => {},
    };
    const raiz = document.createElement('div');
    document.body.appendChild(raiz);
    const react = createRoot(raiz);
    await act(async () => {
      react.render(
        <ProvedorDeTema>
          <PedidoDoRetorno fonte={fonte} />
        </ProvedorDeTema>,
      );
    });
    expect(raiz.textContent).toContain('Como foram suas escolhas?');
    expect(raiz.textContent).toContain(
      'Mais 1 escolha aguardando preenchimento do retorno',
    );
    // O contraste vem dos pares de tokens (contraste.test.ts).
    const resultado = await axe.run(raiz, {
      rules: {
        'color-contrast': { enabled: false },
        region: { enabled: false },
      },
    });
    expect(
      resultado.violations.map((v) => `${v.id}: ${v.nodes.length}`),
    ).toEqual([]);
    await act(async () => react.unmount());
    raiz.remove();
  });
});
