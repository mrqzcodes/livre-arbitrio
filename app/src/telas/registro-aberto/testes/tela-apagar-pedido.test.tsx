import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { ProvedorDeTema } from '../../../ui/tema';
import type { NomeDoTema } from '../../../ui/tokens';
import {
  definirAvisoDeApagado,
  limparAvisoDeApagado,
} from '../../diario/aviso-de-apagado';
import { guardarRascunho, lerRascunho } from '../../registro/rascunhos';
import { TelaApagarPedido } from '../tela-apagar-pedido';
import { registro, repositorioFalso } from './fixtures';

const mockRoteador = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({
  useRouter: () => mockRoteador,
  usePathname: () => '/registro/apagar-pedido',
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));
const comecarRascunho = (chave: string) =>
  guardarRascunho(chave, {
    rascunho: {
      texto: 'a',
      pilares: [],
      emocoes: [],
      escolha: false,
      prazo_retorno: '7_dias',
    },
    continuacaoDe: null,
    diarioEsperado: async () => null,
  });

jest.mock('../../diario/aviso-de-apagado', () => {
  const real = jest.requireActual('../../diario/aviso-de-apagado');
  return {
    ...real,
    definirAvisoDeApagado: jest.fn(real.definirAvisoDeApagado),
  };
});

const AGORA = new Date(2026, 10, 22, 12, 0);
beforeEach(() => {
  jest.useFakeTimers({
    now: AGORA,
    doNotFake: [
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'setImmediate',
      'clearImmediate',
      'nextTick',
      'queueMicrotask',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'performance',
    ],
  });
  Object.values(mockRoteador).forEach((funcaoFalsa) => funcaoFalsa.mockClear());
  mockRoteador.canGoBack.mockReturnValue(true);
  (definirAvisoDeApagado as jest.Mock).mockClear();
});
afterEach(() => {
  limparAvisoDeApagado();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const ORIGEM = '/escolhas-e-retornos';

async function abrir(
  repositorio: ReturnType<typeof repositorioFalso>,
  id: string,
  tema: NomeDoTema = 'claro',
  largura = 390,
) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(tema === 'escuro' ? 'dark' : 'light');
  jest
    .spyOn(ReactNative, 'useWindowDimensions')
    .mockReturnValue({ width: largura, height: 800, scale: 1, fontScale: 1 });
  await render(
    <ProvedorDeTema>
      <TelaApagarPedido id={id} origem={ORIGEM} repositorio={repositorio} />
    </ProvedorDeTema>,
  );
  await screen.findAllByRole('heading');
}

const aguardando = registro({
  id: 'a',
  tipo: 'escolha',
  texto: 'Decidi estudar.',
  prazo_retorno: '7_dias',
  data_retorno: '2026-11-17',
  quando: [2026, 11, 10, 9, 20],
});
const antes = registro({
  id: 'b',
  tipo: 'escolha',
  texto: 'Decidi caminhar.',
  prazo_retorno: '30_dias',
  data_retorno: '2026-12-20',
});

describe.each(['claro', 'escuro'] as const)(
  'Apagar o pedido de retorno, tema %s',
  (tema) => {
    it.each([390, 1024])(
      'título, escolha em resumo, os dois textos e os botões (largura %i)',
      async (largura) => {
        await abrir(repositorioFalso([aguardando]), 'a', tema, largura);
        expect(screen.getAllByRole('heading')[0]!.props.children).toBe(
          'Apagar o pedido de retorno?',
        );
        expect(
          screen.getByText('Escolha · 10 de novembro, 09h20'),
        ).toBeTruthy();
        expect(screen.getByText('Decidi estudar.')).toBeTruthy();
        expect(
          screen.getByText(
            'A escolha continua guardada, sem retorno, e o app não vai mais pedir o retorno dela.',
          ),
        ).toBeTruthy();
        expect(screen.getByText('Não há como desfazer.')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Cancelar' })).toBeTruthy();
        expect(
          screen.getByRole('button', { name: 'Apagar pedido' }),
        ).toBeTruthy();
      },
    );

    it('"Cancelar" volta e não apaga nada', async () => {
      const repositorio = repositorioFalso([aguardando]);
      await abrir(repositorio, 'a', tema);
      await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
      expect(mockRoteador.back).toHaveBeenCalledTimes(1);
      expect(repositorio.apagarPedidoDeRetorno).not.toHaveBeenCalled();
      expect(definirAvisoDeApagado).not.toHaveBeenCalled();
    });
  },
);

describe('Apagar o pedido, ações', () => {
  it('com histórico: apaga o pedido, guarda o aviso e volta (back) à escolha da pilha, sem empilhar outra', async () => {
    const repositorio = repositorioFalso([antes]);
    // Sem pedido não há retorno: o que foi começado sai da memória.
    comecarRascunho('b');
    await abrir(repositorio, 'b');
    await fireEvent.press(
      screen.getByRole('button', { name: 'Apagar pedido' }),
    );
    await waitFor(() => expect(mockRoteador.back).toHaveBeenCalled());
    expect(lerRascunho('b')).toBeUndefined();
    expect(repositorio.apagarPedidoDeRetorno).toHaveBeenCalledWith('b');
    expect(definirAvisoDeApagado).toHaveBeenCalledWith(
      'Pedido de retorno apagado.',
    );
    expect(mockRoteador.back).toHaveBeenCalledTimes(1);
    expect(mockRoteador.replace).not.toHaveBeenCalled();
    expect(mockRoteador.push).not.toHaveBeenCalled();
  });

  it('sem histórico: abre a escolha com replace e o aviso', async () => {
    mockRoteador.canGoBack.mockReturnValue(false);
    const repositorio = repositorioFalso([antes]);
    await abrir(repositorio, 'b');
    await fireEvent.press(
      screen.getByRole('button', { name: 'Apagar pedido' }),
    );
    await waitFor(() => expect(mockRoteador.replace).toHaveBeenCalled());
    expect(definirAvisoDeApagado).toHaveBeenCalledWith(
      'Pedido de retorno apagado.',
    );
    expect(mockRoteador.replace).toHaveBeenCalledWith({
      pathname: '/registro',
      params: { id: 'b', origem: ORIGEM },
    });
    expect(mockRoteador.back).not.toHaveBeenCalled();
  });

  it('só o pedido sai: o registro não é apagado', async () => {
    const repositorio = repositorioFalso([aguardando]);
    await abrir(repositorio, 'a');
    await fireEvent.press(
      screen.getByRole('button', { name: 'Apagar pedido' }),
    );
    await waitFor(() => expect(mockRoteador.back).toHaveBeenCalled());
    expect(repositorio.apagarRegistro).not.toHaveBeenCalled();
  });

  it('dois toques seguidos apagam e navegam uma vez só', async () => {
    const repositorio = repositorioFalso([aguardando]);
    await abrir(repositorio, 'a');
    const botao = screen.getByRole('button', { name: 'Apagar pedido' });
    await act(async () => {
      await Promise.all([fireEvent.press(botao), fireEvent.press(botao)]);
    });
    await waitFor(() => expect(mockRoteador.back).toHaveBeenCalled());
    expect(repositorio.apagarPedidoDeRetorno).toHaveBeenCalledTimes(1);
    expect(mockRoteador.back).toHaveBeenCalledTimes(1);
    expect(definirAvisoDeApagado).toHaveBeenCalledTimes(1);
  });

  const ariaDesabilitado = () =>
    screen.getByRole('button', { name: 'Apagar pedido' }).props
      .accessibilityState.disabled;

  it('se falha: botão ocupado na espera, liberado depois, com a mensagem aprovada, sem aviso, sem navegar e sem log', async () => {
    const espioes = (['log', 'warn', 'error'] as const).map((metodo) =>
      jest.spyOn(console, metodo).mockImplementation(() => {}),
    );
    const repositorio = repositorioFalso([aguardando]);
    let rejeitar: (erro: Error) => void = () => {};
    repositorio.apagarPedidoDeRetorno.mockReturnValueOnce(
      new Promise<void>((_resolver, rejeitarPromessa) => {
        rejeitar = rejeitarPromessa;
      }),
    );
    await abrir(repositorio, 'a');
    // Sem `await`: a gravação fica pendente até o teste rejeitá-la.
    void fireEvent.press(screen.getByRole('button', { name: 'Apagar pedido' }));
    await waitFor(() => expect(ariaDesabilitado()).toBe(true));
    await act(async () => rejeitar(new Error('Decidi estudar.')));
    await waitFor(() => expect(ariaDesabilitado()).toBeFalsy());
    expect(mockRoteador.replace).not.toHaveBeenCalled();
    expect(mockRoteador.back).not.toHaveBeenCalled();
    expect(definirAvisoDeApagado).not.toHaveBeenCalled();
    expect(
      screen.getByText(
        'Não foi possível apagar o pedido de retorno. Tente novamente.',
      ),
    ).toBeTruthy();
    espioes.forEach((espiao) => expect(espiao).not.toHaveBeenCalled());
    await fireEvent.press(
      screen.getByRole('button', { name: 'Apagar pedido' }),
    );
    await waitFor(() => expect(mockRoteador.back).toHaveBeenCalled());
    expect(repositorio.apagarPedidoDeRetorno).toHaveBeenCalledTimes(2);
    expect(
      screen.queryByText(
        'Não foi possível apagar o pedido de retorno. Tente novamente.',
      ),
    ).toBeNull();
  });

  it('tentar de novo tira a mensagem e uma segunda falha volta a mostrá-la', async () => {
    const repositorio = repositorioFalso([aguardando]);
    let rejeitar: (erro: Error) => void = () => {};
    repositorio.apagarPedidoDeRetorno
      .mockRejectedValueOnce(new Error('falha'))
      .mockReturnValueOnce(
        new Promise<void>((_resolver, rejeitarPromessa) => {
          rejeitar = rejeitarPromessa;
        }),
      );
    await abrir(repositorio, 'a');
    const botao = () => screen.getByRole('button', { name: 'Apagar pedido' });
    await fireEvent.press(botao());
    await screen.findByText(
      'Não foi possível apagar o pedido de retorno. Tente novamente.',
    );
    void fireEvent.press(botao());
    await waitFor(() =>
      expect(
        screen.queryByText(
          'Não foi possível apagar o pedido de retorno. Tente novamente.',
        ),
      ).toBeNull(),
    );
    await act(async () => rejeitar(new Error('falha')));
    expect(
      await screen.findByText(
        'Não foi possível apagar o pedido de retorno. Tente novamente.',
      ),
    ).toBeTruthy();
    expect(mockRoteador.back).not.toHaveBeenCalled();
  });

  it('escolha que já não pede retorno volta à escolha, sem mostrar a confirmação', async () => {
    const repositorio = repositorioFalso(
      [aguardando],
      [{ escolha_id: 'a', agora_nao: false, pedido_apagado: true }],
    );
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
    await render(
      <ProvedorDeTema>
        <TelaApagarPedido id="a" origem={ORIGEM} repositorio={repositorio} />
      </ProvedorDeTema>,
    );
    await waitFor(() =>
      expect(mockRoteador.replace).toHaveBeenCalledWith({
        pathname: '/registro',
        params: { id: 'a', origem: ORIGEM },
      }),
    );
    expect(screen.queryByText('Apagar o pedido de retorno?')).toBeNull();
  });

  it('não leva texto de registro à rota', async () => {
    const repositorio = repositorioFalso([aguardando]);
    await abrir(repositorio, 'a');
    await fireEvent.press(
      screen.getByRole('button', { name: 'Apagar pedido' }),
    );
    await waitFor(() => expect(mockRoteador.back).toHaveBeenCalled());
    expect(JSON.stringify(mockRoteador.replace.mock.calls)).not.toContain(
      'Decidi',
    );
  });
});
