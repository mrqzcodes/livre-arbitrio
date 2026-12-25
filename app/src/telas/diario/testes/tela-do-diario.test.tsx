import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { cores, type NomeDoTema } from '../../../ui/tokens';
import { TelaDoDiario } from '../tela-do-diario';
import type { FonteDoPedido } from '../use-pedido-do-retorno';
import { repositorioFalso } from '../../registro-aberto/testes/fixtures';
import { muitosRegistros, registroEm } from './fixtures';

const mockEmpurrar = jest.fn();
const mockNavegar = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockEmpurrar, navigate: mockNavegar }),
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
      <TelaDoDiario
        vista="lista"
        origem="/meu-diario"
        fonte={fonte}
        fonteDoPedido={fonteDoPedido}
      />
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
  mockNavegar.mockClear();
});

const titulosDosDias = () =>
  screen
    .getAllByRole('heading')
    .filter((titulo) => titulo.props['aria-level'] === 2)
    .map((titulo) => titulo.props.children as string);

describe.each(['claro', 'escuro'] as const)('Lista, tema %s', (tema) => {
  // Redesenho (V1): saíram o cartão, a frase e o caderno.
  it('abre com as baterias, sem o cartão "Seu diário em duas baterias"', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte, tema);
    await emitir([]);
    expect(screen.getByRole('heading', { name: 'Meu diário' })).toBeTruthy();
    expect(screen.getByRole('img', { name: /^Leve/ })).toBeTruthy();
    expect(screen.queryByText('Seu diário em duas baterias')).toBeNull();
    expect(screen.queryByText(/Um retrato das escolhas/)).toBeNull();
  });

  it('troca entre Lista e Calendário num grupo de opções únicas', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte, tema);
    await emitir([]);
    const grupo = screen.getByLabelText('Ver registros por');
    expect(within(grupo).getAllByRole('radio')).toHaveLength(2);
    expect(screen.getByRole('radio', { name: 'Lista' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Calendário' })).not.toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'Calendário' }));
    expect(mockNavegar).toHaveBeenCalledWith('/meu-diario/calendario');
  });

  // Redesenho (V2): sem etiquetas nem ícones; hora e tipo só no nome do link.
  it('mostra o título do dia, o texto, as partes e as emoções, do mais recente ao mais antigo', async () => {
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
    expect(titulosDosDias()).toEqual([
      'Hoje, 20 de novembro',
      'Ontem, 19 de novembro',
    ]);
    // O dia e o dia da semana saíram da margem (Eli, 24/12/2026, #280).
    expect(screen.queryByText(/^(20|19|sex|qui)$/)).toBeNull();
    expect(
      screen
        .getAllByRole('link')
        .map((link) => link.props.accessibilityLabel as string),
    ).toEqual([
      'Vivência · 09h20. Fiz uma pausa para caminhar. Descanso · Calma. Leve 80%, Pesado 20%',
      'Escolha · 18h45. Combinei de estudar com uma amiga. Amizades, Amigos · Esperança. Leve 80%, Pesado 20%',
    ]);
    expect(screen.getByText('Fiz uma pausa para caminhar.')).toBeTruthy();
    expect(screen.getByText('Descanso · Calma')).toBeTruthy();
    expect(screen.getByText('Combinei de estudar com uma amiga.')).toBeTruthy();
    expect(screen.getByText('Amizades, Amigos · Esperança')).toBeTruthy();
    expect(screen.queryByText('Lazer · Descanso')).toBeNull();
    expect(screen.queryByText('09h20 · Vivência')).toBeNull();
  });

  it('cada dia tem um só título, de nível 2; em outro ano, com o ano', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte, tema);
    await emitir([
      registroEm(2026, 11, 20, 9, 0, { id: 'hoje-cedo' }),
      registroEm(2026, 11, 20, 18, 0, { id: 'hoje-tarde' }),
      registroEm(2026, 11, 19, 9, 0, { id: 'ontem' }),
      registroEm(2026, 11, 18, 9, 0, { id: 'antes' }),
      registroEm(2025, 11, 18, 9, 0, { id: 'outro-ano' }),
    ]);
    expect(titulosDosDias()).toEqual([
      'Hoje, 20 de novembro',
      'Ontem, 19 de novembro',
      '18 de novembro',
      '18 de novembro de 2025',
    ]);
    expect(
      ReactNative.StyleSheet.flatten(
        screen.getByText('18 de novembro').props.style,
      ).color,
    ).toBe(cores[tema].texto);
  });

  // ER-02: o retorno aparece ligado à escolha.
  it('o retorno mostra "Retorno da escolha de ...", com o ano quando for outro; sem a escolha, nada', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte, tema);
    const retorno = (hora: number, escolha: string) =>
      registroEm(2026, 11, 20, hora, 0, {
        id: `retorno-${hora}`,
        tipo: 'retorno',
        escolha_id: escolha,
        texto: `Deu certo ${hora}.`,
      });
    await emitir([
      registroEm(2026, 11, 2, 9, 0, { id: 'deste-ano', tipo: 'escolha' }),
      registroEm(2025, 12, 9, 9, 0, { id: 'do-outro', tipo: 'escolha' }),
      retorno(12, 'deste-ano'),
      retorno(11, 'do-outro'),
      retorno(10, 'que-nao-existe'),
    ]);
    expect(
      screen
        .getAllByText(/^Retorno da escolha de /)
        .map((ligacao) => ligacao.props.children),
    ).toEqual([
      'Retorno da escolha de 2 de novembro',
      'Retorno da escolha de 9 de dezembro de 2025',
    ]);
    const nomes = screen
      .getAllByRole('link')
      .map((link) => link.props.accessibilityLabel as string);
    expect(nomes[0]).toMatch(
      /^Retorno da escolha de 2 de novembro · 12h00\. Deu certo 12\./,
    );
    expect(nomes[2]).toMatch(/^Retorno · 10h00\. Deu certo 10\./);
  });

  it('o filete divide Leve e Pesado na proporção do peso', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte, tema);
    const comPeso = (id: string, peso: number | null) =>
      registroEm(2026, 11, 20, 9, 0, { id, peso_final: peso });
    await emitir([
      comPeso('d', 33),
      comPeso('c', 100),
      comPeso('b', 0),
      comPeso('a', null),
    ]);
    const partes = screen
      .getAllByTestId('filete-do-peso', { includeHiddenElements: true })
      .map((filete) =>
        filete.children.map((parte) => {
          const estilo = ReactNative.StyleSheet.flatten(
            (parte as unknown as { props: { style: object } }).props.style,
          ) as { flexGrow: number; backgroundColor: string };
          return [estilo.flexGrow, estilo.backgroundColor];
        }),
      );
    const { liquidoLeve, liquidoPesado } = cores[tema];
    expect(partes).toEqual([
      [
        [33, liquidoLeve],
        [67, liquidoPesado],
      ],
      [[100, liquidoLeve]],
      [[100, liquidoPesado]],
      [],
    ]);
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

  // Redesenho (V2): duas linhas (eram três, #30). O corte é entre palavras, e o
  // texto inteiro continua no nome do link.
  it('anotação longa: trecho de até 2 linhas, cortado entre palavras', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte, tema);
    const longa = 'Anotação muito longa. '.repeat(200).trim();
    await emitir([registroEm(2026, 11, 20, 10, 0, { texto: longa })]);
    const textoDoTrecho = screen.getByText(/^Anotação muito longa/);
    expect(textoDoTrecho.props.numberOfLines).toBe(2);
    const trecho = textoDoTrecho.props.children as string;
    expect(trecho).toMatch(/ (Anotação|muito|longa\.)…$/);
    expect(longa.startsWith(trecho.slice(0, -1))).toBe(true);
    expect(
      screen.getByRole('link', {
        name: `Vivência · 10h00. ${longa} Descanso · Calma. Leve 80%, Pesado 20%`,
      }),
    ).toBeTruthy();
  });

  it('sem registros: baterias sem valor, "Nenhum registro guardado ainda." e o texto da Lista vazia (D-08)', async () => {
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
    expect(screen.getByRole('heading', { name: 'Meu diário' })).toBeTruthy();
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
    expect(screen.queryByRole('button', { name: 'Novo registro' })).toBeNull();
  });

  it('não há caminho para editar: nenhum botão de editar nas linhas', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte, tema, 1280, repositorioFalso([]));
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
    // O segundo é o do registro ao lado da lista.
    for (const nome of ['Novo registro', 'Apagar registro'])
      expect(screen.getByRole('button', { name: nome })).toBeTruthy();
    expect(screen.getAllByRole('button')).toHaveLength(2);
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
    const linhas = screen
      .getAllByRole(/^(heading|link)$/)
      .map((no) => (no.props.accessibilityLabel ?? no.props.children) as string)
      .filter((nome) => nome !== 'Meu diário')
      .map((nome) =>
        nome.replace(/^Vivência · \d\dh\d\d\. (Registro \d+)\..*$/, '$1'),
      );
    // Cinco registros por dia, o das 12h antes o das 8h.
    expect(linhas.slice(0, 8)).toEqual([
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

describe('Diário com o pedido do retorno', () => {
  const escolha = {
    ...registroEm(2026, 11, 1, 9, 0, {
      id: 'e1',
      tipo: 'escolha',
      texto: 'Escolha antiga.',
    }),
  };
  escolha.registro = { ...escolha.registro, prazo_retorno: '7_dias' };

  it('mostra a pergunta depois das baterias e antes da lista', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte, 'claro', 390, { listarMarcas: async () => [] });
    await emitir([escolha]);
    const pergunta = await screen.findByRole('heading', {
      name: 'Como foi sua escolha de 1 de novembro?',
    });
    const ordem = screen
      .getAllByRole(/^(img|heading|radio|link)$/)
      .map(
        (no) =>
          no.props['aria-label'] ??
          no.props.accessibilityLabel ??
          no.props.children,
      );
    const posicao = (nome: unknown) => ordem.indexOf(nome);
    expect(posicao('Pesado 20%')).toBeGreaterThan(-1);
    expect(posicao(pergunta.props.children)).toBeGreaterThan(
      posicao('Pesado 20%'),
    );
    expect(posicao('Lista')).toBeGreaterThan(posicao(pergunta.props.children));
    expect(posicao('1 de novembro')).toBeGreaterThan(posicao('Lista'));
  });

  it('a lista espera a resposta do pedido, para não ser empurrada por ele', async () => {
    let responder: () => void = () => {};
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte, 'claro', 390, {
      listarMarcas: () =>
        new Promise((resolver) => (responder = () => resolver([]))),
    });
    await emitir([escolha]);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByLabelText('Ver registros por')).toBeNull();
    await act(async () => responder());
    expect(screen.getByRole('button', { name: 'Responder' })).toBeTruthy();
    expect(screen.getByRole('link')).toBeTruthy();
  });
});
