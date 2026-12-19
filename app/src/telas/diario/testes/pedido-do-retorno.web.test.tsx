import axe from 'axe-core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { PedidoDoRetorno } from '../pedido-do-retorno';
import { TelaLinhaDoTempo } from '../tela-linha-do-tempo';
import type { FonteDoPedido } from '../use-pedido-do-retorno';
import { registroEm } from './fixtures';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {} }),
  usePathname: () => '/meu-diario',
  Link: ({ children }: { children: unknown }) => children,
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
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
      resultado.violations.map(
        (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
      ),
    ).toEqual([]);
    await act(async () => react.unmount());
    raiz.remove();
  });
});

// Foco depois de "Agora não" (o botão pressionado sai da tela).
describe('foco depois de "Agora não"', () => {
  beforeEach(() => simularEsquema('light'));

  async function montarTela(registros: RegistroCompleto[]) {
    const marcas: {
      escolha_id: string;
      agora_nao: boolean;
      pedido_apagado: boolean;
    }[] = [];
    const fonteDoPedido: FonteDoPedido = {
      observarRegistros: (ouvinte) => {
        ouvinte(registros);
        return () => {};
      },
      listarRegistros: async () => registros,
      listarMarcas: async () => marcas,
      marcarAgoraNao: async (id) => {
        marcas.push({ escolha_id: id, agora_nao: true, pedido_apagado: false });
      },
    };
    const raiz = document.createElement('div');
    document.body.appendChild(raiz);
    const react = createRoot(raiz);
    await act(async () => {
      react.render(
        <ProvedorDeTema>
          <TelaLinhaDoTempo
            fonte={{
              observarRegistros: (ouvinte) => {
                ouvinte([]);
                return () => {};
              },
            }}
            fonteDoPedido={fonteDoPedido}
          />
        </ProvedorDeTema>,
      );
    });
    return {
      raiz,
      desmontar: async () => {
        await act(async () => react.unmount());
        raiz.remove();
      },
    };
  }

  const tocarAgoraNao = async (raiz: Element) => {
    const botao = Array.from(raiz.querySelectorAll('[role="button"]')).find(
      (candidato) => candidato.textContent === 'Agora não',
    ) as HTMLElement;
    await act(async () => botao.click());
  };

  it('com outra escolha no lugar, o foco vai ao título do cartão', async () => {
    const { raiz, desmontar } = await montarTela([
      escolha('a', 5),
      escolha('b', 6),
    ]);
    await tocarAgoraNao(raiz);
    const ativo = document.activeElement as HTMLElement;
    expect(ativo.getAttribute('role')).toBe('heading');
    expect(ativo.textContent).toBe('Como foram suas escolhas?');
    expect(ativo.getAttribute('tabindex')).toBe('-1');
    expect(ativo.style.outlineStyle).toBe('none');
    await desmontar();
  });

  it('sem outra escolha, o foco vai ao título "Meu diário"', async () => {
    const { raiz, desmontar } = await montarTela([escolha('a', 5)]);
    await tocarAgoraNao(raiz);
    expect(raiz.textContent).not.toContain('Como foram suas escolhas?');
    const ativo = document.activeElement as HTMLElement;
    expect(ativo.getAttribute('role')).toBe('heading');
    expect(ativo.textContent).toBe('Meu diário');
    await desmontar();
  });
});
