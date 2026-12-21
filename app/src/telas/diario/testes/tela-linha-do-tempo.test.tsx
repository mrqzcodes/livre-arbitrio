import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import type { NomeDoTema } from '../../../ui/tokens';
import { TelaLinhaDoTempo } from '../tela-linha-do-tempo';
import type { FonteDoPedido } from '../use-pedido-do-retorno';
import { muitosRegistros, registroEm } from './fixtures';

const mockEmpurrar = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockEmpurrar }),
  usePathname: () => '/meu-diario',
  Link: ({ children }: { children: unknown }) => children,
}));
// A largura que decide celular ou computador (useLayoutDeCelular).
let mockLarguraDaJanela = 390;
jest.mock('../../../ui/largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLarguraDaJanela,
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

type Ouvinte = (r: RegistroCompleto[]) => void;

function fonteFalsa() {
  // A lista e as baterias assinam a mesma fonte: cada uma recebe a emissão.
  const ouvintes = new Set<Ouvinte>();
  const falhas = new Set<(e: unknown) => void>();
  const fonte: FonteDeRegistros = {
    observarRegistros: (ouvinte, aoFalhar) => {
      ouvintes.add(ouvinte);
      if (aoFalhar) falhas.add(aoFalhar);
      return () => {
        ouvintes.delete(ouvinte);
        if (aoFalhar) falhas.delete(aoFalhar);
      };
    },
  };
  return {
    fonte,
    emitir: (registros: RegistroCompleto[]) =>
      act(() => ouvintes.forEach((ouvinte) => ouvinte(registros))),
    falhar: () =>
      act(() =>
        falhas.forEach((aoFalhar) => aoFalhar(new Error('texto do registro'))),
      ),
  };
}

async function montar(
  fonte: FonteDeRegistros,
  tema: NomeDoTema = 'claro',
  largura = 390,
  fonteDoPedido?: FonteDoPedido,
) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(tema === 'escuro' ? 'dark' : 'light');
  mockLarguraDaJanela = largura;
  jest
    .spyOn(ReactNative, 'useWindowDimensions')
    .mockReturnValue({ width: largura, height: 800, scale: 1, fontScale: 1 });
  await render(
    <ProvedorDeTema>
      <TelaLinhaDoTempo fonte={fonte} fonteDoPedido={fonteDoPedido} />
    </ProvedorDeTema>,
  );
}

// Relógio fixo: só o Date é falso, para "Hoje" e "Ontem" não dependerem da hora
// em que o teste roda (perto da meia-noite).
const AGORA = new Date(2026, 10, 20, 12, 0);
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
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  mockEmpurrar.mockClear();
});

describe.each(['claro', 'escuro'] as const)(
  'Linha do tempo, tema %s',
  (tema) => {
    it('mostra o cartão do diário com o título e a frase do guia', async () => {
      const { fonte, emitir } = fonteFalsa();
      await montar(fonte, tema);
      await emitir([]);
      expect(
        screen.getByRole('heading', { name: 'Seu diário em duas baterias' }),
      ).toBeTruthy();
      expect(
        screen.getByText(
          'Um retrato das escolhas e vivências que você guardou aqui.',
        ),
      ).toBeTruthy();
      expect(screen.getByRole('heading', { name: 'Meu diário' })).toBeTruthy();
      // O diário fica com Lista e Calendário; Evolução virou área (N2).
      expect(screen.getByRole('link', { name: 'Lista' })).toBeTruthy();
      expect(screen.getByRole('link', { name: 'Calendário' })).toBeTruthy();
      expect(screen.queryByRole('link', { name: 'Evolução' })).toBeNull();
    });

    it('agrupa por dia, do mais recente ao mais antigo, com descrição, horário, tipo e etiquetas', async () => {
      const { fonte, emitir } = fonteFalsa();
      await montar(fonte, tema);
      const hoje = AGORA;
      const ontem = new Date(
        hoje.getFullYear(),
        hoje.getMonth(),
        hoje.getDate() - 1,
      );
      await emitir([
        registroEm(
          ontem.getFullYear(),
          ontem.getMonth() + 1,
          ontem.getDate(),
          18,
          45,
          {
            id: 'antigo',
            texto: 'Combinei de estudar com uma amiga.',
            tipo: 'escolha',
            pilares: [
              { pilar: 'estudos', parte: 'estudos.amigos' },
              { pilar: 'relacionamento', parte: 'relacionamento.amizades' },
            ],
            emocoes: ['esperanca'],
          },
        ),
        registroEm(
          hoje.getFullYear(),
          hoje.getMonth() + 1,
          hoje.getDate(),
          9,
          20,
          {
            id: 'novo',
            texto: 'Fiz uma pausa para caminhar.',
            tipo: 'vivencia',
          },
        ),
      ]);
      const titulos = screen
        .getAllByRole('heading')
        .map((titulo) => titulo.props.children as string);
      const posicaoDeHoje = titulos.findIndex((titulo) =>
        String(titulo).startsWith('Hoje, '),
      );
      const posicaoDeOntem = titulos.findIndex((titulo) =>
        String(titulo).startsWith('Ontem, '),
      );
      expect(posicaoDeHoje).toBeGreaterThan(-1);
      expect(posicaoDeOntem).toBeGreaterThan(posicaoDeHoje);
      expect(screen.getByText('Fiz uma pausa para caminhar.')).toBeTruthy();
      expect(screen.getByText('09h20 · Vivência')).toBeTruthy();
      expect(screen.getByText('Lazer · Descanso')).toBeTruthy();
      expect(screen.getByText('Calma')).toBeTruthy();
      expect(
        screen.getByText('Combinei de estudar com uma amiga.'),
      ).toBeTruthy();
      expect(screen.getByText('18h45 · Escolha')).toBeTruthy();
      expect(screen.getByText('Estudos · Amigos')).toBeTruthy();
      expect(screen.getByText('Relacionamento · Amizades')).toBeTruthy();
      expect(screen.getByText('Esperança')).toBeTruthy();
    });

    it('registro sem texto aparece como "Nenhuma anotação feita no registro"', async () => {
      const { fonte, emitir } = fonteFalsa();
      await montar(fonte, tema);
      const hoje = AGORA;
      await emitir([
        registroEm(
          hoje.getFullYear(),
          hoje.getMonth() + 1,
          hoje.getDate(),
          10,
          0,
          {
            id: 'a',
            texto: '',
          },
        ),
        registroEm(
          hoje.getFullYear(),
          hoje.getMonth() + 1,
          hoje.getDate(),
          11,
          0,
          {
            id: 'b',
            texto: null,
          },
        ),
        registroEm(
          hoje.getFullYear(),
          hoje.getMonth() + 1,
          hoje.getDate(),
          12,
          0,
          {
            id: 'c',
            texto: '   ',
          },
        ),
      ]);
      expect(
        screen.getAllByText('Nenhuma anotação feita no registro'),
      ).toHaveLength(3);
    });

    it('anotação longa é cortada em 3 linhas, com o texto inteiro na árvore', async () => {
      const { fonte, emitir } = fonteFalsa();
      await montar(fonte, tema);
      const longa = 'Anotação muito longa. '.repeat(200).trim();
      const hoje = AGORA;
      await emitir([
        registroEm(
          hoje.getFullYear(),
          hoje.getMonth() + 1,
          hoje.getDate(),
          10,
          0,
          {
            texto: longa,
          },
        ),
      ]);
      const no = screen.getByText(longa);
      expect(no.props.numberOfLines).toBe(3);
    });

    it('sem registros: baterias sem valor, "Nenhum registro guardado ainda." e o texto da linha do tempo vazia (D-08)', async () => {
      const { fonte, emitir } = fonteFalsa();
      await montar(fonte, tema);
      await emitir([]);
      expect(
        screen.getByRole('img', { name: 'Leve: sem registros' }),
      ).toBeTruthy();
      expect(
        screen.getByRole('img', { name: 'Pesado: sem registros' }),
      ).toBeTruthy();
      expect(screen.getByText('Nenhum registro guardado ainda.')).toBeTruthy();
      expect(
        screen.getByText(
          'Os registros aparecem aqui, do mais recente para o mais antigo.',
        ),
      ).toBeTruthy();
    });

    it('com registros, os dois textos do estado vazio somem', async () => {
      const { fonte, emitir } = fonteFalsa();
      await montar(fonte, tema);
      const hoje = AGORA;
      await emitir([
        registroEm(
          hoje.getFullYear(),
          hoje.getMonth() + 1,
          hoje.getDate(),
          10,
          0,
        ),
      ]);
      expect(screen.queryByText('Nenhum registro guardado ainda.')).toBeNull();
      expect(screen.queryByText(/Os registros aparecem aqui/)).toBeNull();
    });

    it('registro sem peso_final: a bateria fica sem valor, mas "Nenhum registro guardado ainda." não aparece', async () => {
      const { fonte, emitir } = fonteFalsa();
      await montar(fonte, tema);
      const hoje = AGORA;
      await emitir([
        registroEm(
          hoje.getFullYear(),
          hoje.getMonth() + 1,
          hoje.getDate(),
          10,
          0,
          {
            peso_final: null,
          },
        ),
      ]);
      expect(
        screen.getByRole('img', { name: 'Leve: sem registros' }),
      ).toBeTruthy();
      expect(screen.queryByText('Nenhum registro guardado ainda.')).toBeNull();
      expect(screen.queryByText(/Os registros aparecem aqui/)).toBeNull();
    });

    it('na falha da leitura, nenhum dos dois textos do estado vazio aparece', async () => {
      const { fonte, falhar } = fonteFalsa();
      await montar(fonte, tema);
      await falhar();
      expect(screen.queryByText('Nenhum registro guardado ainda.')).toBeNull();
      expect(screen.queryByText(/Os registros aparecem aqui/)).toBeNull();
    });

    it('carregando, nenhum dos dois textos do estado vazio aparece', async () => {
      const { fonte } = fonteFalsa();
      await montar(fonte, tema);
      expect(screen.queryByText('Nenhum registro guardado ainda.')).toBeNull();
      expect(screen.queryByText(/Os registros aparecem aqui/)).toBeNull();
    });

    it('as baterias mostram o Leve e o Pesado dos registros', async () => {
      const { fonte, emitir } = fonteFalsa();
      await montar(fonte, tema);
      const hoje = AGORA;
      await emitir([
        registroEm(
          hoje.getFullYear(),
          hoje.getMonth() + 1,
          hoje.getDate(),
          10,
          0,
          {
            peso_final: 100,
          },
        ),
      ]);
      expect(screen.getByRole('img', { name: 'Leve 100%' })).toBeTruthy();
      expect(screen.getByRole('img', { name: 'Pesado 0%' })).toBeTruthy();
    });

    it('carregando e falha: as baterias e a lista não aparecem, sem log', async () => {
      const espioes = (['log', 'warn', 'error', 'info', 'debug'] as const).map(
        (metodo) => jest.spyOn(console, metodo).mockImplementation(() => {}),
      );
      const { fonte, falhar } = fonteFalsa();
      await montar(fonte, tema);
      expect(screen.queryAllByRole('img')).toHaveLength(0);
      await falhar();
      expect(screen.queryAllByRole('img')).toHaveLength(0);
      expect(screen.queryByText(/Nenhuma anotação/)).toBeNull();
      expect(
        screen.getByRole('heading', { name: 'Seu diário em duas baterias' }),
      ).toBeTruthy();
      for (const espiao of espioes) expect(espiao).not.toHaveBeenCalled();
    });

    it('"Novo registro" leva à rota do registro, sem conteúdo na URL', async () => {
      const { fonte, emitir } = fonteFalsa();
      await montar(fonte, tema, 1280);
      await emitir([]);
      fireEvent.press(screen.getByRole('button', { name: 'Novo registro' }));
      expect(mockEmpurrar).toHaveBeenCalledWith('/novo-registro');
    });

    it('no celular, "Novo registro" fica na barra inferior, não no título (N1)', async () => {
      const { fonte, emitir } = fonteFalsa();
      await montar(fonte, tema);
      await emitir([]);
      expect(
        screen.queryByRole('button', { name: 'Novo registro' }),
      ).toBeNull();
    });

    it('não há caminho para editar: nenhum botão de editar nas linhas', async () => {
      const { fonte, emitir } = fonteFalsa();
      await montar(fonte, tema, 1280);
      const hoje = AGORA;
      await emitir([
        registroEm(
          hoje.getFullYear(),
          hoje.getMonth() + 1,
          hoje.getDate(),
          10,
          0,
        ),
      ]);
      expect(screen.queryByRole('button', { name: /edit/i })).toBeNull();
      expect(
        screen.queryByRole('button', { name: 'Novo registro' }),
      ).toBeTruthy();
      expect(screen.getAllByRole('button')).toHaveLength(1);
    });
  },
);

describe('Linha do tempo no computador', () => {
  it('desenha o cartão e as linhas em duas colunas sem perder nada', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte, 'claro', 1280);
    const hoje = AGORA;
    await emitir([
      registroEm(
        hoje.getFullYear(),
        hoje.getMonth() + 1,
        hoje.getDate(),
        9,
        20,
        {
          texto: 'Fiz uma pausa para caminhar.',
        },
      ),
    ]);
    expect(
      screen.getByRole('heading', { name: 'Seu diário em duas baterias' }),
    ).toBeTruthy();
    expect(screen.getByText('Fiz uma pausa para caminhar.')).toBeTruthy();
    expect(screen.getByText('Lazer · Descanso')).toBeTruthy();
  });
});

describe('volume: 5.000 registros', () => {
  it('a lista é virtualizada: só uma janela de linhas é desenhada', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir(muitosRegistros(5000));
    const desenhadas = screen.getAllByText(/^Registro \d+$/).length;
    expect(desenhadas).toBeGreaterThan(0);
    expect(desenhadas).toBeLessThan(40);
    expect(screen.queryByText('Registro 4999')).toBeNull();
  });

  it('os dias e os registros vêm do mais recente para o mais antigo', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir(muitosRegistros(5000));
    const textos = screen
      .getAllByText(/^(Registro \d+|Hoje, .*|Ontem, .*|\d+ de .*)$/)
      .map((noDeTexto) => noDeTexto.props.children as string);
    // Cinco registros por dia, o das 12h antes o das 8h.
    expect(textos.slice(0, 8)).toEqual([
      'Hoje, 20 de novembro',
      'Registro 4',
      'Registro 3',
      'Registro 2',
      'Registro 1',
      'Registro 0',
      'Ontem, 19 de novembro',
      'Registro 9',
    ]);
  });
});

describe('Linha do tempo com o pedido do retorno', () => {
  it('mostra o cartão "Como foram suas escolhas?" no topo, antes do cartão do diário', async () => {
    const base = registroEm(2026, 11, 1, 9, 0, {
      id: 'e1',
      tipo: 'escolha',
      texto: 'Escolha antiga.',
    });
    const registros = [
      {
        ...base,
        registro: { ...base.registro, prazo_retorno: '7_dias' },
      } as RegistroCompleto,
    ];
    const fonteDoPedido: FonteDoPedido = {
      observarRegistros: (ouvinte) => {
        ouvinte(registros);
        return () => {};
      },
      listarRegistros: async () => registros,
      listarMarcas: async () => [],
      marcarAgoraNao: async () => {},
    };
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte, 'claro', 390, fonteDoPedido);
    await emitir([]);
    const titulos = (await screen.findAllByRole('heading')).map(
      (noDeTexto) => noDeTexto.props.children,
    );
    expect(titulos.indexOf('Como foram suas escolhas?')).toBeGreaterThan(-1);
    expect(titulos.indexOf('Como foram suas escolhas?')).toBeLessThan(
      titulos.indexOf('Seu diário em duas baterias'),
    );
  });
});
