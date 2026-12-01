import { act, render, renderHook, screen } from '@testing-library/react-native';
import { Animated } from 'react-native';
import * as ReactNative from 'react-native';
import { processColor } from 'react-native';
import { Bateria } from '../bateria';
import {
  useOndaEmMovimento,
  type ModoDeMovimento,
} from '../movimento-da-bateria';
import { ProvedorDeTema } from '../tema';
import { cores, movimentoDaBateria, type NomeDoTema } from '../tokens';

function reduzirMovimento(ligado: boolean) {
  jest
    .spyOn(ReactNative.AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(ligado);
}

async function aparecer(tema: NomeDoTema, elemento: React.ReactElement) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(tema === 'escuro' ? 'dark' : 'light');
  const resultado = await render(<ProvedorDeTema>{elemento}</ProvedorDeTema>);
  // Deixa a leitura de "reduzir movimento" terminar.
  await act(async () => {});
  return resultado;
}

beforeEach(() => {
  jest.useFakeTimers();
  reduzirMovimento(false);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

function emMovimento(modo: ModoDeMovimento, percentual: number) {
  return renderHook<boolean, { p: number }>(
    ({ p }) => useOndaEmMovimento(modo, p),
    {
      initialProps: { p: percentual },
    },
  );
}

describe('regras de movimento', () => {
  it('diário: move ao aparecer e para depois de 5 s', async () => {
    const { result } = await emMovimento('diario', 62);
    await act(async () => {});
    expect(result.current).toBe(true);
    await act(async () => {
      jest.advanceTimersByTime(movimentoDaBateria.duracaoNoDiario - 1);
    });
    expect(result.current).toBe(true);
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe(false);
    await act(async () => {
      jest.advanceTimersByTime(60000);
    });
    expect(result.current).toBe(false);
  });

  it('diário: volta a mover quando o valor muda, por mais 5 s', async () => {
    const { result, rerender } = await emMovimento('diario', 62);
    await act(async () => {});
    await act(async () => {
      jest.advanceTimersByTime(6000);
    });
    expect(result.current).toBe(false);
    await act(async () => rerender({ p: 70 }));
    expect(result.current).toBe(true);
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(result.current).toBe(false);
  });

  it('vitrine: contínua', async () => {
    const { result } = await emMovimento('vitrine', 62);
    await act(async () => {});
    expect(result.current).toBe(true);
    await act(async () => {
      jest.advanceTimersByTime(10 * 60 * 1000);
    });
    expect(result.current).toBe(true);
  });

  it('parado (faixa compacta): nunca se move', async () => {
    const { result, rerender } = await emMovimento('parado', 62);
    await act(async () => {});
    expect(result.current).toBe(false);
    await act(async () => rerender({ p: 40 }));
    expect(result.current).toBe(false);
  });

  it.each(['diario', 'vitrine', 'parado'] as const)(
    'reduzir movimento ligado: %s fica parado',
    async (modo) => {
      reduzirMovimento(true);
      const { result } = await emMovimento(modo, 62);
      await act(async () => {});
      expect(result.current).toBe(false);
    },
  );

  it('não se move antes de saber a preferência do sistema', async () => {
    jest
      .spyOn(ReactNative.AccessibilityInfo, 'isReduceMotionEnabled')
      .mockReturnValue(new Promise(() => {}));
    const { result } = await emMovimento('vitrine', 62);
    expect(result.current).toBe(false);
  });
});

describe('animação da onda', () => {
  function espiar() {
    const parar = jest.spyOn(Animated.Value.prototype, 'stopAnimation');
    const timing = jest
      .spyOn(Animated, 'timing')
      .mockReturnValue({ start: jest.fn() } as never);
    return { parar, timing };
  }

  it('Leve leva 4,4 s por ciclo e Pesado 5,8 s, em velocidade constante', async () => {
    const { timing } = espiar();
    await aparecer(
      'claro',
      <>
        <Bateria
          tipo="leve"
          percentual={62}
          tamanho="grande"
          movimento="vitrine"
        />
        <Bateria
          tipo="pesado"
          percentual={38}
          tamanho="grande"
          movimento="vitrine"
        />
      </>,
    );
    const duracoes = timing.mock.calls.map(([, c]) => c.duration).sort();
    expect(duracoes).toEqual([4400, 5800]);
    expect(timing.mock.calls[0]![1].easing!(0.3)).toBeCloseTo(0.3);
  });

  it('diário: anima ao aparecer e para depois de 5 s', async () => {
    const { timing, parar } = espiar();
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={62} tamanho="medio" />,
    );
    expect(timing).toHaveBeenCalledTimes(1);
    expect(parar).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(parar).toHaveBeenCalled();
    expect(timing).toHaveBeenCalledTimes(1);
  });

  it('faixa compacta não anima', async () => {
    const { timing } = espiar();
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={62} tamanho="compacto" />,
    );
    expect(timing).not.toHaveBeenCalled();
  });

  it('reduzir movimento ligado: nada anima, nem na vitrine', async () => {
    reduzirMovimento(true);
    const { timing } = espiar();
    await aparecer(
      'claro',
      <Bateria
        tipo="leve"
        percentual={62}
        tamanho="grande"
        movimento="vitrine"
      />,
    );
    expect(timing).not.toHaveBeenCalled();
  });
});

// O Svg guarda a cor já processada pelo React Native.
function temCor(json: string, cor: string) {
  return (
    json.includes(cor) ||
    json.includes(`"payload":${String(processColor(cor))}`)
  );
}

describe.each(['claro', 'escuro'] as const)('bateria no tema %s', (tema) => {
  const c = cores[tema];

  it('leitor de tela lê "Leve 62%" e "Pesado 38%"', async () => {
    await aparecer(
      tema,
      <>
        <Bateria tipo="leve" percentual={62} tamanho="grande" />
        <Bateria tipo="pesado" percentual={38} tamanho="grande" />
      </>,
    );
    expect(screen.getByRole('img', { name: 'Leve 62%' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Pesado 38%' })).toBeTruthy();
  });

  it.each(['grande', 'medio', 'compacto'] as const)(
    'tamanho %s mostra nome e percentual',
    async (tamanho) => {
      await aparecer(
        tema,
        <Bateria tipo="pesado" percentual={38} tamanho={tamanho} />,
      );
      expect(
        screen.getByText('Pesado 38%', { includeHiddenElements: true }),
      ).toHaveStyle({ color: c.texto });
    },
  );

  it('Leve usa verde e a crista própria, com contorno e interior do tema', async () => {
    await aparecer(
      tema,
      <Bateria tipo="leve" percentual={62} tamanho="medio" />,
    );
    const json = JSON.stringify(screen.toJSON());
    expect(temCor(json, c.contornoDaBateria)).toBe(true);
    expect(temCor(json, c.interiorDaBateria)).toBe(true);
    expect(temCor(json, c.liquidoLeve)).toBe(true);
    expect(temCor(json, c.cristaLeve)).toBe(true);
  });

  it('Pesado usa terracota e a crista própria', async () => {
    await aparecer(
      tema,
      <Bateria tipo="pesado" percentual={38} tamanho="medio" />,
    );
    const json = JSON.stringify(screen.toJSON());
    expect(temCor(json, c.liquidoPesado)).toBe(true);
    expect(temCor(json, c.cristaPesado)).toBe(true);
  });

  it('0% não desenha líquido', async () => {
    await aparecer(
      tema,
      <Bateria tipo="leve" percentual={0} tamanho="medio" />,
    );
    expect(screen.queryByTestId('onda')).toBeNull();
  });
});
