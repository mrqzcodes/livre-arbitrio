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
import {
  avisarRegistroGuardado,
  esquecerAVolta,
  lerVolta,
  marcarComoVistas,
  semVolta,
} from '../../diario/volta-ao-diario';
import {
  apagarTodosOsRascunhos,
  guardarRascunho,
  lerRascunho,
} from '../../registro/rascunhos';
import { TelaApagarRegistro } from '../tela-apagar-registro';
import { registro, repositorioFalso } from './fixtures';

const mockRoteador = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({
  useRouter: () => mockRoteador,
  usePathname: () => '/registro/apagar',
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));
jest.mock('../../diario/aviso-de-apagado', () => {
  const real = jest.requireActual('../../diario/aviso-de-apagado');
  return {
    ...real,
    definirAvisoDeApagado: jest.fn(real.definirAvisoDeApagado),
  };
});

const comecarRascunho = (chave: string, continuacaoDe: string | null = null) =>
  guardarRascunho(chave, {
    rascunho: {
      texto: 'a',
      pilares: [],
      emocoes: [],
      escolha: false,
      prazo_retorno: '7_dias',
    },
    continuacaoDe,
    diarioEsperado: async () => null,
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
  esquecerAVolta();
});
afterEach(() => {
  limparAvisoDeApagado();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const ORIGEM = '/meu-diario/linha-do-tempo';

async function abrir(
  repositorio: ReturnType<typeof repositorioFalso>,
  id: string,
  tema: NomeDoTema = 'claro',
  via?: string,
) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(tema === 'escuro' ? 'dark' : 'light');
  jest
    .spyOn(ReactNative, 'useWindowDimensions')
    .mockReturnValue({ width: 390, height: 800, scale: 1, fontScale: 1 });
  await render(
    <ProvedorDeTema>
      <TelaApagarRegistro
        id={id}
        origem={ORIGEM}
        via={via}
        repositorio={repositorio}
      />
    </ProvedorDeTema>,
  );
  await screen.findAllByRole('heading');
}

const vivencia = registro({ id: 'v', texto: 'Pedi aumento hoje.' });
const escolhaEsperando = registro({
  id: 'e',
  tipo: 'escolha',
  texto: 'Decidi caminhar.',
  prazo_retorno: '30_dias',
  data_retorno: '2026-12-20',
});
const escolhaComRetorno = registro({
  id: 'e2',
  tipo: 'escolha',
  texto: 'Decidi estudar.',
  prazo_retorno: '7_dias',
  data_retorno: '2026-11-27',
});
const retorno = registro({
  id: 'r',
  tipo: 'retorno',
  escolha_id: 'e2',
  texto: 'Estudei.',
});

const frasesNaTela = () =>
  screen
    .getAllByText(/\.$/)
    .map((noDeTexto) => noDeTexto.props.children as string)
    .filter(
      (conteudo) =>
        typeof conteudo === 'string' &&
        !/^(Pedi|Decidi|Estudei)/.test(conteudo),
    );

describe.each(['claro', 'escuro'] as const)('Confirmação, tema %s', (tema) => {
  it('vivência: só "Não há como desfazer."', async () => {
    await abrir(repositorioFalso([vivencia]), 'v', tema);
    expect(screen.getAllByRole('heading')[0]!.props.children).toBe(
      'Apagar este registro?',
    );
    expect(screen.getByText('Vivência · 20 de novembro, 09h20')).toBeTruthy();
    expect(screen.getByText('Pedi aumento hoje.')).toBeTruthy();
    expect(frasesNaTela()).toEqual(['Não há como desfazer.']);
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Apagar registro' }),
    ).toBeTruthy();
  });

  it('escolha à espera: lembrete do retorno', async () => {
    await abrir(repositorioFalso([escolhaEsperando]), 'e', tema);
    expect(screen.getAllByRole('heading')[0]!.props.children).toBe(
      'Apagar esta escolha?',
    );
    expect(frasesNaTela()).toEqual([
      'O lembrete do retorno também será apagado.',
      'Não há como desfazer.',
    ]);
    expect(screen.getByRole('button', { name: 'Apagar escolha' })).toBeTruthy();
  });

  it('escolha com retorno: o retorno também será apagado', async () => {
    await abrir(repositorioFalso([escolhaComRetorno, retorno]), 'e2', tema);
    expect(frasesNaTela()).toEqual([
      'O retorno desta escolha também será apagado.',
      'Não há como desfazer.',
    ]);
  });

  it('retorno: a escolha continua e volta a pedir retorno', async () => {
    await abrir(repositorioFalso([escolhaComRetorno, retorno]), 'r', tema);
    expect(screen.getAllByRole('heading')[0]!.props.children).toBe(
      'Apagar este retorno?',
    );
    expect(frasesNaTela()).toEqual([
      'A escolha continua guardada e volta a pedir um retorno.',
      'Não há como desfazer.',
    ]);
    expect(screen.getByRole('button', { name: 'Apagar retorno' })).toBeTruthy();
  });

  it('com continuação: a frase da continuação vem antes de "Não há como desfazer."', async () => {
    const continuacao = registro({ id: 'c', continuacao_de: 'v' });
    await abrir(repositorioFalso([vivencia, continuacao]), 'v', tema);
    expect(frasesNaTela()).toEqual([
      'O registro de continuação fica guardado.',
      'Não há como desfazer.',
    ]);
  });

  it('sem anotação, o resumo mostra "Nenhuma anotação feita no registro"', async () => {
    await abrir(
      repositorioFalso([registro({ id: 's', texto: null })]),
      's',
      tema,
    );
    expect(screen.getByText('Nenhuma anotação feita no registro')).toBeTruthy();
  });
});

describe('Confirmação, ações', () => {
  it('"Cancelar" volta ao registro e não apaga nada', async () => {
    const repositorio = repositorioFalso([vivencia]);
    await abrir(repositorio, 'v');
    fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(mockRoteador.back).toHaveBeenCalledTimes(1);
    expect(repositorio.apagarRegistro).not.toHaveBeenCalled();
    expect(definirAvisoDeApagado).not.toHaveBeenCalled();
    expect(lerVolta([])).toBe(semVolta);
  });

  it('sem histórico, "Cancelar" leva ao registro', async () => {
    mockRoteador.canGoBack.mockReturnValue(false);
    await abrir(repositorioFalso([vivencia]), 'v');
    fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(mockRoteador.replace).toHaveBeenCalledWith({
      pathname: '/registro',
      params: { id: 'v', origem: ORIGEM },
    });
  });

  it('vivência: apaga, mostra "Registro apagado." e volta à lista de origem', async () => {
    const repositorio = repositorioFalso([vivencia]);
    await abrir(repositorio, 'v');
    fireEvent.press(screen.getByRole('button', { name: 'Apagar registro' }));
    await waitFor(() => expect(mockRoteador.replace).toHaveBeenCalled());
    expect(repositorio.apagarRegistro).toHaveBeenCalledWith('v');
    expect(definirAvisoDeApagado).toHaveBeenCalledWith('Registro apagado.');
    expect(mockRoteador.replace).toHaveBeenCalledWith(ORIGEM);
  });

  it('avisa o diário, que mostra as baterias assentando a partir do valor antigo', async () => {
    marcarComoVistas({ leve: 80, pesado: 20 });
    avisarRegistroGuardado('v');
    await abrir(repositorioFalso([vivencia]), 'v');
    fireEvent.press(screen.getByRole('button', { name: 'Apagar registro' }));
    await waitFor(() => expect(mockRoteador.replace).toHaveBeenCalled());
    expect(lerVolta([vivencia])).toEqual({
      partida: { leve: 80, pesado: 20 },
      novos: [],
      espera: 0,
    });
  });

  it('escolha com retorno: "Escolha e retorno apagados."', async () => {
    const repositorio = repositorioFalso(
      [escolhaComRetorno, retorno],
      [],
      (id) => [id, 'r'],
    );
    await abrir(repositorio, 'e2');
    fireEvent.press(screen.getByRole('button', { name: 'Apagar escolha' }));
    await waitFor(() => expect(mockRoteador.replace).toHaveBeenCalled());
    expect(definirAvisoDeApagado).toHaveBeenCalledWith(
      'Escolha e retorno apagados.',
    );
  });

  it('o retorno começado sai da memória com a escolha; os outros rascunhos ficam', async () => {
    apagarTodosOsRascunhos();
    ['e2', 'outra', 'novo'].forEach((chave) => comecarRascunho(chave));
    const repositorio = repositorioFalso([escolhaComRetorno, retorno]);
    repositorio.apagarRegistro.mockRejectedValueOnce(new Error('x'));
    await abrir(repositorio, 'e2');
    const apagar = () =>
      fireEvent.press(screen.getByRole('button', { name: 'Apagar escolha' }));
    apagar();
    await waitFor(() =>
      expect(screen.getByText(/^Não foi possível apagar/)).toBeTruthy(),
    );
    expect(lerRascunho('e2')).toBeDefined();
    apagar();
    await waitFor(() => expect(mockRoteador.replace).toHaveBeenCalled());
    expect(lerRascunho('e2')).toBeUndefined();
    expect(lerRascunho('outra')).toBeDefined();
    expect(lerRascunho('novo')).toBeDefined();
  });

  it.each([
    ['a escolha apagada', 'e2', null],
    ['o retorno apagado com ela', 'r', null],
    ['outro registro', 'v', 'v'],
  ])(
    'o rascunho que continua %s fica; a ligação só vale com o anterior guardado',
    async (_caso, anterior, ligacao) => {
      apagarTodosOsRascunhos();
      comecarRascunho('novo', anterior);
      const repositorio = repositorioFalso(
        [vivencia, escolhaComRetorno, retorno],
        [],
        (id) => [id, 'r'],
      );
      await abrir(repositorio, 'e2');
      fireEvent.press(screen.getByRole('button', { name: 'Apagar escolha' }));
      await waitFor(() => expect(mockRoteador.replace).toHaveBeenCalled());
      expect(lerRascunho('novo')?.rascunho.texto).toBe('a');
      expect(lerRascunho('novo')?.continuacaoDe).toBe(ligacao);
    },
  );

  it('escolha sem retorno: "Escolha apagada."', async () => {
    const repositorioComEscolhaEsperando = repositorioFalso([escolhaEsperando]);
    await abrir(repositorioComEscolhaEsperando, 'e');
    fireEvent.press(screen.getByRole('button', { name: 'Apagar escolha' }));
    await waitFor(() =>
      expect(definirAvisoDeApagado).toHaveBeenCalledWith('Escolha apagada.'),
    );
  });

  it('retorno: "Retorno apagado."', async () => {
    const repositorio = repositorioFalso([escolhaComRetorno, retorno]);
    await abrir(repositorio, 'r');
    fireEvent.press(screen.getByRole('button', { name: 'Apagar retorno' }));
    await waitFor(() =>
      expect(definirAvisoDeApagado).toHaveBeenCalledWith('Retorno apagado.'),
    );
    expect(mockRoteador.replace).toHaveBeenCalledWith(ORIGEM);
  });

  it('se o registro de onde veio também foi apagado, volta a Meu diário', async () => {
    const repositorio = repositorioFalso(
      [escolhaComRetorno, retorno],
      [],
      (id) => [id, 'r'],
    );
    // Aberto a partir do retorno ('r'), a escolha 'e2' é apagada junto com ele.
    await abrir(repositorio, 'e2', 'claro', 'r');
    fireEvent.press(screen.getByRole('button', { name: 'Apagar escolha' }));
    await waitFor(() => expect(mockRoteador.replace).toHaveBeenCalled());
    expect(mockRoteador.replace).toHaveBeenCalledWith('/meu-diario');
  });

  it('se o registro de onde veio continua guardado, volta à lista de origem', async () => {
    const repositorio = repositorioFalso([escolhaComRetorno, retorno]);
    await abrir(repositorio, 'r', 'claro', 'e2');
    fireEvent.press(screen.getByRole('button', { name: 'Apagar retorno' }));
    await waitFor(() => expect(mockRoteador.replace).toHaveBeenCalled());
    expect(mockRoteador.replace).toHaveBeenCalledWith(ORIGEM);
  });

  const ariaDesabilitado = () =>
    screen.getByRole('button', { name: 'Apagar registro' }).props
      .accessibilityState.disabled;

  it('dois toques seguidos apagam e navegam uma vez só', async () => {
    const repositorio = repositorioFalso([vivencia]);
    await abrir(repositorio, 'v');
    const botao = screen.getByRole('button', { name: 'Apagar registro' });
    // Os dois toques na mesma renderização: só um guarda de ref os distingue.
    await act(async () => {
      await Promise.all([fireEvent.press(botao), fireEvent.press(botao)]);
    });
    await waitFor(() => expect(mockRoteador.replace).toHaveBeenCalled());
    expect(repositorio.apagarRegistro).toHaveBeenCalledTimes(1);
    expect(mockRoteador.replace).toHaveBeenCalledTimes(1);
    expect(definirAvisoDeApagado).toHaveBeenCalledTimes(1);
  });

  it('se apagar falha: aria-disabled na espera, botão de volta depois, com a mensagem aprovada, sem aviso e sem navegar', async () => {
    const repositorio = repositorioFalso([vivencia]);
    let rejeitar: (erro: Error) => void = () => {};
    repositorio.apagarRegistro.mockReturnValueOnce(
      new Promise<string[]>((_resolver, rejeitarPromessa) => {
        rejeitar = rejeitarPromessa;
      }),
    );
    await abrir(repositorio, 'v');
    expect(ariaDesabilitado()).toBeFalsy();
    fireEvent.press(screen.getByRole('button', { name: 'Apagar registro' }));
    await waitFor(() => expect(ariaDesabilitado()).toBe(true));
    await act(async () => rejeitar(new Error('texto do registro')));
    await waitFor(() => expect(ariaDesabilitado()).toBeFalsy());
    expect(mockRoteador.replace).not.toHaveBeenCalled();
    expect(definirAvisoDeApagado).not.toHaveBeenCalled();
    expect(
      screen.getByText('Não foi possível apagar o registro. Tente novamente.'),
    ).toBeTruthy();
    // Um segundo toque tenta de novo.
    fireEvent.press(screen.getByRole('button', { name: 'Apagar registro' }));
    await waitFor(() => expect(mockRoteador.replace).toHaveBeenCalled());
    expect(repositorio.apagarRegistro).toHaveBeenCalledTimes(2);
    expect(
      screen.queryByText(
        'Não foi possível apagar o registro. Tente novamente.',
      ),
    ).toBeNull();
  });

  it('tentar de novo tira a mensagem e uma segunda falha volta a mostrá-la, sem log', async () => {
    const espioes = (['log', 'warn', 'error'] as const).map((metodo) =>
      jest.spyOn(console, metodo).mockImplementation(() => {}),
    );
    const repositorio = repositorioFalso([vivencia]);
    let rejeitar: (erro: Error) => void = () => {};
    repositorio.apagarRegistro
      .mockRejectedValueOnce(new Error('texto do registro'))
      .mockReturnValueOnce(
        new Promise<string[]>((_resolver, rejeitarPromessa) => {
          rejeitar = rejeitarPromessa;
        }),
      );
    await abrir(repositorio, 'v');
    const botao = () => screen.getByRole('button', { name: 'Apagar registro' });
    // O retorno do toque é a promessa de apagar: sem `await`, que não resolveria.
    await act(async () => {
      void fireEvent.press(botao());
    });
    await screen.findByText(
      'Não foi possível apagar o registro. Tente novamente.',
    );
    await act(async () => {
      void fireEvent.press(botao());
    });
    await waitFor(() =>
      expect(
        screen.queryByText(
          'Não foi possível apagar o registro. Tente novamente.',
        ),
      ).toBeNull(),
    );
    await act(async () => rejeitar(new Error('texto do registro')));
    expect(
      await screen.findByText(
        'Não foi possível apagar o registro. Tente novamente.',
      ),
    ).toBeTruthy();
    expect(mockRoteador.replace).not.toHaveBeenCalled();
    espioes.forEach((espiao) => {
      expect(espiao).not.toHaveBeenCalled();
    });
  });

  it('não leva texto de registro à rota', async () => {
    const repositorio = repositorioFalso([vivencia]);
    await abrir(repositorio, 'v');
    fireEvent.press(screen.getByRole('button', { name: 'Apagar registro' }));
    await waitFor(() => expect(mockRoteador.replace).toHaveBeenCalled());
    expect(JSON.stringify(mockRoteador.replace.mock.calls)).not.toContain(
      'Pedi aumento',
    );
  });
});
