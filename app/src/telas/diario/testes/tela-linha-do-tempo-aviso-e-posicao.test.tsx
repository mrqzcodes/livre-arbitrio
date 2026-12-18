import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import {
  definirAvisoDeApagado,
  limparAvisoDeApagado,
} from '../aviso-de-apagado';
import { guardarPosicaoDaLista, posicaoDaLista } from '../posicao-da-lista';
import { TelaLinhaDoTempo } from '../tela-linha-do-tempo';
import { registroEm } from './fixtures';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {} }),
  usePathname: () => '/meu-diario/linha-do-tempo',
  Link: ({ children }: { children: unknown }) => children,
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

const ROTA = '/meu-diario/linha-do-tempo';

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

async function montar(fonte: FonteDeRegistros) {
  jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
  jest
    .spyOn(ReactNative, 'useWindowDimensions')
    .mockReturnValue({ width: 390, height: 800, scale: 1, fontScale: 1 });
  await render(
    <ProvedorDeTema>
      <TelaLinhaDoTempo fonte={fonte} />
    </ProvedorDeTema>,
  );
}

const registros = [registroEm(2026, 11, 20, 9, 20, { id: 'a' })];
const lista = () => screen.getByTestId('lista-do-diario');
const mudarTamanho = (altura: number) =>
  act(() => fireEvent(lista(), 'contentSizeChange', 390, altura));
const rolar = (deslocamento: number) =>
  act(() =>
    fireEvent.scroll(lista(), {
      nativeEvent: {
        contentOffset: { x: 0, y: deslocamento },
        contentSize: { width: 390, height: 5000 },
        layoutMeasurement: { width: 390, height: 800 },
      },
    }),
  );

let rolarPara: jest.SpyInstance;
beforeEach(() => {
  rolarPara = jest
    .spyOn(ReactNative.FlatList.prototype, 'scrollToOffset')
    .mockImplementation(() => {});
});
afterEach(() => {
  limparAvisoDeApagado();
  guardarPosicaoDaLista(ROTA, 0);
  jest.restoreAllMocks();
});

describe('posição da lista ao voltar', () => {
  it('lista que cresce: tenta a posição a cada tamanho até alcançá-la, e só então passa a guardar', async () => {
    guardarPosicaoDaLista(ROTA, 900);
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    // Ainda sem registros: o conteúdo é só o cabeçalho.
    await mudarTamanho(300);
    expect(rolarPara).toHaveBeenLastCalledWith({
      offset: 900,
      animated: false,
    });
    // O primeiro desenho, no topo, não apaga a posição guardada.
    await rolar(0);
    expect(posicaoDaLista(ROTA)).toBe(900);
    await emitir(registros);
    await mudarTamanho(3000);
    expect(rolarPara).toHaveBeenCalledTimes(2);
    await rolar(910);
    expect(posicaoDaLista(ROTA)).toBe(910);
    // Já restaurada: tamanhos seguintes não rolam de novo.
    await mudarTamanho(3200);
    expect(rolarPara).toHaveBeenCalledTimes(2);
  });

  it('lista que encolhe (apagou perto do fim): vai ao fim e volta a guardar a posição', async () => {
    guardarPosicaoDaLista(ROTA, 900);
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir(registros);
    await mudarTamanho(400);
    expect(rolarPara).toHaveBeenCalledWith({ offset: 900, animated: false });
    await rolar(350);
    expect(posicaoDaLista(ROTA)).toBe(350);
  });

  it('sem posição guardada, não rola e guarda o que a pessoa rolar', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir(registros);
    await mudarTamanho(2000);
    expect(rolarPara).not.toHaveBeenCalled();
    await rolar(120);
    expect(posicaoDaLista(ROTA)).toBe(120);
  });
});

describe('painel de apagado na linha do tempo', () => {
  it('aparece no topo da lista, como status, com o texto', async () => {
    definirAvisoDeApagado('Escolha e retorno apagados.');
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir(registros);
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByText('Escolha e retorno apagados.')).toBeTruthy();
  });

  it('sem aviso, não há status', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir(registros);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('some quando a pessoa sai da tela', async () => {
    definirAvisoDeApagado('Registro apagado.');
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir(registros);
    expect(screen.getByRole('status')).toBeTruthy();
    await screen.unmount();
    const outra = fonteFalsa();
    await montar(outra.fonte);
    await outra.emitir(registros);
    expect(screen.queryByRole('status')).toBeNull();
  });
});
