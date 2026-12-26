import { act, fireEvent, render, screen } from '@testing-library/react-native';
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
import { PortaoDasBoasVindas, type RepositorioDasBoasVindas } from '../portao';
import { textos } from '../textos';

// Aqui o caminho já é o de Meu diário: a navegação real é testada em
// portao-rotas.test.tsx, com o roteador de verdade.
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn() }),
  usePathname: () => '/meu-diario',
  useRootNavigationState: () => ({ key: 'raiz' }),
  useSegments: () => [],
}));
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
});
afterEach(() => jest.restoreAllMocks());

async function abrir(
  repositorio: RepositorioDasBoasVindas,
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
      lerPreferencia: jest.fn(
        () => new Promise((resolverPromessa) => (resolver = resolverPromessa)),
      ),
      gravarPreferencia: jest.fn(async () => {}),
    };
    await abrir(repositorio);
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
    await abrir(repositorio);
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
      ...textos.pontos.flatMap((ponto) => [ponto.titulo, ponto.frase]),
      textos.aviso,
      textos.botao,
    ];
    const todos = screen
      .getAllByText(/./)
      .map((noDeTexto) => noDeTexto.props.children as unknown);
    const posicoes = ordem.map((trecho) => todos.indexOf(trecho));
    expect(posicoes.every((posicao) => posicao >= 0)).toBe(true);
    expect(
      [...posicoes].sort((primeiro, segundo) => primeiro - segundo),
    ).toEqual(posicoes);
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
  it('a região de status nasce vazia e recebe o texto depois do foco', async () => {
    await abrir(repositorioFalso(true));
    await screen.findByText('Área pedida');
    await act(async () => definirAvisoDeDiarioApagado());
    const regiao = await screen.findByRole('status');
    expect(screen.queryByText(textos.apagado)).toBeNull();
    expect(await screen.findByText(textos.apagado)).toBeTruthy();
    expect(screen.getByRole('status')).toBe(regiao);
    expect(screen.getByText(textos.titulo)).toBeTruthy();
    expect(haAvisoDeApagado()).toBe(false);
  });

  // Senão "Começar" desce quando o texto chega à região (VF-24).
  it('o aviso já ocupa o lugar no primeiro desenho, fora do leitor de tela, e não se repete', async () => {
    await abrir(repositorioFalso(true));
    await screen.findByText('Área pedida');
    await act(async () => definirAvisoDeDiarioApagado());
    const avisosNaTela = () =>
      screen.queryAllByText(textos.apagado, { includeHiddenElements: true });
    expect(avisosNaTela()).toHaveLength(1);
    expect(screen.queryByText(textos.apagado)).toBeNull();
    await screen.findByText(textos.apagado);
    expect(avisosNaTela()).toHaveLength(1);
  });

  it('sem o aviso, não existe região de status', async () => {
    await abrir(repositorioFalso(undefined));
    await screen.findByText(textos.titulo);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('remontar sem nova chamada não traz o aviso de volta', async () => {
    definirAvisoDeDiarioApagado();
    const primeira = await render(
      <ProvedorDeTema>
        <PortaoDasBoasVindas repositorio={repositorioFalso(undefined)}>
          <Text>Área pedida</Text>
        </PortaoDasBoasVindas>
      </ProvedorDeTema>,
    );
    await screen.findByText(textos.apagado);
    await primeira.unmount();
    await abrir(repositorioFalso(undefined));
    await screen.findByText(textos.titulo);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByText(textos.apagado)).toBeNull();
  });

  it('corrida: leitura pendente e aviso depois de apagar, vale o aviso', async () => {
    let resolver: (v: unknown) => void = () => {};
    const repositorio = {
      lerPreferencia: jest.fn(
        () => new Promise((resolverPromessa) => (resolver = resolverPromessa)),
      ),
      gravarPreferencia: jest.fn(async () => {}),
    };
    await abrir(repositorio);
    await act(async () => definirAvisoDeDiarioApagado());
    // A leitura termina depois, com "vista": as boas-vindas continuam.
    await act(async () => resolver(true));
    expect(await screen.findByText(textos.titulo)).toBeTruthy();
    expect(await screen.findByText(textos.apagado)).toBeTruthy();
    expect(screen.queryByText('Área pedida')).toBeNull();
  });
});

describe('Começar', () => {
  it('grava a marca só no toque e segue para a área', async () => {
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
  });

  it('se a gravação falhar, a pessoa segue e o app não quebra', async () => {
    const repositorio = {
      lerPreferencia: jest.fn(async () => undefined),
      gravarPreferencia: jest.fn(async () => {
        throw new Error('falhou');
      }),
    };
    await abrir(repositorio);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Começar' }),
    );
    expect(await screen.findByText('Área pedida')).toBeTruthy();
  });

  it('toque duplo grava uma vez só', async () => {
    let liberar: () => void = () => {};
    const repositorio = {
      lerPreferencia: jest.fn(async () => undefined),
      gravarPreferencia: jest.fn(
        () =>
          new Promise<void>((resolverPromessa) => (liberar = resolverPromessa)),
      ),
    };
    await abrir(repositorio);
    const botao = await screen.findByRole('button', { name: 'Começar' });
    void fireEvent.press(botao);
    await fireEvent.press(botao);
    expect(repositorio.gravarPreferencia).toHaveBeenCalledTimes(1);
    await act(async () => liberar());
    expect(await screen.findByText('Área pedida')).toBeTruthy();
    expect(repositorio.gravarPreferencia).toHaveBeenCalledTimes(1);
  });
});
