import { act, render, renderHook, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { Animated, processColor } from 'react-native';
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
    const duracoes = timing.mock.calls
      .map(([, c]) => c.duration ?? 0)
      .sort((a, b) => a - b);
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

describe('reduzir movimento em tempo de execução', () => {
  function assinar() {
    const remover = jest.fn();
    const ouvintes: ((valor: boolean) => void)[] = [];
    jest
      .spyOn(ReactNative.AccessibilityInfo, 'addEventListener')
      .mockImplementation((_nome, ouvinte) => {
        ouvintes.push(ouvinte as (valor: boolean) => void);
        return { remove: remover } as never;
      });
    return { remover, avisar: (v: boolean) => ouvintes.forEach((o) => o(v)) };
  }
  function espiar() {
    const parar = jest.spyOn(Animated.Value.prototype, 'stopAnimation');
    const timing = jest
      .spyOn(Animated, 'timing')
      .mockReturnValue({ start: jest.fn() } as never);
    return { parar, timing };
  }

  it('vitrine em movimento para ao ligar reduzir movimento', async () => {
    const { avisar } = assinar();
    const { parar, timing } = espiar();
    await aparecer(
      'claro',
      <Bateria
        tipo="leve"
        percentual={62}
        tamanho="grande"
        movimento="vitrine"
      />,
    );
    expect(timing).toHaveBeenCalledTimes(1);
    expect(parar).not.toHaveBeenCalled();
    await act(async () => avisar(true));
    expect(parar).toHaveBeenCalledTimes(1);
    await act(async () => {
      jest.advanceTimersByTime(60000);
    });
    expect(timing).toHaveBeenCalledTimes(1);
  });

  it('desligar reduzir movimento volta a mover vitrine e diário', async () => {
    const { avisar } = assinar();
    const { parar, timing } = espiar();
    reduzirMovimento(true);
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
          tamanho="medio"
          movimento="diario"
        />
      </>,
    );
    expect(timing).not.toHaveBeenCalled();
    await act(async () => avisar(false));
    expect(timing).toHaveBeenCalledTimes(2);
    expect(parar).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(movimentoDaBateria.duracaoNoDiario - 1);
    });
    expect(parar).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    // Só o diário para; a vitrine segue.
    expect(parar).toHaveBeenCalledTimes(1);
    expect(timing).toHaveBeenCalledTimes(2);
  });

  it('remove a assinatura ao desmontar', async () => {
    const { remover } = assinar();
    const { unmount } = await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={62} tamanho="medio" />,
    );
    expect(remover).not.toHaveBeenCalled();
    await unmount();
    expect(remover).toHaveBeenCalledTimes(1);
  });
});

describe('troca de valor durante o movimento', () => {
  it('reinicia os 5 s e para só no fim da nova janela', async () => {
    const { result, rerender } = await emMovimento('diario', 62);
    await act(async () => {});
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    expect(result.current).toBe(true);
    await act(async () => rerender({ p: 70 }));
    await act(async () => {
      jest.advanceTimersByTime(movimentoDaBateria.duracaoNoDiario - 1);
    });
    expect(result.current).toBe(true);
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe(false);
  });
});

describe('ciclo da onda', () => {
  function capturar() {
    const fins: ((r: { finished: boolean }) => void)[] = [];
    const timing = jest.spyOn(Animated, 'timing').mockImplementation(
      () =>
        ({
          start: (fim: (r: { finished: boolean }) => void) => fins.push(fim),
        }) as never,
    );
    return { fins, timing };
  }

  it('reinicia o ciclo inteiro quando termina', async () => {
    const { fins, timing } = capturar();
    await aparecer(
      'claro',
      <Bateria
        tipo="leve"
        percentual={62}
        tamanho="grande"
        movimento="vitrine"
      />,
    );
    await act(async () => fins[0]!({ finished: true }));
    expect(timing).toHaveBeenCalledTimes(2);
    expect(timing.mock.calls[1]![1].duration).toBe(
      movimentoDaBateria.cicloLeve,
    );
  });

  it('ciclo interrompido não recomeça sozinho', async () => {
    const { fins, timing } = capturar();
    await aparecer(
      'claro',
      <Bateria
        tipo="leve"
        percentual={62}
        tamanho="grande"
        movimento="vitrine"
      />,
    );
    await act(async () => fins[0]!({ finished: false }));
    expect(timing).toHaveBeenCalledTimes(1);
  });

  it('retoma só o que falta do ciclo depois de uma pausa', async () => {
    const { avisar } = (() => {
      let aviso: (v: boolean) => void = () => {};
      jest
        .spyOn(ReactNative.AccessibilityInfo, 'addEventListener')
        .mockImplementation((_n, o) => {
          aviso = o as (v: boolean) => void;
          return { remove: jest.fn() } as never;
        });
      return { avisar: (v: boolean) => aviso(v) };
    })();
    jest
      .spyOn(Animated.Value.prototype, 'stopAnimation')
      .mockImplementation(function (this: Animated.Value, cb) {
        cb?.(0.25);
        return this as never;
      });
    const { timing } = capturar();
    await aparecer(
      'claro',
      <Bateria
        tipo="leve"
        percentual={62}
        tamanho="grande"
        movimento="vitrine"
      />,
    );
    await act(async () => avisar(true));
    await act(async () => avisar(false));
    expect(timing).toHaveBeenCalledTimes(2);
    expect(timing.mock.calls[1]![1].duration).toBeCloseTo(
      movimentoDaBateria.cicloLeve * 0.75,
    );
  });
});

describe('desmontagem', () => {
  it.each(['vitrine', 'diario'] as const)(
    '%s: para a animação e não deixa timer nem timing novo',
    async (modo) => {
      const parar = jest.spyOn(Animated.Value.prototype, 'stopAnimation');
      const timing = jest
        .spyOn(Animated, 'timing')
        .mockReturnValue({ start: jest.fn() } as never);
      // Base: timers que o próprio harness de teste deixa depois de montar e
      // desmontar uma bateria parada.
      const base = await aparecer(
        'claro',
        <Bateria
          tipo="leve"
          percentual={62}
          tamanho="grande"
          movimento="parado"
        />,
      );
      await base.unmount();
      await act(async () => {
        jest.advanceTimersByTime(60000);
      });
      const timersDoHarness = jest.getTimerCount();
      const { unmount } = await aparecer(
        'claro',
        <Bateria
          tipo="leve"
          percentual={62}
          tamanho="grande"
          movimento={modo}
        />,
      );
      const chamadas = timing.mock.calls.length;
      expect(chamadas).toBe(1);
      await unmount();
      expect(parar).toHaveBeenCalled();
      await act(async () => {
        jest.advanceTimersByTime(60000);
      });
      expect(timing).toHaveBeenCalledTimes(chamadas);
      expect(jest.getTimerCount()).toBe(timersDoHarness);
    },
  );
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

  it('arredonda e limita o rótulo ao desenho', async () => {
    await aparecer(
      tema,
      <>
        <Bateria tipo="leve" percentual={61.6} tamanho="medio" />
        <Bateria tipo="pesado" percentual={140} tamanho="medio" />
      </>,
    );
    expect(screen.getByRole('img', { name: 'Leve 62%' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Pesado 100%' })).toBeTruthy();
  });

  it('0% não desenha líquido', async () => {
    await aparecer(
      tema,
      <Bateria tipo="leve" percentual={0} tamanho="medio" />,
    );
    expect(screen.queryByTestId('onda')).toBeNull();
  });
});
