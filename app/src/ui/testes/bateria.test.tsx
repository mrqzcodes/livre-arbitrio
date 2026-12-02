import { Profiler } from 'react';
import { act, render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { Animated, processColor } from 'react-native';
import { amplitudeDaOnda, Bateria, type TamanhoDaBateria } from '../bateria';
import { ProvedorDeTema } from '../tema';
import {
  cores,
  movimentoDaBateria,
  tamanhoDaBateria,
  type NomeDoTema,
} from '../tokens';

const tamanhos: TamanhoDaBateria[] = ['grande', 'medio', 'compacto'];

function reduzirMovimento(ligado: boolean) {
  jest
    .spyOn(ReactNative.AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(ligado);
}

// Captura os ouvintes de "reduzir movimento" para mudá-lo em execução.
function assinar() {
  const remover = jest.fn();
  const ouvintes: ((valor: boolean) => void)[] = [];
  jest
    .spyOn(ReactNative.AccessibilityInfo, 'addEventListener')
    .mockImplementation((_nome, ouvinte) => {
      ouvintes.push(ouvinte as (valor: boolean) => void);
      return { remove: remover } as never;
    });
  return {
    remover,
    avisar: (valor: boolean) => ouvintes.forEach((o) => o(valor)),
  };
}

// A compacta tem uma segunda animação, a oscilação (Eli, 02/12).
const camadasDe = (tamanho: string) => (tamanho === 'compacto' ? 2 : 1);

// Troca o Animated.timing por um que guarda o fim de cada ciclo, para o teste
// decidir quando ele termina.
function espiar() {
  const fins: ((r: { finished: boolean }) => void)[] = [];
  const timing = jest.spyOn(Animated, 'timing').mockImplementation(
    () =>
      ({
        start: (fim: (r: { finished: boolean }) => void) => fins.push(fim),
      }) as never,
  );
  const parar = jest.spyOn(Animated.Value.prototype, 'stopAnimation');
  return { fins, timing, parar };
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

describe('animação da onda: contínua', () => {
  it.each(tamanhos)(
    '%s: move ao aparecer e segue por vários ciclos, sem parar',
    async (tamanho) => {
      const { fins, timing, parar } = espiar();
      await aparecer(
        'claro',
        <Bateria tipo="leve" percentual={62} tamanho={tamanho} />,
      );
      const camadas = camadasDe(tamanho);
      expect(timing).toHaveBeenCalledTimes(camadas);
      for (let ciclo = 1; ciclo <= 5; ciclo++) {
        await act(async () => {
          jest.advanceTimersByTime(movimentoDaBateria.cicloLeve);
        });
        // Acha o fim da última volta da frente (a única com 7000 ms).
        const frente = timing.mock.calls
          .map(([, c]) => c.duration)
          .lastIndexOf(movimentoDaBateria.cicloLeve);
        await act(async () => fins[frente]!({ finished: true }));
        expect(timing).toHaveBeenCalledTimes(camadas + ciclo);
      }
      // Dez minutos depois, nada para a onda.
      await act(async () => {
        jest.advanceTimersByTime(10 * 60 * 1000);
      });
      expect(parar).not.toHaveBeenCalled();
    },
  );

  it('Leve leva 7 s por ciclo e Pesado 9 s, em velocidade constante', async () => {
    const { timing } = espiar();
    await aparecer(
      'claro',
      <>
        <Bateria tipo="leve" percentual={62} tamanho="grande" />
        <Bateria tipo="pesado" percentual={38} tamanho="grande" />
      </>,
    );
    const duracoes = timing.mock.calls
      .map(([, c]) => c.duration ?? 0)
      .sort((a, b) => a - b);
    expect(duracoes).toEqual([7000, 9000]);
    expect(timing.mock.calls[0]![1].easing!(0.3)).toBeCloseTo(0.3);
  });

  it('trocar o valor não interrompe nem reinicia a onda', async () => {
    const { timing, parar } = espiar();
    const { rerender } = await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={62} tamanho="medio" />,
    );
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });
    await rerender(
      <ProvedorDeTema>
        <Bateria tipo="leve" percentual={70} tamanho="medio" />
      </ProvedorDeTema>,
    );
    expect(timing).toHaveBeenCalledTimes(1);
    expect(parar).not.toHaveBeenCalled();
  });

  it('o ciclo recomeça inteiro quando termina', async () => {
    const { fins, timing } = espiar();
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={62} tamanho="grande" />,
    );
    await act(async () => fins[0]!({ finished: true }));
    expect(timing.mock.calls[1]![1].duration).toBe(
      movimentoDaBateria.cicloLeve,
    );
  });

  it('ciclo interrompido não recomeça sozinho', async () => {
    const { fins, timing } = espiar();
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={62} tamanho="grande" />,
    );
    await act(async () => fins[0]!({ finished: false }));
    expect(timing).toHaveBeenCalledTimes(1);
  });

  it('o React não renderiza de novo a cada quadro', async () => {
    let renderizacoes = 0;
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
    await render(
      <ProvedorDeTema>
        <Profiler id="bateria" onRender={() => renderizacoes++}>
          <Bateria tipo="leve" percentual={62} tamanho="grande" />
        </Profiler>
      </ProvedorDeTema>,
    );
    await act(async () => {});
    const inicial = renderizacoes;
    // 10 s em quadros de 16 ms: dois ciclos e meio.
    for (let quadro = 0; quadro < 625; quadro++) {
      await act(async () => {
        jest.advanceTimersByTime(16);
      });
    }
    expect(renderizacoes).toBe(inicial);
  });
});

describe('reduzir movimento', () => {
  it.each(tamanhos)('ligado: %s não anima', async (tamanho) => {
    reduzirMovimento(true);
    const { timing } = espiar();
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={62} tamanho={tamanho} />,
    );
    await act(async () => {
      jest.advanceTimersByTime(60000);
    });
    expect(timing).not.toHaveBeenCalled();
  });

  it('não se move antes de saber a preferência do sistema', async () => {
    jest
      .spyOn(ReactNative.AccessibilityInfo, 'isReduceMotionEnabled')
      .mockReturnValue(new Promise(() => {}));
    const { timing } = espiar();
    await render(
      <ProvedorDeTema>
        <Bateria tipo="leve" percentual={62} tamanho="grande" />
      </ProvedorDeTema>,
    );
    await act(async () => {});
    expect(timing).not.toHaveBeenCalled();
  });

  it('ligar em execução para a onda e nenhum ciclo novo começa', async () => {
    const { avisar } = assinar();
    const { fins, parar, timing } = espiar();
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={62} tamanho="grande" />,
    );
    expect(timing).toHaveBeenCalledTimes(1);
    await act(async () => avisar(true));
    expect(parar).toHaveBeenCalledTimes(1);
    // O ciclo interrompido avisa o fim com finished: false.
    await act(async () => fins[0]!({ finished: false }));
    await act(async () => {
      jest.advanceTimersByTime(60000);
    });
    expect(timing).toHaveBeenCalledTimes(1);
  });

  it.each(tamanhos)(
    'ligando e desligando em execução, %s para e volta a mover',
    async (tamanho) => {
      const { avisar } = assinar();
      const { parar, timing } = espiar();
      await aparecer(
        'claro',
        <Bateria tipo="pesado" percentual={38} tamanho={tamanho} />,
      );
      const camadas = camadasDe(tamanho);
      expect(timing).toHaveBeenCalledTimes(camadas);
      await act(async () => avisar(true));
      expect(parar).toHaveBeenCalledTimes(camadas);
      await act(async () => avisar(false));
      expect(timing).toHaveBeenCalledTimes(camadas * 2);
      await act(async () => avisar(true));
      await act(async () => avisar(false));
      expect(timing).toHaveBeenCalledTimes(camadas * 3);
    },
  );

  it('começando reduzido e desligando em execução, passa a mover', async () => {
    const { avisar } = assinar();
    const { timing } = espiar();
    reduzirMovimento(true);
    await aparecer(
      'claro',
      <>
        <Bateria tipo="leve" percentual={62} tamanho="grande" />
        <Bateria tipo="pesado" percentual={38} tamanho="compacto" />
      </>,
    );
    expect(timing).not.toHaveBeenCalled();
    await act(async () => avisar(false));
    // Grande (1) e compacta (2, com a oscilação).
    expect(timing).toHaveBeenCalledTimes(3);
  });

  it('retoma só o que falta do ciclo depois de uma pausa', async () => {
    const { avisar } = assinar();
    const { timing } = espiar();
    jest
      .spyOn(Animated.Value.prototype, 'stopAnimation')
      .mockImplementation(function (this: Animated.Value, retorno) {
        retorno?.(0.25);
        return this as never;
      });
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={62} tamanho="grande" />,
    );
    await act(async () => avisar(true));
    await act(async () => avisar(false));
    expect(timing.mock.calls[1]![1].duration).toBeCloseTo(
      movimentoDaBateria.cicloLeve * 0.75,
    );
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

describe('oscilação da compacta', () => {
  const { trecho, escalaMinima, escalaMaxima } =
    movimentoDaBateria.oscilacaoDaCompacta;
  // A oscilação leva `trecho` ms por chamada; a frente leva ciclos de 7 s ou
  // 9 s (ou o que falta deles).
  type Chamada = [unknown, { duration?: number; toValue?: unknown }];
  const daOscilacao = (chamadas: Chamada[]) =>
    chamadas.filter(([, c]) => (c.duration ?? 0) <= trecho).map(([, c]) => c);
  const daFrente = (chamadas: Chamada[]) =>
    chamadas.filter(([, c]) => (c.duration ?? 0) > trecho).map(([, c]) => c);

  // Faz o stopAnimation devolver a fase escolhida, como se a pausa pegasse a
  // animação nesse ponto.
  function pausarEm(fase: number) {
    jest
      .spyOn(Animated.Value.prototype, 'stopAnimation')
      .mockImplementation(function (this: Animated.Value, cb) {
        cb?.(fase);
        return this as never;
      });
  }

  it('só a compacta oscila: a frente e a oscilação, um trecho por vez', async () => {
    const { timing } = espiar();
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={50} tamanho="compacto" />,
    );
    expect(timing.mock.calls.map(([, c]) => c.duration)).toEqual([
      movimentoDaBateria.cicloLeve,
      trecho,
    ]);
  });

  it('o Pesado mantém a frente em 9000 ms e a oscilação no mesmo trecho', async () => {
    const { timing } = espiar();
    await aparecer(
      'claro',
      <Bateria tipo="pesado" percentual={38} tamanho="compacto" />,
    );
    expect(timing.mock.calls.map(([, c]) => c.duration)).toEqual([
      9000,
      trecho,
    ]);
  });

  it.each(['grande', 'medio'] as const)(
    '%s: sem oscilação nem preenchimento, só a frente',
    async (tamanho) => {
      const { timing } = espiar();
      await aparecer(
        'claro',
        <>
          <Bateria tipo="leve" percentual={50} tamanho={tamanho} />
          <Bateria tipo="pesado" percentual={50} tamanho={tamanho} />
        </>,
      );
      expect(timing.mock.calls.map(([, c]) => c.duration)).toEqual([
        7000, 9000,
      ]);
      expect(screen.queryByTestId('oscilacao', { hidden: true })).toBeNull();
      expect(
        screen.queryByTestId('preenchimento', { hidden: true }),
      ).toBeNull();
    },
  );

  it('o período (dois trechos) não é múltiplo do deslize de 7 s nem de 9 s', () => {
    expect((trecho * 2) % movimentoDaBateria.cicloLeve).not.toBe(0);
    expect((trecho * 2) % movimentoDaBateria.cicloPesado).not.toBe(0);
  });

  it('a escala começa na mínima e a faixa vai de antes de 1 a depois de 1', async () => {
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={50} tamanho="compacto" />,
    );
    const estilo = ReactNative.StyleSheet.flatten(
      screen.getByTestId('oscilacao', { hidden: true }).props.style,
    );
    expect(estilo.transform![0]!.scaleY).toBeCloseTo(escalaMinima);
    expect(escalaMinima).toBeLessThan(1);
    expect(escalaMaxima).toBeGreaterThan(1);
  });

  it('o trecho de volta recomeça inteiro, em sentido contrário', async () => {
    const { fins, timing } = espiar();
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={50} tamanho="compacto" />,
    );
    await act(async () => fins[1]!({ finished: true }));
    const osc = daOscilacao(timing.mock.calls as Chamada[]);
    expect(osc).toHaveLength(2);
    expect(osc[1]!.toValue).toBe(0);
    expect(osc[1]!.duration).toBe(trecho);
  });

  it('o nível não muda: o preenchimento fica fixo abaixo da linha média', async () => {
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={50} tamanho="compacto" />,
    );
    const estilo = ReactNative.StyleSheet.flatten(
      screen.getByTestId('preenchimento', { hidden: true }).props.style,
    );
    const interior =
      tamanhoDaBateria.compacto.altura - tamanhoDaBateria.compacto.contorno * 2;
    const topo = interior * 0.5;
    const amplitude = amplitudeDaOnda(interior);
    expect(estilo.top).toBeCloseTo(topo + amplitude * escalaMaxima);
    expect(estilo.top! + (estilo.height as number)).toBeCloseTo(interior);
  });

  it('na ida, pausar em 0,25 e retomar completa só os 0,75 que faltam', async () => {
    const { avisar } = assinar();
    const { timing, parar } = espiar();
    parar.mockRestore();
    pausarEm(0.25);
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={50} tamanho="compacto" />,
    );
    await act(async () => avisar(true));
    await act(async () => avisar(false));
    const osc = daOscilacao(timing.mock.calls as Chamada[]);
    expect(osc).toHaveLength(2);
    expect(osc[1]!.toValue).toBe(1);
    expect(osc[1]!.duration).toBeCloseTo(trecho * 0.75);
    const frente = daFrente(timing.mock.calls as Chamada[]);
    expect(frente[1]!.duration).toBeCloseTo(
      movimentoDaBateria.cicloLeve * 0.75,
    );
  });

  it('na volta, pausar em 0,25 e retomar vai a 0 e completa só os 0,25', async () => {
    const { avisar } = assinar();
    const { fins, timing, parar } = espiar();
    parar.mockRestore();
    pausarEm(0.25);
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={50} tamanho="compacto" />,
    );
    // Termina a ida: começa o trecho de volta.
    await act(async () => fins[1]!({ finished: true }));
    await act(async () => avisar(true));
    await act(async () => avisar(false));
    const osc = daOscilacao(timing.mock.calls as Chamada[]);
    // ida, volta inteira (interrompida) e volta retomada.
    expect(osc).toHaveLength(3);
    expect(osc[1]!.toValue).toBe(0);
    expect(osc[2]!.toValue).toBe(0);
    expect(osc[2]!.duration).toBeCloseTo(trecho * 0.25);
  });

  it('reduzir movimento ligado na compacta: nenhum ciclo novo da oscilação nem da frente', async () => {
    const { avisar } = assinar();
    const { fins, timing } = espiar();
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={50} tamanho="compacto" />,
    );
    await act(async () => avisar(true));
    await act(async () => fins[0]!({ finished: false }));
    await act(async () => fins[1]!({ finished: false }));
    await act(async () => {
      jest.advanceTimersByTime(60000);
    });
    expect(timing).toHaveBeenCalledTimes(2);
  });
});

describe('desmontagem', () => {
  it.each(tamanhos)(
    '%s: para a animação e não deixa timer nem ciclo pendente',
    async (tamanho) => {
      // Base: timers que o próprio harness de teste deixa depois de montar e
      // desmontar uma bateria sem movimento.
      reduzirMovimento(true);
      const base = await aparecer(
        'claro',
        <Bateria tipo="leve" percentual={62} tamanho={tamanho} />,
      );
      await base.unmount();
      await act(async () => {
        jest.advanceTimersByTime(60000);
      });
      const timersDoHarness = jest.getTimerCount();

      reduzirMovimento(false);
      const { fins, parar, timing } = espiar();
      const { unmount } = await aparecer(
        'claro',
        <Bateria tipo="leve" percentual={62} tamanho={tamanho} />,
      );
      expect(timing).toHaveBeenCalledTimes(camadasDe(tamanho));
      await unmount();
      expect(parar).toHaveBeenCalledTimes(camadasDe(tamanho));
      // O fim do ciclo interrompido, mesmo "terminado", não recomeça nada.
      // Resolve todos os fins (a frente e, na compacta, a oscilação).
      for (const fim of fins) await act(async () => fim({ finished: true }));
      await act(async () => {
        jest.advanceTimersByTime(60000);
      });
      expect(timing).toHaveBeenCalledTimes(camadasDe(tamanho));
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

describe('amplitude da onda', () => {
  const interior = (t: TamanhoDaBateria) =>
    tamanhoDaBateria[t].altura - tamanhoDaBateria[t].contorno * 2;

  it('grande: 4% da altura do interior', () => {
    expect(amplitudeDaOnda(interior('grande'))).toBeCloseTo(
      interior('grande') * 0.04,
    );
  });

  it('compacto: nunca menos de 3 px', () => {
    expect(interior('compacto') * 0.04).toBeLessThan(3);
    expect(amplitudeDaOnda(interior('compacto'))).toBe(3);
  });

  it('médio: nunca menos de 3 px', () => {
    expect(amplitudeDaOnda(interior('medio'))).toBeGreaterThanOrEqual(3);
  });
});
