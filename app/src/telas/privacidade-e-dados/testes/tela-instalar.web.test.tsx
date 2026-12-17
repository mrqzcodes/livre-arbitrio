import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  ouvirPedidoDeInstalacao,
  reiniciarPedidoDeInstalacao,
} from '../../../ui/pedido-de-instalacao';
import { reiniciarPreferenciaEmMemoria } from '../../../ui/preferencia-de-tema';
import { ProvedorDeTema } from '../../../ui/tema';
import { textos } from '../textos';
import { TelaInstalar } from '../tela-instalar';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => {
  const { createElement } = jest.requireActual('react');
  return {
    useRouter: () => ({
      push: jest.fn(),
      replace: jest.fn(),
      back: jest.fn(),
      canGoBack: () => true,
    }),
    Link: ({ href, children }: { href: string; children: string }) =>
      createElement('a', { href }, children),
  };
});

const AGENTE_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const AGENTE_CHROME_NO_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0 Mobile/15E148 Safari/604.1';
const AGENTE_IPAD =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';
const AGENTE_ANDROID =
  'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36';

function definirAgente(agente: string) {
  Object.defineProperty(navigator, 'userAgent', {
    configurable: true,
    value: agente,
  });
}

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

async function montar(esquema: 'light' | 'dark' = 'light') {
  simularEsquema(esquema);
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <TelaInstalar />
      </ProvedorDeTema>,
    );
  });
}

function dispararPedido() {
  const prompt = jest.fn(async () => {});
  const evento = Object.assign(
    new Event('beforeinstallprompt', { cancelable: true }),
    { prompt },
  );
  act(() => {
    window.dispatchEvent(evento);
  });
  return { evento, prompt };
}

const botaoInstalar = () =>
  Array.from(raiz.querySelectorAll('[role="button"]')).find(
    (elemento) => elemento.textContent === textos.botaoInstalar,
  ) as HTMLElement | undefined;

async function violacoes() {
  const resultado = await axe.run(raiz, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return resultado.violations.map((v) => `${v.id}: ${v.nodes.length}`);
}

beforeAll(() => ouvirPedidoDeInstalacao());
beforeEach(() => {
  localStorage.clear();
  reiniciarPreferenciaEmMemoria();
  reiniciarPedidoDeInstalacao();
  definirAgente(AGENTE_ANDROID);
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});
afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
});

describe.each(['light', 'dark'] as const)('Instalar no tema %s', (esquema) => {
  it('os três estados não têm violações do axe', async () => {
    definirAgente(AGENTE_IPHONE);
    await montar(esquema);
    expect(await violacoes()).toEqual([]);
    await act(async () => react.unmount());
    react = createRoot(raiz);

    definirAgente(AGENTE_ANDROID);
    await montar(esquema);
    expect(await violacoes()).toEqual([]);
    dispararPedido();
    expect(botaoInstalar()).toBeDefined();
    expect(await violacoes()).toEqual([]);
  });
});

describe('iPhone no Safari', () => {
  beforeEach(() => definirAgente(AGENTE_IPHONE));

  it('mostra os textos aprovados, na ordem, sem botão Instalar', async () => {
    await montar();
    const texto = raiz.textContent as string;
    const ordem = [
      textos.instalar,
      textos.textoDeInstalar,
      textos.avisoDoIphone,
      textos.exportar,
      textos.noSafari,
      '1' + textos.passo1.join(''),
      '2' + textos.passo2.join(''),
      '3' + textos.passo3,
      textos.depoisAbra,
    ];
    let posicao = 0;
    for (const trecho of ordem) {
      const achado = texto.indexOf(trecho, posicao);
      expect(achado).toBeGreaterThanOrEqual(posicao);
      posicao = achado + trecho.length;
    }
    expect(botaoInstalar()).toBeUndefined();
    expect(texto).not.toContain(textos.semPedidoDeInstalacao);
  });

  it('os passos são uma lista de três itens, com os ícones escondidos', async () => {
    await montar();
    const itens = raiz.querySelectorAll('[role="list"] [role="listitem"]');
    expect(itens).toHaveLength(3);
    expect(itens[0]!.querySelectorAll('svg[aria-hidden="true"]').length).toBe(
      1,
    );
    expect(itens[1]!.querySelectorAll('svg[aria-hidden="true"]').length).toBe(
      1,
    );
    expect(
      raiz.querySelector('[role="heading"][aria-level="2"]')?.textContent,
    ).toBe(textos.noSafari);
  });

  it('o link do aviso leva a Exportar diário', async () => {
    await montar();
    const link = raiz.querySelector('a') as HTMLAnchorElement;
    expect(link.textContent).toBe(textos.exportar);
    expect(link.getAttribute('href')).toBe('/privacidade-e-dados/exportar');
  });
});

describe('outros aparelhos sem pedido', () => {
  it.each([
    ['Chrome no iPhone', AGENTE_CHROME_NO_IPHONE],
    ['Safari no Mac ou iPad', AGENTE_IPAD],
    ['navegador sem pedido', AGENTE_ANDROID],
  ])('%s mostra a explicação', async (_nome, agente) => {
    definirAgente(agente);
    await montar();
    expect(raiz.textContent).toContain(textos.semPedidoDeInstalacao);
    expect(botaoInstalar()).toBeUndefined();
    expect(raiz.querySelector('[role="list"]')).toBeNull();
  });
});

describe('pedido de instalação', () => {
  it('o evento que chegou antes de abrir a página é usado uma vez', async () => {
    const { evento, prompt } = dispararPedido();
    expect(evento.defaultPrevented).toBe(true);
    await montar();
    expect(raiz.textContent).toContain(textos.navegadorVaiPedir);
    expect(raiz.textContent).not.toContain(textos.semPedidoDeInstalacao);
    await act(async () => userEvent.click(botaoInstalar() as HTMLElement));
    expect(prompt).toHaveBeenCalledTimes(1);
    // Usado (aceito ou recusado) e sem novo evento: estado 3.
    expect(botaoInstalar()).toBeUndefined();
    expect(raiz.textContent).toContain(textos.semPedidoDeInstalacao);
  });

  it('o evento que chega depois de abrir a página troca o estado', async () => {
    await montar();
    expect(raiz.textContent).toContain(textos.semPedidoDeInstalacao);
    dispararPedido();
    expect(botaoInstalar()).toBeDefined();
    expect(raiz.textContent).not.toContain(textos.semPedidoDeInstalacao);
  });

  it('recusar o pedido não lança erro e leva ao estado 3', async () => {
    const { prompt } = dispararPedido();
    prompt.mockRejectedValueOnce(new Error('recusado'));
    await montar();
    await act(async () => userEvent.click(botaoInstalar() as HTMLElement));
    expect(raiz.textContent).toContain(textos.semPedidoDeInstalacao);
  });

  it('um novo evento depois da recusa volta a oferecer o botão', async () => {
    dispararPedido();
    await montar();
    await act(async () => userEvent.click(botaoInstalar() as HTMLElement));
    dispararPedido();
    expect(botaoInstalar()).toBeDefined();
  });

  it('o botão tem papel e nome acessíveis', async () => {
    dispararPedido();
    await montar();
    expect(botaoInstalar()?.getAttribute('role')).toBe('button');
  });
});
