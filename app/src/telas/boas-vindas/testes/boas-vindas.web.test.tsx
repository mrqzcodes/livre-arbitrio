import axe from 'axe-core';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { reiniciarPreferenciaEmMemoria } from '../../../ui/preferencia-de-tema';
import { ProvedorDeTema } from '../../../ui/tema';
import { definirAvisoDeDiarioApagado, reiniciarBoasVindas } from '../estado';
import { PortaoDasBoasVindas } from '../portao';
import { TelaBoasVindas } from '../tela-boas-vindas';
import { textos } from '../textos';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let mockCaminho = '/';
const mockRoteador = { replace: jest.fn() };
jest.mock('expo-router', () => ({
  useRouter: () => mockRoteador,
  usePathname: () => mockCaminho,
  useRootNavigationState: () => ({ key: 'raiz' }),
  useSegments: () => [],
}));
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

let raiz: HTMLElement;
let react: Root;

beforeEach(() => {
  localStorage.clear();
  reiniciarPreferenciaEmMemoria();
  reiniciarBoasVindas();
  mockCaminho = '/';
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});
afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
});

const esperarOAnuncio = () =>
  act(async () => {
    await new Promise((resolverPromessa) => setTimeout(resolverPromessa, 300));
  });

async function montar() {
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <TelaBoasVindas repositorio={{ gravarPreferencia: jest.fn() }} />
      </ProvedorDeTema>,
    );
  });
}

describe('Boas-vindas na web', () => {
  it('o h1 recebe o foco ao abrir e a logo é decorativa', async () => {
    await montar();
    const h1 = raiz.querySelector('h1');
    expect(h1?.textContent).toBe(textos.titulo);
    expect(document.activeElement).toBe(h1);
    const logos = Array.from(raiz.querySelectorAll('img'));
    expect(logos.length).toBeGreaterThan(0);
    logos.forEach((img) => expect(img.getAttribute('alt')).toBe(''));
  });

  it('o aviso de apagado é role="status" e não recebe o foco', async () => {
    definirAvisoDeDiarioApagado();
    await montar();
    const status = raiz.querySelector('[role="status"]');
    // Nasce vazia e recebe o texto depois do foco no h1.
    expect(status?.textContent).toBe('');
    await esperarOAnuncio();
    expect(status?.textContent).toBe(textos.apagado);
    expect(document.activeElement).toBe(raiz.querySelector('h1'));
  });

  it('a ordem do DOM segue o D-07', async () => {
    definirAvisoDeDiarioApagado();
    await montar();
    await esperarOAnuncio();
    const texto = raiz.textContent ?? '';
    const ordem = [
      textos.apagado,
      textos.titulo,
      textos.abertura,
      ...textos.pontos.map((ponto) => ponto.titulo),
      textos.aviso,
      textos.botao,
    ].map((trecho) => texto.indexOf(trecho));
    expect(ordem.every((posicao) => posicao >= 0)).toBe(true);
    expect([...ordem].sort((primeiro, segundo) => primeiro - segundo)).toEqual(
      ordem,
    );
  });

  it('depois de "Começar", o foco vai ao título de Meu diário', async () => {
    const repositorio = {
      lerPreferencia: async () => undefined,
      gravarPreferencia: async () => {},
    };
    const desenhar = () =>
      react.render(
        <ProvedorDeTema>
          <PortaoDasBoasVindas repositorio={repositorio}>
            <h1>Meu diário</h1>
          </PortaoDasBoasVindas>
        </ProvedorDeTema>,
      );
    await act(async () => desenhar());
    const comecar = raiz.querySelector('button')!;
    expect(comecar.textContent).toBe(textos.botao);
    comecar.focus();
    await act(async () => comecar.click());
    expect(mockRoteador.replace).toHaveBeenCalledWith('/meu-diario');
    mockCaminho = '/meu-diario';
    await act(async () => desenhar());
    await act(() => new Promise(requestAnimationFrame));
    expect(document.activeElement).toBe(raiz.querySelector('h1'));
    expect(document.activeElement?.textContent).toBe('Meu diário');
  });

  describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
    it.each([false, true])(
      'sem violações (com aviso: %s)',
      async (comAviso) => {
        simularEsquema(esquema);
        if (comAviso) definirAvisoDeDiarioApagado();
        await montar();
        await esperarOAnuncio();
        const resultado = await axe.run(raiz, {
          rules: {
            'color-contrast': { enabled: false },
            region: { enabled: false },
          },
        });
        expect(
          resultado.violations.map(
            (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
          ),
        ).toEqual([]);
      },
    );
  });
});
