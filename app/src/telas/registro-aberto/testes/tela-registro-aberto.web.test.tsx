import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { act, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { ProvedorDeTema } from '../../../ui/tema';
import { TelaApagarPedido } from '../tela-apagar-pedido';
import { TelaApagarRegistro } from '../tela-apagar-registro';
import { TelaRegistroAberto } from '../tela-registro-aberto';
import {
  AvisoDeApagado,
  definirAvisoDeApagado,
} from '../../diario/aviso-de-apagado';
import { registro, repositorioFalso } from './fixtures';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

type MockFoco = {
  cb: () => void | (() => void);
  limpar?: void | (() => void);
};
const mockFocos: MockFoco[] = [];
jest.mock('expo-router', () => {
  const { cloneElement } = jest.requireActual('react');
  const roteador = {
    push: () => {},
    replace: () => {},
    back: () => {},
    canGoBack: () => true,
  };
  return {
    useRouter: () => roteador,
    useFocusEffect: (cb: () => void | (() => void)) => {
      const { useEffect } = jest.requireActual('react');
      useEffect(() => {
        const foco: MockFoco = { cb };
        foco.limpar = cb();
        mockFocos.push(foco);
        return () => foco.limpar?.();
      }, [cb]);
    },
    usePathname: () => '/registro',
    Link: ({ children }: { children: never }) =>
      cloneElement(children, { href: '/registro' }),
  };
});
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

async function montar(tela: ReactElement) {
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const react = createRoot(raiz);
  await act(async () => {
    react.render(<ProvedorDeTema>{tela}</ProvedorDeTema>);
  });
  // A leitura do repositório termina depois do primeiro desenho.
  await act(async () => {
    await new Promise((resolverPromessa) => setTimeout(resolverPromessa, 0));
  });
  return {
    raiz,
    desmontar: async () => {
      await act(async () => react.unmount());
      raiz.remove();
    },
  };
}

// O contraste vem dos pares de tokens (contraste.test.ts); o jsdom não calcula
// cor renderizada.
async function violacoes(contexto: Element) {
  const resultado = await axe.run(contexto, {
    rules: {
      'color-contrast': { enabled: false },
      region: { enabled: false },
    },
  });
  return resultado.violations.map(
    (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
  );
}

const escolha = registro({
  id: 'e',
  tipo: 'escolha',
  texto: 'Decidi caminhar.',
  prazo_retorno: '7_dias',
  data_retorno: '2026-11-27',
  emocoes: [{ emocao: 'calma', intensidade: 'media' }, { emocao: 'esperanca' }],
});
const retorno = registro({
  id: 'r',
  tipo: 'retorno',
  escolha_id: 'e',
  texto: 'Caminhei.',
  quando: [2026, 11, 21, 18, 10],
});
const repositorio = () => repositorioFalso([escolha, retorno]);

describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
  beforeEach(() => simularEsquema(esquema));

  it('registro aberto, com ligação, sem violações e com alvos de 44 px', async () => {
    const { raiz, desmontar } = await montar(
      <TelaRegistroAberto
        id="e"
        origem="/meu-diario"
        repositorio={repositorio()}
      />,
    );
    expect(raiz.textContent).toContain('Retorno desta escolha');
    expect(raiz.querySelector('h1')?.textContent).toBe('Escolha');
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });

  it('confirmação, sem violações, com o foco no título', async () => {
    const { raiz, desmontar } = await montar(
      <TelaApagarRegistro
        id="e"
        origem="/meu-diario"
        repositorio={repositorio()}
      />,
    );
    const titulo = raiz.querySelector('h1');
    expect(titulo?.textContent).toBe('Apagar esta escolha?');
    expect(document.activeElement).toBe(titulo);
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });

  it('registro aberto: o foco vai para o título', async () => {
    const { raiz, desmontar } = await montar(
      <TelaRegistroAberto
        id="r"
        origem="/meu-diario"
        repositorio={repositorio()}
      />,
    );
    expect(document.activeElement).toBe(raiz.querySelector('h1'));
    await desmontar();
  });

  it('sem nenhum campo editável', async () => {
    const { raiz, desmontar } = await montar(
      <TelaRegistroAberto
        id="e"
        origem="/meu-diario"
        repositorio={repositorio()}
      />,
    );
    expect(
      raiz.querySelectorAll(
        'input, textarea, select, [contenteditable], [role="textbox"]',
      ),
    ).toHaveLength(0);
    await desmontar();
  });
});

const vencida = registro({
  id: 'v',
  tipo: 'escolha',
  texto: 'Decidi estudar.',
  prazo_retorno: '7_dias',
  data_retorno: '2026-11-17',
  quando: [2026, 11, 10, 9, 20],
});

describe.each(['light', 'dark'] as const)(
  'axe no tema %s, pedido de retorno (ER-03)',
  (esquema) => {
    beforeEach(() => simularEsquema(esquema));

    it.each([
      ['antes do prazo', escolha, []],
      ['aguardando', vencida, []],
      [
        'sem retorno',
        vencida,
        [{ escolha_id: 'v', agora_nao: false, pedido_apagado: true }],
      ],
    ] as const)(
      'escolha %s: sem violações',
      async (_nome, registroDaEscolha, marcas) => {
        const { raiz, desmontar } = await montar(
          <TelaRegistroAberto
            id={registroDaEscolha.registro.id}
            origem="/escolhas-e-retornos"
            repositorio={repositorioFalso([registroDaEscolha], [...marcas])}
          />,
        );
        expect(await violacoes(raiz)).toEqual([]);
        await desmontar();
      },
    );

    it('confirmação do pedido: sem violações, com o foco no título', async () => {
      const { raiz, desmontar } = await montar(
        <TelaApagarPedido
          id="v"
          origem="/escolhas-e-retornos"
          repositorio={repositorioFalso([vencida])}
        />,
      );
      const titulo = raiz.querySelector('h1');
      expect(titulo?.textContent).toBe('Apagar o pedido de retorno?');
      expect(document.activeElement).toBe(titulo);
      expect(await violacoes(raiz)).toEqual([]);
      await desmontar();
    });

    it('depois de apagar: aviso em role="status" e o foco no título, não no aviso', async () => {
      definirAvisoDeApagado('Pedido de retorno apagado.');
      const { raiz, desmontar } = await montar(
        <>
          <TelaRegistroAberto
            id="v"
            origem="/escolhas-e-retornos"
            repositorio={repositorioFalso(
              [vencida],
              [{ escolha_id: 'v', agora_nao: false, pedido_apagado: true }],
            )}
          />
          <AvisoDeApagado />
        </>,
      );
      const aviso = raiz.querySelector('[role="status"]');
      expect(aviso?.textContent).toBe('Pedido de retorno apagado.');
      expect(document.activeElement).toBe(raiz.querySelector('h1'));
      expect(aviso?.contains(document.activeElement)).toBe(false);
      expect(await violacoes(raiz)).toEqual([]);
      await desmontar();
    });
  },
);

const textoDoErroAoApagarRegistro =
  'Não foi possível apagar o registro. Tente novamente.';
const textoDoErroAoApagarPedido =
  'Não foi possível apagar o pedido de retorno. Tente novamente.';

const botaoPorNome = (raiz: Element, nome: string) =>
  Array.from(raiz.querySelectorAll('[role="button"]')).find(
    (elemento) => elemento.textContent === nome,
  ) as HTMLElement;

describe.each(['light', 'dark'] as const)(
  'falha ao apagar, no tema %s',
  (esquema) => {
    beforeEach(() => simularEsquema(esquema));

    it.each([
      ['registro', 'Apagar escolha', textoDoErroAoApagarRegistro],
      ['pedido', 'Apagar pedido', textoDoErroAoApagarPedido],
    ] as const)(
      '%s: alerta, foco no botão, sem violações e nova falha anunciada de novo',
      async (tela, nomeDoBotao, texto) => {
        const repositorioQueFalha = repositorioFalso([escolha]);
        repositorioQueFalha.apagarRegistro.mockRejectedValue(new Error('x'));
        repositorioQueFalha.apagarPedidoDeRetorno.mockRejectedValue(
          new Error('x'),
        );
        const { raiz, desmontar } = await montar(
          tela === 'registro' ? (
            <TelaApagarRegistro
              id="e"
              origem="/meu-diario"
              repositorio={repositorioQueFalha}
            />
          ) : (
            <TelaApagarPedido
              id="e"
              origem="/meu-diario"
              repositorio={repositorioQueFalha}
            />
          ),
        );
        const botao = botaoPorNome(raiz, nomeDoBotao);
        botao.focus();
        await act(async () => userEvent.click(botao));
        const primeiro = raiz.querySelector('[role="alert"]');
        expect(primeiro?.textContent).toBe(texto);
        expect(document.activeElement).toBe(botao);
        expect(await violacoes(raiz)).toEqual([]);
        await act(async () => userEvent.click(botao));
        const segundo = raiz.querySelector('[role="alert"]');
        expect(segundo?.textContent).toBe(texto);
        expect(segundo).not.toBe(primeiro);
        expect(raiz.querySelectorAll('[role="alert"]')).toHaveLength(1);
        expect(document.activeElement).toBe(botao);
        await desmontar();
      },
    );
  },
);
