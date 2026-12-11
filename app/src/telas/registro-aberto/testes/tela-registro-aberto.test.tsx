import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { ProvedorDeTema } from '../../../ui/tema';
import type { NomeDoTema } from '../../../ui/tokens';
import { TelaRegistroAberto } from '../tela-registro-aberto';
import { registro, repositorioFalso } from './fixtures';

const mockRoteador = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => {
  const { cloneElement } = jest.requireActual('react');
  return {
    useRouter: () => mockRoteador,
    usePathname: () => '/registro',
    Link: ({ children, href }: { children: never; href: unknown }) =>
      cloneElement(children, { href }),
  };
});
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));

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
  Object.values(mockRoteador).forEach((f) => f.mockClear());
  mockRoteador.canGoBack.mockReturnValue(true);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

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
      <TelaRegistroAberto
        id={id}
        origem="/meu-diario/linha-do-tempo"
        via={via}
        repositorio={repositorio}
      />
    </ProvedorDeTema>,
  );
  await screen.findAllByRole('heading');
}

const vivencia = registro({
  id: 'v',
  tipo: 'vivencia',
  texto: 'Pedi aumento hoje.',
  quando: [2026, 11, 26, 21, 40],
  pilares: [
    { pilar: 'trabalho', parte: 'trabalho.salario' },
    { pilar: 'trabalho', parte: 'trabalho.expectativas' },
  ],
  emocoes: [
    { emocao: 'ansiedade', intensidade: 'alta' },
    { emocao: 'esperanca', intensidade: 'media' },
  ],
  peso_final: 43,
});
const escolha = registro({
  id: 'e',
  tipo: 'escolha',
  texto: 'Decidi caminhar no intervalo.',
  prazo_retorno: '30_dias',
  data_retorno: '2026-12-20',
  peso_final: 75,
  emocoes: [{ emocao: 'calma' }],
});
const retorno = registro({
  id: 'r',
  tipo: 'retorno',
  escolha_id: 'e',
  texto: 'Caminhei em dois intervalos.',
  quando: [2026, 11, 21, 18, 10],
  peso_final: 67,
});

describe.each(['claro', 'escuro'] as const)(
  'Registro aberto, tema %s',
  (tema) => {
    it('vivência: título, dia e hora, anotação, partes e emoções na ordem do catálogo, peso e apagar', async () => {
      await abrir(repositorioFalso([vivencia]), 'v', tema);
      expect(screen.getAllByRole('heading')[0]!.props.children).toBe(
        'Vivência',
      );
      expect(
        screen.getByText('Quinta-feira, 26 de novembro de 2026 · 21h40'),
      ).toBeTruthy();
      expect(screen.getByText('Pedi aumento hoje.')).toBeTruthy();
      const textos = screen
        .getAllByText(/^(Trabalho ·|Esperança ·|Ansiedade ·)/)
        .map((t) => t.props.children as string);
      expect(textos).toEqual([
        'Trabalho · Expectativas',
        'Trabalho · Salário',
        'Esperança · Média',
        'Ansiedade · Alta',
      ]);
      expect(
        screen.getByRole('img', { name: 'Leve 43%, Pesado 57%' }),
      ).toBeTruthy();
      expect(
        screen.getByText('O peso considera apenas as emoções.'),
      ).toBeTruthy();
      expect(screen.queryByText(/Retorno em/)).toBeNull();
      expect(
        screen.queryByRole('heading', { name: /Retorno desta/ }),
      ).toBeNull();
      expect(
        screen.getByRole('button', { name: 'Apagar registro' }),
      ).toBeTruthy();
    });

    it('emoção sem intensidade mostra só o nome', async () => {
      await abrir(repositorioFalso([registro({ id: 'x' })]), 'x', tema);
      expect(screen.getByText('Calma')).toBeTruthy();
    });

    it('escolha com retorno: mostra "Retorno desta escolha" como link para o retorno', async () => {
      await abrir(repositorioFalso([escolha, retorno]), 'e', tema);
      expect(screen.getAllByRole('heading')[0]!.props.children).toBe('Escolha');
      expect(
        screen.getByRole('heading', { name: 'Retorno desta escolha' }),
      ).toBeTruthy();
      const link = screen.getByRole('link', {
        name: /Retorno desta escolha: Retorno · 21 de novembro, 18h10\. Caminhei/,
      });
      expect(link.props.href).toEqual({
        pathname: '/registro',
        params: { id: 'r', origem: '/meu-diario/linha-do-tempo', via: 'e' },
      });
      // Já tem retorno: não espera mais.
      expect(screen.queryByText(/Retorno em/)).toBeNull();
    });

    it('escolha à espera: mostra "Retorno em <data>" e nenhuma ligação', async () => {
      await abrir(repositorioFalso([escolha]), 'e', tema);
      expect(screen.getByText('Retorno em 20 de dezembro')).toBeTruthy();
      expect(screen.queryByRole('link')).toBeNull();
    });

    it('retorno: mostra "Escolha deste retorno" como link para a escolha', async () => {
      await abrir(repositorioFalso([escolha, retorno]), 'r', tema);
      expect(screen.getAllByRole('heading')[0]!.props.children).toBe('Retorno');
      expect(
        screen.getByRole('heading', { name: 'Escolha deste retorno' }),
      ).toBeTruthy();
      expect(
        screen.getByRole('link', {
          name: /Escolha deste retorno: Escolha · 20 de novembro, 09h20\./,
        }).props.href.params.id,
      ).toBe('e');
    });

    it('sem anotação: "Nenhuma anotação feita no registro"', async () => {
      await abrir(
        repositorioFalso([registro({ id: 's', texto: '' })]),
        's',
        tema,
      );
      expect(
        screen.getByText('Nenhuma anotação feita no registro'),
      ).toBeTruthy();
    });

    it('continuação, nos dois lados', async () => {
      const primeira = registro({
        id: 'p',
        texto: 'Hoje fiz o almoço de domingo com a família.',
        quando: [2026, 11, 22, 21, 50],
      });
      const segunda = registro({
        id: 'q',
        continuacao_de: 'p',
        texto: 'No fim da tarde, liguei para a minha irmã.',
        quando: [2026, 11, 22, 22, 4],
      });
      const repositorio = repositorioFalso([primeira, segunda]);
      await abrir(repositorio, 'q', tema);
      expect(
        screen.getByRole('heading', { name: 'Continuação de' }),
      ).toBeTruthy();
      expect(
        screen.getByRole('link', {
          name: /Continuação de: Vivência · 22 de novembro, 21h50/,
        }).props.href.params.id,
      ).toBe('p');
    });

    it('o registro anterior mostra "Continua em"', async () => {
      const primeira = registro({ id: 'p', quando: [2026, 11, 22, 21, 50] });
      const segunda = registro({
        id: 'q',
        continuacao_de: 'p',
        quando: [2026, 11, 22, 22, 4],
      });
      await abrir(repositorioFalso([primeira, segunda]), 'p', tema);
      expect(screen.getByRole('heading', { name: 'Continua em' })).toBeTruthy();
      expect(
        screen.getByRole('link', {
          name: /Continua em: Vivência · 22 de novembro, 22h04/,
        }).props.href.params.id,
      ).toBe('q');
    });
  },
);

describe('Registro aberto, ações', () => {
  it('não há campo editável nem ação além de "Apagar registro", "Voltar" e os links', async () => {
    await abrir(repositorioFalso([escolha, retorno]), 'e');
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(screen.queryAllByRole('switch')).toHaveLength(0);
    expect(screen.queryAllByRole('menuitem')).toHaveLength(0);
    expect(
      screen.getAllByRole('button').map((b) => b.props.accessibilityLabel),
    ).toEqual(['Voltar', 'Apagar registro']);
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.queryByText(/editar|alterar/i)).toBeNull();
  });

  it('"Apagar registro" abre a confirmação só com o id (e a origem)', async () => {
    await abrir(repositorioFalso([vivencia]), 'v', 'claro', 'outro');
    fireEvent.press(screen.getByRole('button', { name: 'Apagar registro' }));
    expect(mockRoteador.push).toHaveBeenCalledWith({
      pathname: '/registro/apagar',
      params: { id: 'v', origem: '/meu-diario/linha-do-tempo', via: 'outro' },
    });
  });

  it('"Voltar" volta pelo histórico; sem histórico, vai à origem', async () => {
    await abrir(repositorioFalso([vivencia]), 'v');
    fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    expect(mockRoteador.back).toHaveBeenCalledTimes(1);
  });

  it('sem histórico, "Voltar" leva à lista de origem', async () => {
    mockRoteador.canGoBack.mockReturnValue(false);
    await abrir(repositorioFalso([vivencia]), 'v');
    fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    expect(mockRoteador.replace).toHaveBeenCalledWith(
      '/meu-diario/linha-do-tempo',
    );
  });

  it('registro que não existe leva de volta à origem, sem texto novo', async () => {
    const repositorio = repositorioFalso([]);
    await render(
      <ProvedorDeTema>
        <TelaRegistroAberto
          id="nao-existe"
          origem="/meu-diario"
          repositorio={repositorio}
        />
      </ProvedorDeTema>,
    );
    await waitFor(() =>
      expect(mockRoteador.replace).toHaveBeenCalledWith('/meu-diario'),
    );
    expect(screen.queryAllByRole('heading')).toHaveLength(0);
  });
});

describe('Retorno em <data>', () => {
  it('aparece só antes do prazo', async () => {
    await abrir(repositorioFalso([escolha]), 'e');
    expect(screen.getByText('Retorno em 20 de dezembro')).toBeTruthy();
  });

  it('não aparece depois do prazo (aguardando)', async () => {
    const vencida = registro({
      id: 'v7',
      tipo: 'escolha',
      texto: 'Decidi estudar.',
      prazo_retorno: '7_dias',
      data_retorno: '2026-11-17',
      quando: [2026, 11, 10, 9, 20],
    });
    await abrir(repositorioFalso([vencida]), 'v7');
    expect(screen.queryByText(/Retorno em/)).toBeNull();
  });
});
