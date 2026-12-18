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
      // Experimental, fora do padrão do axe (WCAG 2.5.3; VF-21).
      'label-content-name-mismatch': { enabled: true },
    },
  });
  return resultado.violations.map(
    (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
  );
}

describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
  beforeEach(() => simularEsquema(esquema));

  it('área com as quatro seções: sem violações, h1, h2, ul e li', async () => {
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
    expect(raiz.querySelectorAll('ul')).toHaveLength(4);
    expect(raiz.querySelectorAll('li').length).toBeGreaterThanOrEqual(6);
    const cartao = raiz.querySelector('a, [role="link"]')!;
    const idDoTexto = cartao.getAttribute('aria-describedby')!;
    expect(cartao.getAttribute('aria-label')).toBe(
      'Escolha · 10 de novembro, 09h00. Prazo: 17 de novembro.',
    );
    expect(raiz.querySelector(`[id="${idDoTexto}"]`)?.textContent).toBe(
      'Aguardando primeira.',
    );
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
