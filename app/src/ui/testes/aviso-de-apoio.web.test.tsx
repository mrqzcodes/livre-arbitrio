import axe from 'axe-core';
import userEvent from '@testing-library/user-event';
import { act, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { AvisoDeApoio } from '../aviso-de-apoio';
import { ProvedorDeTema } from '../tema';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => {
  const roteador = {
    push: () => {},
    replace: () => {},
    back: () => {},
    canGoBack: () => true,
  };
  return {
    useRouter: () => roteador,
    useFocusEffect: (retorno: () => void | (() => void)) => {
      const { useEffect } = jest.requireActual('react');
      useEffect(() => retorno(), [retorno]);
    },
    usePathname: () => '/registro',
    // Como o Link real sem asChild: um <a> com href, target e rel.
    Link: ({
      children,
      href,
      target,
      rel,
      ...resto
    }: {
      children: string;
      href: string;
      target?: string;
      rel?: string;
    }) => {
      const { createElement } = jest.requireActual('react');
      return createElement('a', { ...resto, href, target, rel }, children);
    },
  };
});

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
    await new Promise((resolver) => setTimeout(resolver, 0));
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

describe.each(['light', 'dark'] as const)(
  'aviso de apoio, tema %s',
  (esquema) => {
    beforeEach(() => simularEsquema(esquema));

    it('links: 188 liga, o site abre em outra aba sem referência nem dados', async () => {
      const { raiz, desmontar } = await montar(<AvisoDeApoio />);
      expect(await violacoes(raiz)).toEqual([]);
      const ligar = raiz.querySelector<HTMLAnchorElement>(
        'a[aria-label="Ligar para o CVV, 188"]',
      );
      const site = raiz.querySelector<HTMLAnchorElement>(
        'a[aria-label="Site do CVV, cvv.org.br, abre em outra aba"]',
      );
      expect(ligar?.getAttribute('href')).toBe('tel:188');
      expect(ligar?.getAttribute('target')).toBeNull();
      expect(site?.getAttribute('href')).toBe('https://cvv.org.br');
      expect(site?.getAttribute('target')).toBe('_blank');
      expect(site?.getAttribute('rel')).toBe('noopener');
      expect(site?.getAttribute('href')).not.toMatch(/[?#]/);
      // Os pontos entre os itens não são lidos.
      const pontos = Array.from(
        raiz.querySelectorAll('[aria-hidden="true"]'),
      ).filter((no) => no.textContent === '·');
      expect(pontos).toHaveLength(2);
      await desmontar();
    });

    it('teclado: Tab passa pelo 188 e pelo site, nessa ordem', async () => {
      const { raiz, desmontar } = await montar(<AvisoDeApoio />);
      const usuario = userEvent.setup();
      await usuario.tab();
      expect(document.activeElement?.getAttribute('aria-label')).toBe(
        'Ligar para o CVV, 188',
      );
      await usuario.tab();
      expect(document.activeElement?.getAttribute('aria-label')).toBe(
        'Site do CVV, cvv.org.br, abre em outra aba',
      );
      await desmontar();
      void raiz;
    });
  },
);
