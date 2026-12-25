import { act, render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { movimentoDaBateria } from '../../../ui/tokens';
import {
  definirAvisoDeApagado,
  limparAvisoDeApagado,
} from '../aviso-de-apagado';
import { TelaDoDiario } from '../tela-do-diario';
import { registroEm } from './fixtures';

// A onda nativa não anima; a prova do tempo é o `emMovimento` que o diário passa
// à bateria. O desenho da bateria é testado em ui/testes/bateria*.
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
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {}, navigate: () => {} }),
  Link: ({ children }: { children: unknown }) => children,
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

const doTopo = () => chamadas.filter((chamada) => chamada.tamanho === 'topo');
// Cada bateria é desenhada de novo a cada número que conta: vale a última de cada.
const ultimas = () =>
  ['leve', 'pesado'].map((tipo) => [
    tipo,
    doTopo()
      .filter((chamada) => chamada.tipo === tipo)
      .at(-1)?.emMovimento,
  ]);
const movendo = [
  ['leve', true],
  ['pesado', true],
];
const paradas = [
  ['leve', false],
  ['pesado', false],
];

function fonteFalsa() {
  const ouvintes = new Set<(registros: RegistroCompleto[]) => void>();
  const cancelar = jest.fn();
  const observarRegistros = jest.fn(
    (ouvinte: (registros: RegistroCompleto[]) => void) => {
      ouvintes.add(ouvinte);
      return cancelar;
    },
  );
  const fonte: FonteDeRegistros = { observarRegistros };
  return {
    fonte,
    cancelar,
    observarRegistros,
    emitir: (registros: RegistroCompleto[]) =>
      act(async () => ouvintes.forEach((ouvinte) => ouvinte(registros))),
  };
}

const tela = (
  fonte: FonteDeRegistros,
  {
    coberto = false,
    vista = 'lista',
  }: { coberto?: boolean; vista?: 'lista' | 'calendario' } = {},
) => (
  <ProvedorDeTema>
    <TelaDoDiario
      vista={vista}
      origem="/meu-diario"
      fonte={fonte}
      coberto={coberto}
    />
  </ProvedorDeTema>
);

const registroComPeso = (peso: number, id = 'a') =>
  registroEm(2026, 11, 20, 10, 0, { id, peso_final: peso });
const esperar = (tempo: number) =>
  act(async () => jest.advanceTimersByTime(tempo));

beforeEach(() => {
  chamadas.length = 0;
  jest.useFakeTimers({ now: new Date(2026, 10, 20, 12, 0) });
  jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
});
afterEach(() => {
  limparAvisoDeApagado();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('onda das baterias do diário (V5)', () => {
  it('move por 5 s ao abrir e ao guardar, e então para', async () => {
    const { fonte, emitir } = fonteFalsa();
    await render(tela(fonte));
    await emitir([registroComPeso(100)]);
    expect(ultimas()).toEqual(movendo);
    await esperar(movimentoDaBateria.duracao - 1);
    expect(ultimas()).toEqual(movendo);
    await esperar(1);
    expect(ultimas()).toEqual(paradas);
    // O mesmo diário de novo não põe a onda para mexer.
    await emitir([registroComPeso(100)]);
    expect(ultimas()).toEqual(paradas);
    // Registro guardado: mexe outra vez por 5 s.
    await emitir([registroComPeso(100), registroComPeso(0, 'b')]);
    expect(ultimas()).toEqual(movendo);
    await esperar(movimentoDaBateria.duracao);
    expect(ultimas()).toEqual(paradas);
  });

  it('move ao guardar, mesmo quando o percentual não muda', async () => {
    const { fonte, emitir } = fonteFalsa();
    await render(tela(fonte));
    await emitir([registroComPeso(100)]);
    await esperar(movimentoDaBateria.duracao);
    await emitir([registroComPeso(100), registroComPeso(100, 'b')]);
    expect(ultimas()).toEqual(movendo);
  });

  // Decisão da revisão do #300: a V5 só fala em abrir o diário e guardar.
  it('não move ao apagar um registro, e volta a mover ao guardar outro', async () => {
    const { fonte, emitir } = fonteFalsa();
    await render(tela(fonte));
    await emitir([registroComPeso(100), registroComPeso(0, 'b')]);
    await esperar(movimentoDaBateria.duracao);
    await emitir([registroComPeso(100)]);
    expect(ultimas()).toEqual(paradas);
    await emitir([registroComPeso(100), registroComPeso(0, 'c')]);
    expect(ultimas()).toEqual(movendo);
  });

  it('não move na volta à lista depois de apagar', async () => {
    definirAvisoDeApagado('Registro apagado.');
    const { fonte, emitir } = fonteFalsa();
    await render(tela(fonte));
    await emitir([registroComPeso(100)]);
    expect(ultimas()).toEqual(paradas);
    await emitir([registroComPeso(100), registroComPeso(0, 'b')]);
    expect(ultimas()).toEqual(movendo);
  });

  it('com a folha do registro na frente, espera a pessoa voltar ao diário', async () => {
    const { fonte, emitir } = fonteFalsa();
    await render(tela(fonte));
    await emitir([registroComPeso(100)]);
    await esperar(movimentoDaBateria.duracao);
    await screen.rerender(tela(fonte, { coberto: true }));
    await emitir([registroComPeso(100), registroComPeso(0, 'b')]);
    expect(ultimas()).toEqual(paradas);
    await screen.rerender(tela(fonte));
    expect(ultimas()).toEqual(movendo);
    await esperar(movimentoDaBateria.duracao);
    expect(ultimas()).toEqual(paradas);
  });

  it('as baterias do dia escolhido no Calendário ficam paradas', async () => {
    const { fonte, emitir } = fonteFalsa();
    await render(tela(fonte, { vista: 'calendario' }));
    await emitir([registroComPeso(60)]);
    const doDia = chamadas.filter((chamada) => chamada.tamanho === 'medio');
    expect(doDia.length).toBeGreaterThanOrEqual(2);
    for (const { emMovimento } of doDia) expect(emMovimento).toBe(false);
    expect(ultimas()).toEqual(movendo);
  });
});

it('lê o diário uma vez só, e para de ler ao sair', async () => {
  const { fonte, observarRegistros, cancelar } = fonteFalsa();
  await render(tela(fonte));
  expect(observarRegistros).toHaveBeenCalledTimes(1);
  expect(cancelar).not.toHaveBeenCalled();
  await screen.unmount();
  expect(cancelar).toHaveBeenCalledTimes(1);
});
