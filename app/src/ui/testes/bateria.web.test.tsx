import { act, Profiler } from 'react';
import { createRoot } from 'react-dom/client';
import { AccessibilityInfo } from 'react-native';
import { Bateria } from '../bateria';
import { ProvedorDeTema } from '../tema';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// No web a onda anda por animação CSS: o JavaScript não roda a cada quadro e o
// React não renderiza de novo. Parar é pausar a animação.

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (consulta: string) => ({
      matches: false,
      media: consulta,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

function preferencia(reduzirInicial: boolean) {
  const ouvintes: ((valor: boolean) => void)[] = [];
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(reduzirInicial);
  jest
    .spyOn(AccessibilityInfo, 'addEventListener')
    .mockImplementation((_nome, ouvinte) => {
      ouvintes.push(ouvinte as (valor: boolean) => void);
      return { remove: () => {} } as never;
    });
  return (valor: boolean) => ouvintes.forEach((o) => o(valor));
}

async function montar(elemento: React.ReactElement) {
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const react = createRoot(raiz);
  await act(async () => {
    react.render(<ProvedorDeTema>{elemento}</ProvedorDeTema>);
  });
  return {
    raiz,
    desmontar: async () => {
      await act(async () => react.unmount());
      raiz.remove();
    },
  };
}

function ondas(raiz: Element) {
  return Array.from(raiz.querySelectorAll('[data-testid="onda"]'));
}

function estadoDaAnimacao(onda: Element) {
  const css = getComputedStyle(onda);
  return {
    nome: css.animationName,
    duracao: css.animationDuration,
    repeticoes: css.animationIterationCount,
    estado: css.animationPlayState,
  };
}

describe('onda no web', () => {
  it.each(['grande', 'medio', 'compacto'] as const)(
    '%s: animação CSS contínua, sem janela de 5 s',
    async (tamanho) => {
      preferencia(false);
      const { raiz, desmontar } = await montar(
        <>
          <Bateria tipo="leve" percentual={62} tamanho={tamanho} />
          <Bateria tipo="pesado" percentual={38} tamanho={tamanho} />
        </>,
      );
      const [leve, pesado] = ondas(raiz);
      expect(estadoDaAnimacao(leve!)).toMatchObject({
        duracao: '4400ms',
        repeticoes: 'infinite',
        estado: 'running',
      });
      expect(estadoDaAnimacao(pesado!)).toMatchObject({
        duracao: '5800ms',
        repeticoes: 'infinite',
        estado: 'running',
      });
      expect(estadoDaAnimacao(leve!).nome).toMatch(/^r-animation-/);
      await desmontar();
    },
  );

  it('reduzir movimento: pausada desde o início, sem pulo', async () => {
    preferencia(true);
    const { raiz, desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="grande" />,
    );
    expect(estadoDaAnimacao(ondas(raiz)[0]!).estado).toBe('paused');
    await desmontar();
  });

  it('ligar e desligar reduzir movimento em execução pausa e retoma', async () => {
    const mudar = preferencia(false);
    const { raiz, desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="medio" />,
    );
    const onda = () => ondas(raiz)[0]!;
    expect(estadoDaAnimacao(onda()).estado).toBe('running');
    await act(async () => mudar(true));
    expect(estadoDaAnimacao(onda()).estado).toBe('paused');
    await act(async () => mudar(false));
    expect(estadoDaAnimacao(onda()).estado).toBe('running');
    await desmontar();
  });

  it('o React não renderiza de novo enquanto a onda anda', async () => {
    jest.useFakeTimers();
    preferencia(false);
    let renderizacoes = 0;
    const { desmontar } = await montar(
      <Profiler id="bateria" onRender={() => renderizacoes++}>
        <Bateria tipo="leve" percentual={62} tamanho="grande" />
      </Profiler>,
    );
    const inicial = renderizacoes;
    await act(async () => {
      jest.advanceTimersByTime(30000);
    });
    expect(renderizacoes).toBe(inicial);
    await desmontar();
    jest.useRealTimers();
  });
});
