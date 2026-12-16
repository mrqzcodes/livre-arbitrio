import axe from 'axe-core';
import { act, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { TelaRegistroGuardado } from '../../registro/tela-registro-guardado';
import { TelaRegistroAberto } from '../tela-registro-aberto';
import { registro, repositorioFalso } from './fixtures';
import { ProvedorDeTema } from '../../../ui/tema';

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

const registroComAlerta = registro({
  id: 'a',
  texto: 'Hoje foi muito pesado.',
  alerta_apoio: true,
});
const registroGuardado = {
  ...registroComAlerta,
  registro: { ...registroComAlerta.registro, peso_final: 80 },
} as RegistroCompleto;

const telas: [string, () => ReactElement][] = [
  [
    'Registro guardado',
    () => (
      <TelaRegistroGuardado
        registro={registroGuardado}
        aoVoltarAoDiario={() => {}}
      />
    ),
  ],
  [
    'registro aberto',
    () => (
      <TelaRegistroAberto
        id="a"
        origem="/meu-diario"
        repositorio={repositorioFalso([registroComAlerta])}
      />
    ),
  ],
];

describe.each(['light', 'dark'] as const)(
  'aviso de apoio, tema %s',
  (esquema) => {
    beforeEach(() => simularEsquema(esquema));

    it.each(telas)(
      '%s: aside com título, links e sem violações do axe',
      async (_nome, tela) => {
        const { raiz, desmontar } = await montar(tela());
        const aviso = raiz.querySelector('aside');
        const titulo = aviso?.querySelector('h2');
        expect(titulo?.textContent).toBe('Apoio emocional');
        expect(aviso?.getAttribute('aria-labelledby')).toBe(titulo?.id);
        expect(await violacoes(raiz)).toEqual([]);
        await desmontar();
      },
    );

    it.each(telas)(
      '%s: o aviso vem logo depois da anotação',
      async (_nome, tela) => {
        const { raiz, desmontar } = await montar(tela());
        const anotacao = Array.from(raiz.querySelectorAll('div')).find(
          (no) =>
            no.textContent === 'Hoje foi muito pesado.' &&
            no.children.length === 0,
        );
        // A anotação fica numa caixa; o aviso é o irmão seguinte da caixa.
        expect(anotacao?.parentElement?.nextElementSibling?.tagName).toBe(
          'ASIDE',
        );
        await desmontar();
      },
    );

    it.each([
      ['só espaços', '   '],
      ['espaços e quebra de linha', '  \n \t\n  '],
    ])('sem aviso com anotação de %s', async (_nome, texto) => {
      const vazio = registro({ id: 'v', texto, alerta_apoio: true });
      const { raiz, desmontar } = await montar(
        <TelaRegistroAberto
          id="v"
          origem="/meu-diario"
          repositorio={repositorioFalso([vazio])}
        />,
      );
      expect(raiz.querySelector('aside')).toBeNull();
      await desmontar();
    });
  },
);
