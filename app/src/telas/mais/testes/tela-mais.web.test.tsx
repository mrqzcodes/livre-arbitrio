import axe from 'axe-core';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { ProvedorDeTema } from '../../../ui/tema';
import { TelaMais } from '../tela-mais';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  return {
    usePathname: () => '/mais',
    Link: ({
      href,
      children,
    }: {
      href: string;
      children: React.ReactElement;
    }) => React.cloneElement(children, { href }),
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

let raiz: HTMLElement;
let react: Root;
const pedirTelaCheia = jest.fn(async () => {});

async function montar(esquema: 'light' | 'dark' = 'light') {
  simularEsquema(esquema);
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <TelaMais />
      </ProvedorDeTema>,
    );
  });
}

beforeEach(() => {
  pedirTelaCheia.mockClear();
  document.documentElement.requestFullscreen = pedirTelaCheia;
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});

afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
  delete (document.documentElement as { requestFullscreen?: unknown })
    .requestFullscreen;
});

const linhas = () => Array.from(raiz.querySelectorAll<HTMLElement>('a'));
const linha = (nome: string) =>
  linhas().find((ancora) => ancora.textContent === nome) as HTMLElement;

// O contraste vem dos pares de tokens (contraste.test.ts); o jsdom não calcula
// cor renderizada.
async function violacoes() {
  const resultado = await axe.run(raiz, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return resultado.violations.map(
    (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
  );
}

describe('Mais', () => {
  it('tem o título da área e as quatro áreas que não cabem na barra, em lista', async () => {
    await montar();
    expect(raiz.querySelector('h1')?.textContent).toBe('Mais');
    expect(
      raiz.querySelectorAll('[role="list"] > [role="listitem"]'),
    ).toHaveLength(4);
    expect(
      linhas().map((ancora) => [
        ancora.textContent,
        ancora.getAttribute('href'),
      ]),
    ).toEqual([
      ['Pilares', '/pilares'],
      ['Leituras', '/leituras'],
      ['Modo vitrine', '/modo-vitrine'],
      ['Privacidade e dados', '/privacidade-e-dados'],
    ]);
  });

  it('o teclado percorre as linhas na ordem', async () => {
    const usuario = userEvent.setup();
    await montar();
    for (const ancora of linhas()) {
      await act(async () => usuario.tab());
      expect(document.activeElement).toBe(ancora);
    }
  });

  it('tocar em Modo vitrine pede a tela cheia uma vez; as outras, não', async () => {
    const usuario = userEvent.setup();
    await montar();
    await act(async () => usuario.click(linha('Pilares')));
    expect(pedirTelaCheia).not.toHaveBeenCalled();
    await act(async () => usuario.click(linha('Modo vitrine')));
    expect(pedirTelaCheia).toHaveBeenCalledTimes(1);
  });

  it.each(['light', 'dark'] as const)(
    'não tem violações do axe no tema %s',
    async (esquema) => {
      await montar(esquema);
      expect(await violacoes()).toEqual([]);
    },
  );
});
