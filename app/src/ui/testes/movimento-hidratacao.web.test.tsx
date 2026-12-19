/** @jest-environment node */
/* eslint-disable @typescript-eslint/no-require-imports -- cada lado carrega os módulos de novo */
// Servidor e navegador de verdade separados: o HTML sai no Node, sem `window`,
// como no build do Expo; só depois nasce o DOM, e os módulos são relidos.
const semDom = { ...Object.getOwnPropertyDescriptors(globalThis) };
const doNavegador = [
  'document',
  'navigator',
  'Node',
  'Element',
  'HTMLElement',
  'MutationObserver',
  'getComputedStyle',
  'requestAnimationFrame',
  'cancelAnimationFrame',
] as const;

function secaoNoTema() {
  const { SecaoDeMovimento } = require('../catalogo/secao-de-movimento');
  const { ProvedorDeTema } = require('../tema');
  return (
    <ProvedorDeTema>
      <SecaoDeMovimento />
    </ProvedorDeTema>
  );
}

function htmlDoServidor(): string {
  jest.resetModules();
  expect(typeof window).toBe('undefined');
  return require('react-dom/server').renderToString(secaoNoTema());
}

function abrirNavegador(html: string, reduzir: boolean) {
  const { JSDOM } = require('jsdom');
  const { window: janela } = new JSDOM(
    `<!doctype html><body><div id="root">${html}</div></body>`,
    { pretendToBeVisual: true },
  );
  janela.matchMedia = (consulta: string) => ({
    matches: reduzir && consulta.includes('reduced-motion'),
    media: consulta,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  const definir = (nome: string, value: unknown) =>
    Object.defineProperty(globalThis, nome, {
      value,
      configurable: true,
      writable: true,
    });
  definir('window', janela);
  for (const nome of doNavegador) definir(nome, janela[nome]);
  definir('IS_REACT_ACT_ENVIRONMENT', true);
  jest.resetModules();
  return janela;
}

// Devolve o que o React reclamou e a opacidade do primeiro item da sequência.
async function hidratar(html: string, reduzir: boolean) {
  const janela = abrirNavegador(html, reduzir);
  const reclamacoes: string[] = [];
  const espiao = jest
    .spyOn(console, 'error')
    .mockImplementation((...partes) => {
      reclamacoes.push(partes.map(String).join(' '));
    });
  const { act } = require('react');
  const { hydrateRoot } = require('react-dom/client');
  const recipiente = janela.document.getElementById('root');
  let raiz: { unmount: () => void };
  await act(async () => {
    raiz = hydrateRoot(recipiente, secaoNoTema(), {
      onRecoverableError: (erro: Error) => reclamacoes.push(erro.message),
    });
  });
  const opacidade = recipiente.querySelector('[data-testid="movimento-item"]')
    .style.opacity;
  await act(async () => raiz.unmount());
  espiao.mockRestore();
  return { reclamacoes, opacidade };
}

afterEach(() => {
  for (const nome of ['window', ...doNavegador]) {
    const original = semDom[nome as keyof typeof semDom];
    if (original) Object.defineProperty(globalThis, nome, original);
    else delete (globalThis as Record<string, unknown>)[nome];
  }
});

it('o HTML do servidor sai com style=, que a CSP não aceita', () => {
  const itens = htmlDoServidor().match(/<div[^>]*movimento-item[^>]*>/g) ?? [];
  expect(itens).toHaveLength(8);
  // Por isso nenhuma tela animada pode sair no HTML estático.
  expect(itens[0]).toContain('style="opacity:0;');
});

it('hidrata sem divergência', async () => {
  const { reclamacoes } = await hidratar(htmlDoServidor(), false);
  expect(reclamacoes).toEqual([]);
});

// Limite conhecido, não um desejo: o servidor não sabe que o aparelho pede
// "reduzir movimento" e desenha o item fora do lugar. Quando a leitura passar a
// valer depois da hidratação (RD-02), este teste muda.
it('com "reduzir movimento" no aparelho, a hidratação diverge', async () => {
  const { reclamacoes, opacidade } = await hidratar(htmlDoServidor(), true);
  expect(reclamacoes).toHaveLength(1);
  expect(reclamacoes[0]).toContain("didn't match the client properties");
  // O item não some: a Reanimated põe o valor certo logo depois.
  expect(opacidade).toBe('1');
});
