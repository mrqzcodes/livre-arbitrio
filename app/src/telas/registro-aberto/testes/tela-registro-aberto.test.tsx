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
import { TelaRegistroAberto } from '../tela-registro-aberto';
import { registro, repositorioFalso } from './fixtures';

const mockRoteador = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};
type MockFoco = {
  cb: () => void | (() => void);
  limpar?: void | (() => void);
};
const mockFocos: MockFoco[] = [];
jest.mock('expo-router', () => {
  const { cloneElement } = jest.requireActual('react');
  return {
    useRouter: () => mockRoteador,
    useFocusEffect: (cb: () => void | (() => void)) => {
      const { useEffect } = jest.requireActual('react');
      useEffect(() => {
        const foco: MockFoco = { cb };
        foco.limpar = cb();
        mockFocos.push(foco);
        return () => foco.limpar?.();
      }, [cb]);
    },
    usePathname: () => '/registro',
    // Sem asChild o Link real desenha um Text com o href; com asChild, passa o href ao filho.
    Link: ({
      children,
      href,
      ...resto
    }: {
      children: unknown;
      href: unknown;
    }) =>
      typeof children === 'string'
        ? jest
            .requireActual('react')
            .createElement(
              jest.requireActual('react-native').Text,
              { ...resto, href },
              children,
            )
        : cloneElement(children as never, { href }),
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
  mockFocos.length = 0;
  Object.values(mockRoteador).forEach((funcaoFalsa) => funcaoFalsa.mockClear());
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
    { marcacaoDaEmocao: 'ansiedade', intensidade: 'alta' },
    { marcacaoDaEmocao: 'esperanca', intensidade: 'media' },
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
  emocoes: [{ marcacaoDaEmocao: 'calma' }],
});
const retorno = registro({
  id: 'r',
  tipo: 'retorno',
  escolha_id: 'e',
  texto: 'Caminhei em dois intervalos.',
  quando: [2026, 11, 21, 18, 10],
  peso_final: 67,
});

describe('Aviso de apoio no registro aberto (D-09)', () => {
  it('com alerta_apoio, mostra o aviso depois da anotação, sem mudar o peso', async () => {
    const comAlerta = registro({
      id: 'a',
      texto: 'Hoje foi muito pesado.',
      peso_final: 43,
      alerta_apoio: true,
    });
    await abrir(repositorioFalso([comAlerta]), 'a');
    expect(
      screen.getByRole('heading', { name: 'Apoio emocional' }),
    ).toBeTruthy();
    expect(screen.getByText('CVV')).toBeTruthy();
    expect(
      screen.getByRole('img', { name: 'Leve 43%, Pesado 57%' }),
    ).toBeTruthy();
  });

  it.each([
    [
      'retorno cuja escolha de origem tem a marca',
      registro({
        id: 'r',
        tipo: 'retorno',
        escolha_id: 'e',
        texto: 'Caminhei.',
      }),
    ],
    [
      'continuação de um registro que tem a marca',
      registro({ id: 'c', continuacao_de: 'e', texto: 'Continuei.' }),
    ],
  ])('sem aviso: %s, só a outra ponta tem a marca', async (_nome, aberto) => {
    const origem = registro({
      id: 'e',
      tipo: 'escolha',
      texto: 'Hoje foi muito pesado.',
      prazo_retorno: '7_dias',
      data_retorno: '2026-12-20',
      alerta_apoio: true,
    });
    await abrir(repositorioFalso([origem, aberto]), aberto.registro.id);
    expect(screen.queryByText('Apoio emocional')).toBeNull();
  });

  it('só o registro mostrado tem a marca: um aviso só, mesmo com registro ligado', async () => {
    const origem = registro({
      id: 'e',
      tipo: 'escolha',
      texto: 'Decidi caminhar.',
      prazo_retorno: '7_dias',
      data_retorno: '2026-12-20',
    });
    const comMarca = registro({
      id: 'r',
      tipo: 'retorno',
      escolha_id: 'e',
      texto: 'Hoje foi muito pesado.',
      alerta_apoio: true,
    });
    await abrir(repositorioFalso([origem, comMarca]), 'r');
    expect(screen.getAllByText('Apoio emocional')).toHaveLength(1);
  });

  it.each([
    ['alerta_apoio falso', { alerta_apoio: false }],
    ['marca ausente', {}],
    ['sem anotação', { alerta_apoio: true, texto: null }],
    ['anotação só com espaços', { alerta_apoio: true, texto: '   ' }],
    [
      'anotação só com espaços e quebra de linha',
      { alerta_apoio: true, texto: '  \n \t\n  ' },
    ],
  ])('sem aviso: %s', async (_nome, extras) => {
    await abrir(
      repositorioFalso([registro({ id: 'b', texto: 'Texto.', ...extras })]),
      'b',
    );
    expect(screen.queryByText('Apoio emocional')).toBeNull();
  });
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
        .map((noDeTexto) => noDeTexto.props.children as string);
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
      // Nenhuma ligação: os únicos links são as ações do pedido (ER-03).
      expect(
        screen.queryByRole('heading', { name: 'Retorno desta escolha' }),
      ).toBeNull();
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
      screen
        .getAllByRole('button')
        .map((botao) => botao.props.accessibilityLabel),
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

describe.each(['claro', 'escuro'] as const)(
  'Escolha aberta e o pedido de retorno (ER-03), tema %s',
  (tema) => {
    afterEach(() => limparAvisoDeApagado());

    const aguardando = registro({
      id: 'a',
      tipo: 'escolha',
      texto: 'Decidi estudar.',
      prazo_retorno: '7_dias',
      data_retorno: '2026-11-17',
      quando: [2026, 11, 10, 9, 20],
    });
    const hrefDe = (nome: string) =>
      (screen.getByRole('link', { name: nome }).props as { href: unknown })
        .href;

    it('antes do prazo: "Retorno em", "Responder antes do prazo" e "Apagar pedido de retorno"', async () => {
      await abrir(repositorioFalso([escolha]), 'e', tema);
      expect(screen.getByText('Retorno em 20 de dezembro')).toBeTruthy();
      expect(hrefDe('Responder antes do prazo')).toEqual({
        pathname: '/registro/retorno',
        params: { id: 'e' },
      });
      expect(hrefDe('Apagar pedido de retorno')).toEqual({
        pathname: '/registro/apagar-pedido',
        params: { id: 'e', origem: '/meu-diario/linha-do-tempo' },
      });
      expect(screen.queryByRole('button', { name: 'Responder' })).toBeNull();
    });

    it('antes do prazo em outro ano: a data leva o ano', async () => {
      const longe = registro({
        id: 'l',
        tipo: 'escolha',
        texto: 'Vou guardar.',
        prazo_retorno: '3_meses',
        data_retorno: '2027-03-01',
      });
      await abrir(repositorioFalso([longe]), 'l', tema);
      expect(screen.getByText('Retorno em 1 de março de 2027')).toBeTruthy();
    });

    it('aguardando: texto, prazo, botão "Responder" e link de apagar', async () => {
      await abrir(repositorioFalso([aguardando]), 'a', tema);
      expect(
        screen.getByText('Aguardando preenchimento do retorno'),
      ).toBeTruthy();
      expect(screen.getByText('Prazo: 17 de novembro')).toBeTruthy();
      fireEvent.press(screen.getByRole('button', { name: 'Responder' }));
      expect(mockRoteador.push).toHaveBeenCalledWith({
        pathname: '/registro/retorno',
        params: { id: 'a' },
      });
      expect(hrefDe('Apagar pedido de retorno')).toBeTruthy();
      expect(screen.queryByText('Responder antes do prazo')).toBeNull();
    });

    it('sem retorno: texto, sem ações', async () => {
      await abrir(
        repositorioFalso(
          [aguardando],
          [{ escolha_id: 'a', agora_nao: false, pedido_apagado: true }],
        ),
        'a',
        tema,
      );
      expect(screen.getByText('Sem retorno')).toBeTruthy();
      expect(screen.getByText('O pedido de retorno foi apagado.')).toBeTruthy();
      expect(screen.queryByText('Apagar pedido de retorno')).toBeNull();
      expect(screen.queryByText('Responder')).toBeNull();
      // O que a escolha tinha continua igual.
      expect(screen.getByText('Decidi estudar.')).toBeTruthy();
    });

    it('com retorno: sem pedido nem ações', async () => {
      const ret = registro({ id: 'ra', tipo: 'retorno', escolha_id: 'a' });
      await abrir(repositorioFalso([aguardando, ret]), 'a', tema);
      expect(screen.queryByText('Apagar pedido de retorno')).toBeNull();
      expect(screen.queryByText('Responder')).toBeNull();
      expect(screen.getByText('Retorno desta escolha')).toBeTruthy();
    });

    it('depois de apagar o pedido: aviso em role="status", só nesta tela', async () => {
      definirAvisoDeApagado('Pedido de retorno apagado.');
      await abrir(
        repositorioFalso(
          [aguardando],
          [{ escolha_id: 'a', agora_nao: false, pedido_apagado: true }],
        ),
        'a',
        tema,
      );
      expect(screen.getByRole('status')).toBeTruthy();
      expect(screen.getByText('Pedido de retorno apagado.')).toBeTruthy();
    });

    it('outro aviso (de apagar registro) não aparece na escolha aberta', async () => {
      definirAvisoDeApagado('Registro apagado.');
      await abrir(repositorioFalso([escolha]), 'e', tema);
      expect(screen.queryByRole('status')).toBeNull();
    });
  },
);

describe('Escolha aberta que volta do histórico (ER-03)', () => {
  afterEach(() => limparAvisoDeApagado());

  const vencida = registro({
    id: 'a',
    tipo: 'escolha',
    texto: 'Decidi estudar.',
    prazo_retorno: '7_dias',
    data_retorno: '2026-11-17',
    quando: [2026, 11, 10, 9, 20],
  });

  // O que o roteador faz: ao sair da tela roda a limpeza do efeito de foco; ao
  // voltar, roda o efeito de novo.
  const perderFoco = () =>
    act(async () => {
      for (const foco of mockFocos) {
        foco.limpar?.();
        foco.limpar = undefined;
      }
    });
  const ganharFoco = () =>
    act(async () => {
      for (const foco of mockFocos) foco.limpar = foco.cb();
    });
  const voltarAoFoco = async () => {
    await perderFoco();
    await ganharFoco();
  };

  it('relê ao ganhar o foco: não fica mostrando "Aguardando" depois de apagar o pedido', async () => {
    const marcas: {
      escolha_id: string;
      agora_nao: boolean;
      pedido_apagado: boolean;
    }[] = [];
    const repositorio = repositorioFalso([vencida], marcas);
    await abrir(repositorio, 'a');
    expect(
      screen.getByText('Aguardando preenchimento do retorno'),
    ).toBeTruthy();
    // A confirmação apagou o pedido e guardou o aviso; a tela volta ao foco.
    marcas.push({ escolha_id: 'a', agora_nao: false, pedido_apagado: true });
    definirAvisoDeApagado('Pedido de retorno apagado.');
    await voltarAoFoco();
    await waitFor(() => expect(screen.getByText('Sem retorno')).toBeTruthy());
    expect(
      screen.queryByText('Aguardando preenchimento do retorno'),
    ).toBeNull();
    expect(screen.queryByText('Apagar pedido de retorno')).toBeNull();
    expect(screen.getByText('Pedido de retorno apagado.')).toBeTruthy();
    expect(screen.getByRole('status')).toBeTruthy();
    // Nenhuma cópia nova da escolha foi aberta.
    expect(mockRoteador.push).not.toHaveBeenCalled();
    expect(mockRoteador.replace).not.toHaveBeenCalled();
  });

  it('o aviso sai quando a tela perde o foco e não volta ao ganhá-lo de novo', async () => {
    definirAvisoDeApagado('Pedido de retorno apagado.');
    await abrir(repositorioFalso([vencida]), 'a');
    expect(screen.getByRole('status')).toBeTruthy();
    await perderFoco();
    expect(screen.queryByRole('status')).toBeNull();
    // O painel global já foi consumido: ganhar o foco não o traz de volta.
    await ganharFoco();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
