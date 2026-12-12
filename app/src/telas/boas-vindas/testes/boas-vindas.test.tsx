import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { Text } from 'react-native';
import * as ReactNative from 'react-native';
import { ProvedorDeTema } from '../../../ui/tema';
import type { NomeDoTema } from '../../../ui/tokens';
import {
  definirAvisoDeDiarioApagado,
  haAvisoDeApagado,
  lerFase,
  reiniciarBoasVindas,
} from '../estado';
import { PortaoDasBoasVindas } from '../portao';
import { textos } from '../textos';

const mockRoteador = { replace: jest.fn(), push: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRoteador }));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));

function repositorioFalso(vista: unknown = undefined) {
  return {
    lerPreferencia: jest.fn(async () => vista),
    gravarPreferencia: jest.fn(async () => {}),
  };
}

beforeEach(() => {
  reiniciarBoasVindas();
  mockRoteador.replace.mockClear();
});
afterEach(() => jest.restoreAllMocks());

async function abrir(
  repositorio: ReturnType<typeof repositorioFalso>,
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
      <PortaoDasBoasVindas repositorio={repositorio}>
        <Text>Área pedida</Text>
      </PortaoDasBoasVindas>
    </ProvedorDeTema>,
  );
}

describe('Portão no layout', () => {
  it('sem a marca, mostra as boas-vindas no lugar da área', async () => {
    await abrir(repositorioFalso(undefined));
    expect(await screen.findByText(textos.titulo)).toBeTruthy();
    expect(screen.queryByText('Área pedida')).toBeNull();
  });

  it('com a marca, deixa passar e não mostra as boas-vindas', async () => {
    await abrir(repositorioFalso(true));
    expect(await screen.findByText('Área pedida')).toBeTruthy();
    expect(screen.queryByText(textos.titulo)).toBeNull();
  });

  it('enquanto lê, não mostra nem a área nem as boas-vindas', async () => {
    let resolver: (v: unknown) => void = () => {};
    const repositorio = {
      lerPreferencia: jest.fn(() => new Promise((r) => (resolver = r))),
      gravarPreferencia: jest.fn(async () => {}),
    };
    await abrir(repositorio as never);
    expect(screen.queryByText('Área pedida')).toBeNull();
    expect(screen.queryByText(textos.titulo)).toBeNull();
    expect(lerFase()).toBe('lendo');
    await act(async () => resolver(true));
    expect(await screen.findByText('Área pedida')).toBeTruthy();
  });

  it('se a leitura falhar, segue para a área pedida', async () => {
    const repositorio = {
      lerPreferencia: jest.fn(async () => {
        throw new Error('falhou');
      }),
      gravarPreferencia: jest.fn(async () => {}),
    };
    await abrir(repositorio as never);
    expect(await screen.findByText('Área pedida')).toBeTruthy();
    expect(screen.queryByText(textos.titulo)).toBeNull();
  });

  it('valor que não é true conta como não vista', async () => {
    await abrir(repositorioFalso(false));
    expect(await screen.findByText(textos.titulo)).toBeTruthy();
  });
});

describe.each(['claro', 'escuro'] as const)('Boas-vindas, tema %s', (tema) => {
  it('mostra os textos aprovados na ordem do D-07, sem aviso de apagado', async () => {
    await abrir(repositorioFalso(), tema);
    await screen.findByText(textos.titulo);
    expect(screen.queryByRole('status')).toBeNull();
    const ordem = [
      textos.titulo,
      textos.abertura,
      ...textos.pontos.flatMap((p) => [p.titulo, p.frase]),
      textos.aviso,
      textos.botao,
    ];
    const todos = screen
      .getAllByText(/./)
      .map((n) => n.props.children as unknown);
    const posicoes = ordem.map((t) => todos.indexOf(t));
    expect(posicoes.every((p) => p >= 0)).toBe(true);
    expect([...posicoes].sort((a, b) => a - b)).toEqual(posicoes);
    expect(screen.getByRole('heading')).toBeTruthy();
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('a ilustração das baterias não tem nome nem percentual para o leitor de tela', async () => {
    await abrir(repositorioFalso(), tema);
    await screen.findByText(textos.titulo);
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.queryByText(/%/)).toBeNull();
  });
});

describe('Aviso depois de apagar', () => {
  it('aparece com role="status", sem foco, e é consumido ao mostrar', async () => {
    await abrir(repositorioFalso(true));
    await screen.findByText('Área pedida');
    await act(async () => definirAvisoDeDiarioApagado());
    expect(await screen.findByText(textos.apagado)).toBeTruthy();
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByText(textos.titulo)).toBeTruthy();
    await waitFor(() => expect(haAvisoDeApagado()).toBe(false));
  });

  it('não volta num recarregamento (memória zerada, sem a marca)', async () => {
    definirAvisoDeDiarioApagado();
    reiniciarBoasVindas();
    await abrir(repositorioFalso(undefined));
    await screen.findByText(textos.titulo);
    expect(screen.queryByText(textos.apagado)).toBeNull();
  });
});

describe('Começar', () => {
  it('grava a marca, segue para a área e leva a Meu diário', async () => {
    const repositorio = repositorioFalso();
    await abrir(repositorio);
    expect(repositorio.gravarPreferencia).not.toHaveBeenCalled();
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Começar' }),
    );
    expect(repositorio.gravarPreferencia).toHaveBeenCalledWith(
      'boas_vindas_vista',
      true,
    );
    expect(await screen.findByText('Área pedida')).toBeTruthy();
    await waitFor(() =>
      expect(mockRoteador.replace).toHaveBeenCalledWith('/meu-diario'),
    );
  });

  it('se a gravação falhar, a pessoa segue e o app não quebra', async () => {
    const repositorio = {
      lerPreferencia: jest.fn(async () => undefined),
      gravarPreferencia: jest.fn(async () => {
        throw new Error('falhou');
      }),
    };
    await abrir(repositorio as never);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Começar' }),
    );
    expect(await screen.findByText('Área pedida')).toBeTruthy();
    await waitFor(() =>
      expect(mockRoteador.replace).toHaveBeenCalledWith('/meu-diario'),
    );
  });

  it('toque duplo grava e navega uma vez só', async () => {
    const repositorio = {
      lerPreferencia: jest.fn(async () => undefined),
      gravarPreferencia: jest.fn(
        () => new Promise<void>((r) => setTimeout(r, 20)),
      ),
    };
    await abrir(repositorio as never);
    await screen.findByRole('button', { name: 'Começar' });
    // Os dois toques chegam antes de a gravação terminar.
    const botao = screen.getByRole('button', { name: 'Começar' });
    await Promise.all([fireEvent.press(botao), fireEvent.press(botao)]);
    await screen.findByText('Área pedida');
    expect(repositorio.gravarPreferencia).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(mockRoteador.replace).toHaveBeenCalledTimes(1));
  });
});
