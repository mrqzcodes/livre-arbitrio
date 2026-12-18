import { act, render } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { CartaoDoDiario, duracaoDoMovimento } from '../cartao-do-diario';
import { registroEm } from './fixtures';

// A onda nativa não anima; a prova do tempo é o `emMovimento` que o cartão
// passa à bateria. O desenho da bateria é testado em ui/testes/bateria*.
const chamadas: { tipo: string; tamanho: string; emMovimento?: boolean }[] = [];
jest.mock('../../../ui/bateria', () => ({
  Bateria: (props: {
    tipo: string;
    tamanho: string;
    emMovimento?: boolean;
  }) => {
    chamadas.push(props);
    return null;
  },
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

const ultimas = () => chamadas.slice(-2).map((chamada) => chamada.emMovimento);

function fonteFalsa() {
  const ouvintes = new Set<(r: RegistroCompleto[]) => void>();
  const fonte: FonteDeRegistros = {
    observarRegistros: (ouvinte) => {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },
  };
  return {
    fonte,
    emitir: (registros: RegistroCompleto[]) =>
      act(() => ouvintes.forEach((ouvinte) => ouvinte(registros))),
  };
}

const com = (peso: number) => {
  const hoje = new Date();
  return [
    registroEm(hoje.getFullYear(), hoje.getMonth() + 1, hoje.getDate(), 10, 0, {
      peso_final: peso,
    }),
  ];
};

describe('movimento da onda no cartão', () => {
  beforeEach(() => {
    chamadas.length = 0;
    jest.useFakeTimers();
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('usa o tamanho cartão nas duas baterias', async () => {
    const { fonte, emitir } = fonteFalsa();
    await render(
      <ProvedorDeTema>
        <CartaoDoDiario fonte={fonte} />
      </ProvedorDeTema>,
    );
    await emitir(com(100));
    expect(
      chamadas.slice(-2).map((chamada) => [chamada.tipo, chamada.tamanho]),
    ).toEqual([
      ['leve', 'cartao'],
      ['pesado', 'cartao'],
    ]);
  });

  it('a onda se move por 5 s ao aparecer e quando o valor muda, e então para', async () => {
    const { fonte, emitir } = fonteFalsa();
    await render(
      <ProvedorDeTema>
        <CartaoDoDiario fonte={fonte} />
      </ProvedorDeTema>,
    );
    await emitir(com(100));
    expect(ultimas()).toEqual([true, true]);
    await act(() => jest.advanceTimersByTime(duracaoDoMovimento - 1));
    expect(ultimas()).toEqual([true, true]);
    await act(() => jest.advanceTimersByTime(1));
    expect(ultimas()).toEqual([false, false]);
    // O mesmo valor de novo não põe a onda para mexer.
    await emitir(com(100));
    expect(ultimas()).toEqual([false, false]);
    // Valor novo: mexe outra vez por 5 s.
    await emitir([...com(100), ...com(0)]);
    expect(ultimas()).toEqual([true, true]);
    await act(() => jest.advanceTimersByTime(duracaoDoMovimento));
    expect(ultimas()).toEqual([false, false]);
  });
});

describe('leitura do cartão', () => {
  it('faz uma única assinatura em observarRegistros e a cancela ao sair', async () => {
    const cancelar = jest.fn();
    const observarRegistros = jest.fn(() => cancelar);
    const { unmount } = await render(
      <ProvedorDeTema>
        <CartaoDoDiario fonte={{ observarRegistros }} />
      </ProvedorDeTema>,
    );
    expect(observarRegistros).toHaveBeenCalledTimes(1);
    expect(cancelar).not.toHaveBeenCalled();
    await unmount();
    expect(cancelar).toHaveBeenCalledTimes(1);
  });
});
