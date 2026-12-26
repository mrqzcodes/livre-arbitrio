import axe from 'axe-core';
import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { EstruturaDeNavegacao } from '../estrutura-de-navegacao';
import { ProvedorDeTema } from '../tema';
import { folhaFechada } from './folha-fechada';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// O roteador não roda no jsdom: Link, useRouter e usePathname são trocados por
// versões simples. O que está em teste é a barra inferior do celular e o menu
// lateral do computador.
const mockLargura = jest.fn<number, []>();
jest.mock('../largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura(),
}));

let mockCaminhoAtual = '/pilares';
const mockEmpurrar = jest.fn();
jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  return {
    usePathname: () => mockCaminhoAtual,
    useRouter: () => ({ push: mockEmpurrar }),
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
  mockEmpurrar.mockClear();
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
        <EstruturaDeNavegacao folha={folhaFechada}>
          <h1>Pilares</h1>
        </EstruturaDeNavegacao>
      </ProvedorDeTema>,
    );
  });
}

const barra = () => document.querySelector<HTMLElement>('[aria-label="Áreas"]');
const itens = () => Array.from(document.querySelectorAll<HTMLElement>('a'));
const novoRegistro = () =>
  document.querySelector<HTMLElement>(
    '[role="button"][aria-label="Novo registro"]',
  ) as HTMLElement;

async function violacoes() {
  const resultado = await axe.run(document.body, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return resultado.violations.map(
    (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
  );
}

describe('barra inferior do celular na web', () => {
  it('é a navegação "Áreas", sem cabeçalho nem logo, depois do conteúdo', async () => {
    await montar(320);
    expect(barra()?.getAttribute('role')).toBe('navigation');
    expect(document.querySelector('[role="banner"]')).toBeNull();
    expect(document.querySelector('img')).toBeNull();
    const principal = document.querySelector('[role="main"]') as HTMLElement;
    expect(principal.contains(barra())).toBe(false);
    expect(
      principal.compareDocumentPosition(barra() as Element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('o teclado percorre Diário, Evolução, Novo registro, Escolhas e Mais', async () => {
    const usuario = userEvent.setup();
    await montar(320);
    const nomes: string[] = [];
    for (let indice = 0; indice < 5; indice++) {
      await act(async () => usuario.tab());
      const focado = document.activeElement as HTMLElement;
      nomes.push(focado.getAttribute('aria-label') ?? focado.textContent ?? '');
    }
    expect(nomes).toEqual([
      'Diário',
      'Evolução',
      'Novo registro',
      'Escolhas',
      'Mais',
    ]);
  });

  // As áreas que ficam em Mais marcam Mais. No app, o Modo vitrine abre em
  // tela cheia, sem a barra (PV-02); aqui a estrutura é montada direto.
  it.each([
    ['/meu-diario/calendario', 'Diário'],
    ['/evolucao', 'Evolução'],
    ['/escolhas-e-retornos', 'Escolhas'],
    ['/mais', 'Mais'],
    ['/pilares', 'Mais'],
    ['/leituras', 'Mais'],
    ['/modo-vitrine', 'Mais'],
    ['/privacidade-e-dados', 'Mais'],
    ['/privacidade-e-dados/importar', 'Mais'],
  ])('em %s só %s fica marcado como atual', async (caminho, nome) => {
    mockCaminhoAtual = caminho;
    await montar(320);
    const atuais = itens().filter(
      (item) => item.getAttribute('aria-current') === 'page',
    );
    expect(atuais.map((item) => item.textContent)).toEqual([nome]);
  });

  it('os links levam ao endereço de cada área', async () => {
    await montar(320);
    expect(itens().map((item) => item.getAttribute('href'))).toEqual([
      '/meu-diario',
      '/evolucao',
      '/escolhas-e-retornos',
      '/mais',
    ]);
  });

  it('Novo registro é um botão com nome; Enter e clique abrem o registro', async () => {
    const usuario = userEvent.setup();
    await montar(320);
    expect(novoRegistro().textContent).toBe('');
    await act(async () => novoRegistro().focus());
    await act(async () => usuario.keyboard('{Enter}'));
    expect(mockEmpurrar).toHaveBeenLastCalledWith('/novo-registro');
    await act(async () => usuario.click(novoRegistro()));
    expect(mockEmpurrar).toHaveBeenCalledTimes(2);
  });

  // Protótipo do redesenho: cobrem a barra, porque cada uma tem a própria saída
  // (Voltar ou Cancelar). Novo registro e retorno abrem na folha, por cima dela:
  // src/testes/folha-do-registro.test.tsx.
  it.each(['/registro', '/registro/apagar', '/registro/apagar-pedido'])(
    'não aparece em %s',
    async (caminho) => {
      mockCaminhoAtual = caminho;
      await montar(320);
      expect(barra()).toBeNull();
    },
  );

  it.each(['light', 'dark'] as const)(
    'não tem violações do axe no tema %s',
    async (esquema) => {
      simularEsquema(esquema);
      await montar(390);
      expect(await violacoes()).toEqual([]);
    },
  );

  it('entra depois da hidratação: o HTML estático não tem a barra', () => {
    mockLargura.mockReturnValue(0);
    const html = renderToString(
      <ProvedorDeTema>
        <EstruturaDeNavegacao folha={folhaFechada}>
          <h1>Pilares</h1>
        </EstruturaDeNavegacao>
      </ProvedorDeTema>,
    );
    expect(html).not.toContain('aria-label="Áreas"');
    expect(html).not.toMatch(/\sstyle=/);
  });
});

describe('menu lateral na web', () => {
  it.each(['light', 'dark'] as const)(
    'tem as sete áreas, a logo nomeada e nenhuma violação do axe no tema %s',
    async (esquema) => {
      simularEsquema(esquema);
      await montar(1280);
      expect(barra()).toBeNull();
      expect(itens().map((item) => item.textContent)).toEqual([
        'Meu diário',
        'Evolução',
        'Escolhas e retornos',
        'Leituras',
        'Pilares',
        'Modo vitrine',
        'Privacidade e dados',
      ]);
      expect(
        document
          .querySelector('[role="navigation"]')
          ?.getAttribute('aria-label'),
      ).toBe('Menu');
      const logos = Array.from(document.querySelectorAll('img'));
      expect(logos.map((logo) => logo.getAttribute('alt'))).toEqual([
        'Livre Arbítrio',
        'Livre Arbítrio',
      ]);
      expect(await violacoes()).toEqual([]);
    },
  );
});

// Girar um tablet que cruza 960 px (VF-24).
describe('a janela muda de largura', () => {
  it.each([
    [768, 1024],
    [1024, 768],
  ])(
    'de %i para %i px a navegação troca e a tela continua a mesma, sem remontar',
    async (antes, depois) => {
      await montar(antes);
      const tela = document.querySelector('h1');
      await montar(depois);
      expect(barra() === null).toBe(depois >= 960);
      expect(document.querySelector('[aria-label="Menu"]') === null).toBe(
        depois < 960,
      );
      expect(document.querySelector('h1')).toBe(tela);
    },
  );
});
