import axe from 'axe-core';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { calcularBateriaPrincipal } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { diaLocalDe } from '../../../dados/dia-local';
import { ProvedorDeTema, TemaFixo } from '../../../ui/tema';
import { TelaDoModoVitrine } from '../tela-do-modo-vitrine';
import { desfazerTelaCheia, pedirTelaCheia } from '../../../ui/tela-cheia';
import { movimentoDaBateria } from '../../../ui/tokens';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const mockVoltar = jest.fn();
const mockSubstituir = jest.fn();
let mockPodeVoltar = true;
let mockCaminho = '/modo-vitrine';
jest.mock('expo-router', () => ({
  usePathname: () => mockCaminho,
  useRouter: () => ({
    canGoBack: () => mockPodeVoltar,
    back: mockVoltar,
    replace: mockSubstituir,
  }),
}));

type Ouvinte = (registros: unknown[]) => void;
let mockOuvinte: Ouvinte = () => {};
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {
    observarRegistros: (ouvinte: Ouvinte) => {
      mockOuvinte = ouvinte;
      return () => {};
    },
  },
}));

const registro = (pesoFinal: number) => ({
  registro: { dia_local: diaLocalDe(new Date()), peso_final: pesoFinal },
  pilares: [],
  emocoes: [],
});

let raiz: HTMLElement;
let react: Root;

async function montar(tema: 'claro' | 'escuro' = 'claro') {
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <TemaFixo nome={tema}>
          <TelaDoModoVitrine />
        </TemaFixo>
      </ProvedorDeTema>,
    );
  });
}

const emitir = (registros: unknown[]) =>
  act(async () => mockOuvinte(registros));
const teclar = (tecla: string) =>
  act(async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: tecla }));
  });
const botaoDeSair = () =>
  document.querySelector<HTMLElement>('[aria-label="Sair do modo vitrine"]');

function simularTelaCheia() {
  let elemento: Element | null = null;
  const pedir = jest.fn(async () => {
    elemento = document.documentElement;
  });
  const sair = jest.fn(async () => {
    elemento = null;
  });
  document.documentElement.requestFullscreen = pedir;
  document.exitFullscreen = sair;
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => elemento,
  });
  return { pedir, sair };
}

// Como no navegador: a tela cheia muda e o aviso sobe do documento para a janela.
const mudarATelaCheia = (mudar: () => void) =>
  act(async () => {
    mudar();
    document.dispatchEvent(new Event('fullscreenchange', { bubbles: true }));
  });

function limparTelaCheia() {
  delete (document as { exitFullscreen?: unknown }).exitFullscreen;
  delete (document.documentElement as { requestFullscreen?: unknown })
    .requestFullscreen;
  delete (document as { fullscreenElement?: unknown }).fullscreenElement;
}

beforeEach(() => {
  mockVoltar.mockClear();
  mockSubstituir.mockClear();
  mockPodeVoltar = true;
  mockCaminho = '/modo-vitrine';
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});

afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
  await mudarATelaCheia(limparTelaCheia);
});

describe('modo vitrine', () => {
  it('com registros mostra só Leve e Pesado, com nome e percentual', async () => {
    await montar();
    const registros = [registro(100), registro(40), registro(20)];
    const esperado = calcularBateriaPrincipal(
      registros as unknown as RegistroCompleto[],
      diaLocalDe(new Date()),
    );
    if (esperado === 'sem-valor') throw new Error('esperava valor');
    const nomes = () =>
      Array.from(document.querySelectorAll('[role="img"]')).map((no) =>
        no.getAttribute('aria-label'),
      );
    await emitir(registros);
    expect(nomes()).toEqual([
      `Leve ${esperado.leve}%`,
      `Pesado ${esperado.pesado}%`,
    ]);
    expect(document.body.textContent).toContain(`Leve ${esperado.leve}%`);
    // Muda em outra aba: os valores acompanham.
    const outros = [registro(100)];
    const depois = calcularBateriaPrincipal(
      outros as unknown as RegistroCompleto[],
      diaLocalDe(new Date()),
    );
    if (depois === 'sem-valor') throw new Error('esperava valor');
    await emitir(outros);
    expect(nomes()).toEqual([
      `Leve ${depois.leve}%`,
      `Pesado ${depois.pesado}%`,
    ]);
    expect(depois.leve).not.toBe(esperado.leve);
    expect(document.querySelector('h1, [role="heading"]')?.textContent).toBe(
      'Modo vitrine',
    );
    expect(document.querySelectorAll('a, nav')).toHaveLength(0);
  });

  // V5 no Modo vitrine (Eli, 18/12/2026).
  it('a onda anda por cerca de 5 s ao abrir e depois para, também se o valor muda', async () => {
    jest.useFakeTimers();
    const ondas = () =>
      Array.from(
        document.querySelectorAll<SVGSVGElement>('[data-testid="onda"]'),
      ).map((onda) => onda.style.animationPlayState);
    try {
      await montar();
      await emitir([registro(100), registro(20)]);
      expect(ondas()).toEqual(['running', 'running']);
      await act(async () => {
        jest.advanceTimersByTime(movimentoDaBateria.duracao - 1);
      });
      expect(ondas()).toEqual(['running', 'running']);
      await act(async () => {
        jest.advanceTimersByTime(1);
      });
      expect(ondas()).toEqual(['paused', 'paused']);
      await emitir([registro(100), registro(100), registro(20)]);
      expect(ondas()).toEqual(['paused', 'paused']);
    } finally {
      jest.useRealTimers();
    }
  });

  it('sem registros mostra o estado vazio das baterias', async () => {
    await montar();
    await emitir([]);
    const nomes = Array.from(document.querySelectorAll('[role="img"]')).map(
      (no) => no.getAttribute('aria-label'),
    );
    expect(nomes).toEqual(['Leve: sem registros', 'Pesado: sem registros']);
  });

  it('o X tem nome acessível e volta à tela anterior', async () => {
    await montar();
    await act(async () => botaoDeSair()?.click());
    expect(mockVoltar).toHaveBeenCalledTimes(1);
  });

  it('Esc sai; outra tecla não', async () => {
    await montar();
    await teclar('a');
    expect(mockVoltar).not.toHaveBeenCalled();
    await teclar('Escape');
    expect(mockVoltar).toHaveBeenCalledTimes(1);
  });

  it('Esc seguido de fullscreenchange, sem desmontar, sai uma vez só', async () => {
    simularTelaCheia();
    await montar();
    await teclar('Escape');
    await act(async () => {
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    await act(async () => botaoDeSair()?.click());
    expect(mockVoltar).toHaveBeenCalledTimes(1);
  });

  it('fullscreenchange de entrada (com elemento em tela cheia) não sai', async () => {
    simularTelaCheia();
    await act(async () => pedirTelaCheia());
    await montar();
    await act(async () => {
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    expect(mockVoltar).not.toHaveBeenCalled();
  });

  it('ao desmontar, o keydown é removido', async () => {
    await montar();
    await act(async () => react.unmount());
    await teclar('Escape');
    expect(mockVoltar).not.toHaveBeenCalled();
    react = createRoot(raiz);
  });

  // Durante o movimento de saída a tela continua montada (RD-08).
  it('saindo pelo voltar do navegador: tela cheia desfeita na hora, e nem Esc nem ela voltam mais uma tela', async () => {
    const tela = simularTelaCheia();
    await act(async () => pedirTelaCheia());
    await montar();
    mockCaminho = '/mais';
    await montar();
    expect(tela.sair).toHaveBeenCalledTimes(1);
    await teclar('Escape');
    await act(async () => {
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    expect(mockVoltar).not.toHaveBeenCalled();
  });

  it('voltando à tela no meio da saída, Esc sai de novo', async () => {
    await montar();
    await teclar('Escape');
    mockCaminho = '/mais';
    await montar();
    mockCaminho = '/modo-vitrine';
    await montar();
    await teclar('Escape');
    expect(mockVoltar).toHaveBeenCalledTimes(2);
  });

  // O navegador demora a sair da tela cheia: o aviso pode chegar depois da volta.
  it.each(['na mesma tela', 'numa tela nova'])(
    'o fim da tela cheia que a saída desfez, com a pessoa de volta %s, não sai',
    async (volta) => {
      simularTelaCheia();
      const sairNaHora = document.exitFullscreen;
      let terminarASaida = () => {};
      document.exitFullscreen = () =>
        new Promise((terminou) => {
          terminarASaida = () => terminou(sairNaHora());
        });
      await act(async () => pedirTelaCheia());
      await montar();
      mockCaminho = '/mais';
      await montar();
      if (volta === 'numa tela nova') {
        await act(async () => react.unmount());
        react = createRoot(raiz);
      }
      mockCaminho = '/modo-vitrine';
      await montar();
      await mudarATelaCheia(() => {
        terminarASaida();
        // Reaberta pelo menu: quando o aviso chega, já está em tela cheia de novo.
        if (volta === 'numa tela nova') pedirTelaCheia();
      });
      expect(mockVoltar).not.toHaveBeenCalled();
      // Só aquele aviso: o próximo fim da tela cheia é da pessoa, e sai.
      if (volta === 'na mesma tela') await mudarATelaCheia(pedirTelaCheia);
      await mudarATelaCheia(() => void sairNaHora());
      expect(mockVoltar).toHaveBeenCalledTimes(1);
    },
  );

  it('sem histórico, sair leva a /meu-diario', async () => {
    mockPodeVoltar = false;
    await montar();
    await act(async () => botaoDeSair()?.click());
    expect(mockVoltar).not.toHaveBeenCalled();
    expect(mockSubstituir).toHaveBeenCalledWith('/meu-diario');
  });

  it('o foco inicial vai ao título', async () => {
    await montar();
    expect(document.activeElement?.textContent).toBe('Modo vitrine');
  });

  it('sair da tela cheia também sai do modo vitrine', async () => {
    const tela = simularTelaCheia();
    await act(async () => pedirTelaCheia());
    expect(tela.pedir).toHaveBeenCalledTimes(1);
    await montar();
    await act(async () => {
      await document.exitFullscreen();
      document.dispatchEvent(new Event('fullscreenchange'));
    });
    expect(mockVoltar).toHaveBeenCalledTimes(1);
  });

  it('ao sair da tela, desfaz a tela cheia sem sair duas vezes', async () => {
    const tela = simularTelaCheia();
    await act(async () => pedirTelaCheia());
    await montar();
    await act(async () => botaoDeSair()?.click());
    await act(async () => react.unmount());
    expect(tela.sair).toHaveBeenCalledTimes(1);
    document.dispatchEvent(new Event('fullscreenchange'));
    expect(mockVoltar).toHaveBeenCalledTimes(1);
    react = createRoot(raiz);
  });

  it('tela cheia negada: a tela funciona igual, sem erro', async () => {
    document.documentElement.requestFullscreen = jest.fn(() =>
      Promise.reject(new Error('negada')),
    );
    await act(async () => pedirTelaCheia());
    await montar();
    await emitir([registro(1)]);
    expect(document.querySelectorAll('[role="img"]')).toHaveLength(2);
    await teclar('Escape');
    expect(mockVoltar).toHaveBeenCalledTimes(1);
  });

  it('tela cheia inexistente: nada quebra', async () => {
    expect(document.documentElement.requestFullscreen).toBeUndefined();
    expect(() => pedirTelaCheia()).not.toThrow();
    expect(() => desfazerTelaCheia()).not.toThrow();
    await montar();
    await teclar('Escape');
    expect(mockVoltar).toHaveBeenCalledTimes(1);
  });

  it.each(['claro', 'escuro'] as const)(
    'sem violação do axe no tema %s',
    async (tema) => {
      await montar(tema);
      await emitir([registro(100), registro(30)]);
      const resultado = await axe.run(document.body, {
        rules: { 'color-contrast': { enabled: false } },
      });
      expect(
        resultado.violations.map(
          (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
        ),
      ).toEqual([]);
    },
  );
});
