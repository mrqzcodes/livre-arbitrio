import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import {
  AvisoDeApagado,
  definirAvisoDeApagado,
  limparAvisoDeApagado,
} from '../aviso-de-apagado';
import { guardarPosicaoDaLista, posicaoDaLista } from '../posicao-da-lista';
import { TelaDoDiario } from '../tela-do-diario';
import { muitosRegistros, registroEm } from './fixtures';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {}, navigate: () => {} }),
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

async function montar(
  fonte: FonteDeRegistros,
  vista: 'lista' | 'calendario' = 'lista',
) {
  jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
  jest
    .spyOn(ReactNative, 'useWindowDimensions')
    .mockReturnValue({ width: 390, height: 800, scale: 1, fontScale: 1 });
  await render(
    <ProvedorDeTema>
      <TelaDoDiario vista={vista} origem={ROTA} fonte={fonte} />
      <AvisoDeApagado />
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

// Altura em que a posição já cabe na lista.
const alturaQueAlcanca = (posicao: number) =>
  posicao + ReactNative.Dimensions.get('window').height;

describe('posição da lista ao voltar', () => {
  it('lista que cresce: tenta a posição a cada tamanho até alcançá-la, e só então passa a guardar', async () => {
    guardarPosicaoDaLista(ROTA, 900);
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    // Ainda sem registros: o conteúdo é só o topo, e não há aonde voltar.
    await mudarTamanho(300);
    expect(rolarPara).not.toHaveBeenCalled();
    await rolar(0);
    expect(posicaoDaLista(ROTA)).toBe(900);
    await emitir(muitosRegistros(200));
    // Logo no desenho, antes de medir: a pessoa não vê o alto da lista.
    expect(rolarPara).toHaveBeenCalledTimes(1);
    expect(rolarPara).toHaveBeenLastCalledWith({
      offset: 900,
      animated: false,
    });
    // Ainda não cabe: a rolagem parou no fim do que já existe, e esse valor não
    // apaga o guardado.
    await mudarTamanho(1000);
    expect(rolarPara).toHaveBeenCalledTimes(2);
    await rolar(200);
    expect(posicaoDaLista(ROTA)).toBe(900);
    await mudarTamanho(alturaQueAlcanca(900) - 1);
    expect(rolarPara).toHaveBeenCalledTimes(3);
    await rolar(850);
    expect(posicaoDaLista(ROTA)).toBe(900);
    await mudarTamanho(alturaQueAlcanca(900));
    expect(rolarPara).toHaveBeenCalledTimes(4);
    await rolar(910);
    expect(posicaoDaLista(ROTA)).toBe(910);
    // Já restaurada: tamanhos seguintes não rolam de novo.
    await mudarTamanho(alturaQueAlcanca(5000));
    expect(rolarPara).toHaveBeenCalledTimes(4);
  });

  it('se a pessoa rola para cima antes da hora, o app para de insistir e guarda a posição dela', async () => {
    guardarPosicaoDaLista(ROTA, 900);
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir(muitosRegistros(200));
    await mudarTamanho(1000);
    await rolar(200);
    await rolar(120);
    expect(posicaoDaLista(ROTA)).toBe(120);
    rolarPara.mockClear();
    await mudarTamanho(alturaQueAlcanca(900));
    expect(rolarPara).not.toHaveBeenCalled();
  });

  it('nasce com as linhas que levam à posição, e volta às poucas quando a pessoa rola', async () => {
    guardarPosicaoDaLista(ROTA, 6000);
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir(muitosRegistros(200));
    const deInicio = () => lista().props.initialNumToRender as number;
    // Cabe a posição mais uma tela, mesmo que todas tenham só uma linha de texto.
    expect(deInicio()).toBeGreaterThan(alturaQueAlcanca(6000) / 79);
    await mudarTamanho(alturaQueAlcanca(6000));
    await rolar(6000);
    await rolar(6200);
    expect(deInicio()).toBe(12);
  });

  it('a rolagem do Calendário não muda a posição guardada da Lista', async () => {
    guardarPosicaoDaLista(ROTA, 900);
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte, 'calendario');
    await emitir(registros);
    await mudarTamanho(3000);
    expect(rolarPara).not.toHaveBeenCalled();
    await rolar(50);
    expect(posicaoDaLista(ROTA)).toBe(900);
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
    // A lista acabou: não insiste mais.
    rolarPara.mockClear();
    await mudarTamanho(420);
    expect(rolarPara).not.toHaveBeenCalled();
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

describe('aviso de apagado no diário', () => {
  it('aparece uma vez só, fora da lista, como status', async () => {
    definirAvisoDeApagado('Escolha e retorno apagados.');
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir(registros);
    const texto = 'Escolha e retorno apagados.';
    expect(within(screen.getByRole('status')).getByText(texto)).toBeTruthy();
    expect(screen.getAllByText(texto)).toHaveLength(1);
    expect(within(lista()).queryByText(texto)).toBeNull();
  });

  it('some quando a pessoa troca de vista', async () => {
    definirAvisoDeApagado('Registro apagado.');
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir(registros);
    expect(screen.getByText('Registro apagado.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Calendário' }));
    await waitFor(() =>
      expect(screen.queryByText('Registro apagado.')).toBeNull(),
    );
  });

  it('some quando a pessoa sai da tela', async () => {
    definirAvisoDeApagado('Registro apagado.');
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir(registros);
    expect(screen.getByText('Registro apagado.')).toBeTruthy();
    await screen.unmount();
    const outra = fonteFalsa();
    await montar(outra.fonte);
    await outra.emitir(registros);
    expect(screen.queryByText('Registro apagado.')).toBeNull();
  });
});
