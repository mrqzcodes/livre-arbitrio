import axe from 'axe-core';
import { act, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { ProvedorDeTema } from '../../../ui/tema';
import { TelaEscolhasERetornos } from '../tela-escolhas-e-retornos';
import { fonteDaArea, marcaSemRetorno, todas } from './fixtures';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => {
  const { cloneElement } = jest.requireActual('react');
  return {
    useRouter: () => ({ push: () => {} }),
    useFocusEffect: (cb: () => void | (() => void)) => {
      const { useEffect } = jest.requireActual('react');
      useEffect(() => cb(), [cb]);
    },
    usePathname: () => '/escolhas-e-retornos',
    Link: ({ children }: { children: never }) =>
      cloneElement(children, { href: '/registro' }),
  };
});
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));

// O "hoje" das fixtures (22 de novembro de 2026): sem ele, as seções dependem
// do dia em que o teste roda. Só o Date é falso.
beforeEach(() => {
  jest.useFakeTimers({
    now: new Date(2026, 10, 22, 12, 0),
    doNotFake: [
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'setImmediate',
      'clearImmediate',
      'nextTick',
      'queueMicrotask',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'performance',
    ],
  });
});
afterEach(() => jest.useRealTimers());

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

describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
  beforeEach(() => simularEsquema(esquema));

  it('área com as quatro seções: sem violações, h1, h2 e uma lista com o lugar na seção', async () => {
    const { raiz, desmontar } = await montar(
      <TelaEscolhasERetornos fonte={fonteDaArea(todas, [marcaSemRetorno])} />,
    );
    expect(raiz.querySelector('h1')?.textContent).toBe('Escolhas e retornos');
    expect(
      [...raiz.querySelectorAll('h2')].map((titulo) => titulo.textContent),
    ).toEqual([
      'Aguardando preenchimento do retorno',
      'Antes do prazo',
      'Com retorno',
      'Sem retorno',
    ]);
    // A lista virtualizada é uma só: o lugar e o total de cada item são os da
    // seção dele, e não os do que está desenhado.
    expect(raiz.querySelectorAll('ul')).toHaveLength(1);
    expect(
      [...raiz.querySelectorAll('ul li')].map((item) =>
        [
          item.getAttribute('aria-posinset'),
          item.getAttribute('aria-setsize'),
        ].join(' de '),
      ),
    ).toEqual([
      '1 de 2',
      '2 de 2',
      '1 de 2',
      '2 de 2',
      '1 de 2',
      '2 de 2',
      '1 de 1',
    ]);
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });

  it('área vazia: sem violações', async () => {
    const { raiz, desmontar } = await montar(
      <TelaEscolhasERetornos fonte={fonteDaArea([])} />,
    );
    expect(raiz.textContent).toContain('Nenhuma escolha registrada ainda.');
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });

  it('falha ao carregar: alerta com a mensagem aprovada, sem violações', async () => {
    const { raiz, desmontar } = await montar(
      <TelaEscolhasERetornos
        fonte={{
          observarRegistros: (_ouvinte, aoFalhar) => {
            aoFalhar?.(new Error('x'));
            return () => {};
          },
          listarMarcas: async () => [],
        }}
      />,
    );
    expect(raiz.querySelector('[role="alert"]')?.textContent).toBe(
      'Não foi possível carregar suas escolhas e retornos. Tente novamente.',
    );
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });
});
