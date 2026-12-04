import axe from 'axe-core';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { EstruturaDeNavegacao } from '../estrutura-de-navegacao';
import { ProvedorDeTema } from '../tema';
import { simularFocoVisivel } from './modalidade-de-entrada';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// O roteador não roda no jsdom: Link e usePathname são trocados por versões
// simples. O comportamento do menu (foco, Esc, inert) é o que está em teste.
const mockLargura = jest.fn<number, []>();
jest.mock('../largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura(),
}));

let mockCaminhoAtual = '/pilares';
jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  return {
    usePathname: () => mockCaminhoAtual,
    Link: ({
      href,
      children,
    }: {
      href: string;
      children: React.ReactElement<{ onPress?: () => void }>;
    }) =>
      React.cloneElement(children, {
        href,
        onPress: () => {
          mockCaminhoAtual = href;
          children.props.onPress?.();
        },
      }),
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

beforeEach(() => {
  mockCaminhoAtual = '/pilares';
  simularEsquema('light');
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});

afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
});

async function montar(largura: number) {
  mockLargura.mockReturnValue(largura);
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <EstruturaDeNavegacao>
          <h1>Pilares</h1>
        </EstruturaDeNavegacao>
      </ProvedorDeTema>,
    );
  });
}

const botao = () =>
  document.querySelector<HTMLElement>('[aria-expanded]') as HTMLElement;
const itens = () => Array.from(document.querySelectorAll<HTMLElement>('a'));
const emInerte = () =>
  Array.from(document.querySelectorAll('[inert]')).map(
    (e) => e.textContent ?? '',
  );

async function violacoes() {
  const resultado = await axe.run(document.body, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return resultado.violations.map((v) => `${v.id}: ${v.nodes.length}`);
}

describe('anel de foco do menu do celular na web', () => {
  let restaurar: () => void;
  beforeEach(() => {
    restaurar = simularFocoVisivel();
  });
  afterEach(() => restaurar());
  const temAnel = (e: HTMLElement) =>
    getComputedStyle(e).outlineWidth === '2px';

  it('aberto com o mouse: botão e primeiro item sem anel; Tab mostra o anel', async () => {
    const usuario = userEvent.setup();
    await montar(320);
    await act(async () => usuario.click(botao()));
    expect(document.activeElement).toBe(itens()[0]);
    expect(temAnel(itens()[0] as HTMLElement)).toBe(false);
    expect(temAnel(botao())).toBe(false);
    await act(async () => usuario.tab());
    expect(document.activeElement).toBe(itens()[1]);
    expect(temAnel(itens()[1] as HTMLElement)).toBe(true);
  });

  it('aberto com o teclado: primeiro item com anel', async () => {
    const usuario = userEvent.setup();
    await montar(320);
    await act(async () => botao().focus());
    await act(async () => usuario.keyboard('{Enter}'));
    expect(document.activeElement).toBe(itens()[0]);
    expect(temAnel(itens()[0] as HTMLElement)).toBe(true);
  });
});

describe('menu do celular na web', () => {
  it('abre com o teclado, manda o foco ao primeiro item e deixa o resto inerte', async () => {
    const usuario = userEvent.setup();
    await montar(320);
    expect(botao().getAttribute('aria-label')).toBe('Abrir menu');
    expect(botao().getAttribute('aria-expanded')).toBe('false');
    expect(itens()).toHaveLength(0);
    await act(async () => botao().focus());
    await act(async () => usuario.keyboard('{Enter}'));
    expect(botao().getAttribute('aria-label')).toBe('Fechar menu');
    expect(botao().getAttribute('aria-expanded')).toBe('true');
    expect(itens().map((a) => a.textContent)).toEqual([
      'Meu diário',
      'Escolhas e retornos',
      'Leituras',
      'Pilares',
      'Modo vitrine',
      'Privacidade e dados',
    ]);
    expect(document.activeElement).toBe(itens()[0]);
    expect(emInerte()).toHaveLength(2);
    expect(itens()[3]?.getAttribute('aria-current')).toBe('page');
  });

  it('Tab circula só entre o botão e os itens, nos dois sentidos', async () => {
    const usuario = userEvent.setup();
    await montar(320);
    await act(async () => usuario.click(botao()));
    const ordem = [botao(), ...itens()];
    // Do primeiro item até o último, e daí de volta ao botão.
    for (let i = 1; i < itens().length; i++) {
      await act(async () => usuario.tab());
      expect(document.activeElement).toBe(itens()[i]);
    }
    await act(async () => usuario.tab());
    expect(document.activeElement).toBe(botao());
    await act(async () => usuario.tab());
    expect(document.activeElement).toBe(itens()[0]);
    await act(async () => usuario.tab({ shift: true }));
    expect(document.activeElement).toBe(botao());
    await act(async () => usuario.tab({ shift: true }));
    expect(document.activeElement).toBe(ordem[ordem.length - 1]);
  });

  it('Esc fecha o menu e devolve o foco ao botão', async () => {
    const usuario = userEvent.setup();
    await montar(320);
    await act(async () => usuario.click(botao()));
    expect(itens().length).toBe(6);
    await act(async () => usuario.keyboard('{Escape}'));
    expect(itens()).toHaveLength(0);
    expect(botao().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(botao());
    expect(emInerte()).toHaveLength(0);
  });

  it('tocar num item fecha o menu', async () => {
    const usuario = userEvent.setup();
    await montar(320);
    await act(async () => usuario.click(botao()));
    await act(async () => usuario.click(itens()[2] as HTMLElement));
    expect(itens()).toHaveLength(0);
    expect(botao().getAttribute('aria-label')).toBe('Abrir menu');
  });

  it.each(['light', 'dark'] as const)(
    'não tem violações do axe, fechado e aberto, no tema %s',
    async (esquema) => {
      simularEsquema(esquema);
      const usuario = userEvent.setup();
      await montar(320);
      expect(await violacoes()).toEqual([]);
      await act(async () => usuario.click(botao()));
      expect(await violacoes()).toEqual([]);
    },
  );
});

describe('menu lateral na web', () => {
  it.each(['light', 'dark'] as const)(
    'tem as seis áreas, a logo nomeada e nenhuma violação do axe no tema %s',
    async (esquema) => {
      simularEsquema(esquema);
      await montar(1280);
      expect(document.querySelector('[aria-expanded]')).toBeNull();
      expect(itens()).toHaveLength(6);
      expect(
        document
          .querySelector('[role="navigation"]')
          ?.getAttribute('aria-label'),
      ).toBe('Menu');
      const logos = Array.from(document.querySelectorAll('img'));
      expect(logos.map((i) => i.getAttribute('alt'))).toEqual([
        'Livre Arbítrio',
        'Livre Arbítrio',
      ]);
      expect(await violacoes()).toEqual([]);
    },
  );

  it('não usa atributo style no HTML estático das áreas', async () => {
    await montar(320);
    expect(raiz.querySelector('[style]')).toBeNull();
  });
});
