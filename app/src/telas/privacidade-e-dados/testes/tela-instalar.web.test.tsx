import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import {
  ehIphoneNoSafari,
  ouvirPedidoDeInstalacao,
  reiniciarPedidoDeInstalacao,
} from '../../../ui/pedido-de-instalacao';
import { reiniciarPreferenciaEmMemoria } from '../../../ui/preferencia-de-tema';
import { ProvedorDeTema } from '../../../ui/tema';
import { simularFocoVisivel } from '../../../ui/testes/modalidade-de-entrada';
import { textos } from '../textos';
import { TelaInstalar } from '../tela-instalar';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => {
  const { cloneElement } = jest.requireActual('react');
  return {
    useRouter: () => ({
      push: jest.fn(),
      replace: jest.fn(),
      back: jest.fn(),
      canGoBack: () => true,
    }),
    // Como o Link com asChild: entrega href ao filho.
    Link: ({
      href,
      children,
    }: {
      href: string;
      children: ReactElement<object>;
    }) => cloneElement(children, { href }),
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

// O pedido do teste: `prompt` e `userChoice` são controlados por quem testa.
function dispararPedido() {
  let resolver: (escolha: { outcome: string }) => void = () => {};
  let rejeitar: (erro: Error) => void = () => {};
  const userChoice = new Promise<{ outcome: string }>((resolve, reject) => {
    resolver = resolve;
    rejeitar = reject;
  });
  const prompt = jest.fn(async () => {});
  const evento = Object.assign(
    new Event('beforeinstallprompt', { cancelable: true }),
    { prompt, userChoice },
  );
  act(() => {
    window.dispatchEvent(evento);
  });
  return {
    evento,
    prompt,
    escolher: (outcome: string) => act(async () => resolver({ outcome })),
    falhar: () => act(async () => rejeitar(new Error('x'))),
  };
}

const botaoInstalar = () =>
  Array.from(raiz.querySelectorAll('[role="button"]')).find(
    (elemento) => elemento.textContent === textos.botaoInstalar,
  ) as HTMLElement | undefined;

async function violacoes() {
  const resultado = await axe.run(raiz, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return resultado.violations.map(
    (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
  );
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
    const { escolher } = dispararPedido();
    expect(botaoInstalar()).toBeDefined();
    expect(await violacoes()).toEqual([]);
    await act(async () => userEvent.click(botaoInstalar() as HTMLElement));
    await escolher('accepted');
    expect(raiz.textContent).toContain(textos.instalado);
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
    const link = raiz.querySelector('[role="link"][href]') as HTMLElement;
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

const painelDaExplicacao = () =>
  Array.from(raiz.querySelectorAll('[tabindex="-1"]')).find((elemento) =>
    elemento.textContent?.includes(textos.semPedidoDeInstalacao),
  );
const painelDoResultado = () =>
  raiz.querySelector('[tabindex="-1"]:not([role="heading"])');

describe('pedido de instalação', () => {
  it('o evento que chegou antes de abrir a página é usado uma vez', async () => {
    const { evento, prompt, escolher } = dispararPedido();
    expect(evento.defaultPrevented).toBe(true);
    await montar();
    expect(raiz.textContent).toContain(textos.navegadorVaiPedir);
    expect(raiz.textContent).not.toContain(textos.semPedidoDeInstalacao);
    await act(async () => userEvent.click(botaoInstalar() as HTMLElement));
    expect(prompt).toHaveBeenCalledTimes(1);
    await escolher('dismissed');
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

  it('com o pedido aberto o botão fica, desabilitado, e dois toques chamam prompt uma vez', async () => {
    const { prompt, escolher } = dispararPedido();
    await montar();
    await act(async () => userEvent.click(botaoInstalar() as HTMLElement));
    expect(botaoInstalar()).toBeDefined();
    expect(botaoInstalar()?.getAttribute('aria-disabled')).toBe('true');
    expect(raiz.textContent).not.toContain(textos.semPedidoDeInstalacao);
    await act(async () => userEvent.click(botaoInstalar() as HTMLElement));
    expect(prompt).toHaveBeenCalledTimes(1);
    await escolher('dismissed');
  });

  it('dois toques seguidos, sem esperar a renderização, chamam prompt uma vez', async () => {
    const { prompt, escolher } = dispararPedido();
    await montar();
    const elemento = botaoInstalar() as HTMLElement;
    await act(async () => {
      elemento.click();
      elemento.click();
    });
    expect(prompt).toHaveBeenCalledTimes(1);
    await escolher('dismissed');
  });

  it('recusado: a explicação aparece e o foco vai para o painel dela', async () => {
    const { escolher } = dispararPedido();
    await montar();
    await act(async () => userEvent.click(botaoInstalar() as HTMLElement));
    await escolher('dismissed');
    expect(raiz.textContent).toContain(textos.semPedidoDeInstalacao);
    const painel = painelDaExplicacao();
    expect(painel).toBeDefined();
    expect(document.activeElement).toBe(painel);
    expect((painel as HTMLElement).style.outlineStyle).toBe('none');
  });

  it('erro no pedido vale como recusa, com a explicação e o foco no painel', async () => {
    const { falhar } = dispararPedido();
    await montar();
    await act(async () => userEvent.click(botaoInstalar() as HTMLElement));
    await falhar();
    expect(raiz.textContent).toContain(textos.semPedidoDeInstalacao);
    expect(document.activeElement).toBe(painelDaExplicacao());
  });

  it('prompt que falha vale como recusa', async () => {
    const { prompt } = dispararPedido();
    prompt.mockRejectedValueOnce(new Error('x'));
    await montar();
    await act(async () => userEvent.click(botaoInstalar() as HTMLElement));
    expect(raiz.textContent).toContain(textos.semPedidoDeInstalacao);
  });

  it('aceito: texto de abertura e "Instalado na tela inicial", sem botão nem explicação, com o foco no resultado', async () => {
    const { escolher } = dispararPedido();
    await montar();
    await act(async () => userEvent.click(botaoInstalar() as HTMLElement));
    await escolher('accepted');
    expect(botaoInstalar()).toBeUndefined();
    expect(raiz.textContent).not.toContain(textos.semPedidoDeInstalacao);
    expect(raiz.textContent).not.toContain(textos.navegadorVaiPedir);
    expect(raiz.textContent).toContain(textos.textoDeInstalar);
    expect(raiz.textContent).toContain(textos.instalado);
    expect(document.activeElement).toBe(painelDoResultado());
    expect(document.activeElement?.textContent).toBe(textos.instalado);
  });

  it('appinstalled leva ao mesmo estado do aceito', async () => {
    dispararPedido();
    await montar();
    // Tira o foco do título para provar que ele volta.
    await act(async () => (document.activeElement as HTMLElement)?.blur());
    await act(async () => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(botaoInstalar()).toBeUndefined();
    expect(raiz.textContent).not.toContain(textos.semPedidoDeInstalacao);
    expect(raiz.textContent).toContain(textos.textoDeInstalar);
    expect(document.activeElement).toBe(painelDoResultado());
    expect(document.activeElement?.textContent).toBe(textos.instalado);
  });

  it('um evento novo depois de recusado, aceito ou durante o pedido volta a oferecer o botão', async () => {
    const primeiro = dispararPedido();
    await montar();
    await act(async () => userEvent.click(botaoInstalar() as HTMLElement));
    await primeiro.escolher('accepted');
    expect(botaoInstalar()).toBeUndefined();
    const segundo = dispararPedido();
    expect(botaoInstalar()).toBeDefined();
    expect(botaoInstalar()?.getAttribute('aria-disabled')).not.toBe('true');
    await act(async () => userEvent.click(botaoInstalar() as HTMLElement));
    // Evento novo durante o pedido aberto: a escolha atrasada não o apaga.
    dispararPedido();
    await segundo.escolher('dismissed');
    expect(botaoInstalar()).toBeDefined();
    expect(raiz.textContent).not.toContain(textos.semPedidoDeInstalacao);
  });

  it('o botão tem papel de botão', async () => {
    dispararPedido();
    await montar();
    expect(botaoInstalar()?.getAttribute('role')).toBe('button');
  });
});

describe('antes de o app saber o aparelho', () => {
  it.each([
    ['iPhone no Safari', AGENTE_IPHONE],
    ['Android', AGENTE_ANDROID],
  ])('no servidor e no primeiro commit (%s): nada aparece', (_nome, agente) => {
    definirAgente(agente);
    dispararPedido();
    simularEsquema('light');
    const html = renderToString(
      <ProvedorDeTema>
        <TelaInstalar />
      </ProvedorDeTema>,
    );
    // Vazio de propósito: sem a proteção de PaginaInterna, o título e o texto
    // de abertura apareceriam aqui.
    expect(html).not.toContain(textos.textoDeInstalar);
    expect(html).not.toContain(textos.instalar);
    expect(html).not.toContain(textos.semPedidoDeInstalacao);
    expect(html).not.toContain(textos.botaoInstalar);
    expect(html).not.toContain(textos.noSafari);
  });
});

describe('ehIphoneNoSafari', () => {
  it('reconhece o Safari do iPhone', () => {
    expect(ehIphoneNoSafari(AGENTE_IPHONE)).toBe(true);
  });

  it.each([
    'CriOS/140.0',
    'FxiOS/140.0',
    'EdgiOS/140.0',
    'OPiOS/16.0',
    'OPT/5.0',
    'GSA/300.0',
    'DuckDuckGo/7',
    'YaBrowser/25.0',
    'Instagram 350.0',
    'FBAN/FBIOS',
    'FBAV/450.0',
  ])('exclui o navegador do iPhone com %s', (marca) => {
    expect(ehIphoneNoSafari(`${AGENTE_IPHONE} ${marca}`)).toBe(false);
  });

  it.each([
    ['Safari do Mac e do iPad', AGENTE_IPAD],
    ['Chrome do Android', AGENTE_ANDROID],
  ])('exclui %s', (_nome, agente) => {
    expect(ehIphoneNoSafari(agente)).toBe(false);
  });
});

describe('link Exportar diário', () => {
  it('é um link para Exportar, com o anel de foco só enquanto tem foco', async () => {
    const restaurar = simularFocoVisivel();
    definirAgente(AGENTE_IPHONE);
    await montar();
    const link = raiz.querySelector('[role="link"][href]') as HTMLElement;
    expect(link.getAttribute('href')).toBe('/privacidade-e-dados/exportar');
    expect(link.textContent).toBe(textos.exportar);
    const anel = () => getComputedStyle(link).outlineWidth === '2px';
    expect(anel()).toBe(false);
    await act(async () => link.focus());
    expect(anel()).toBe(true);
    await act(async () => link.blur());
    expect(anel()).toBe(false);
    restaurar();
  });
});
