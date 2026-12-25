import type { MarcaDaEscolha } from '@livre-arbitrio/dominio';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { PedidoDoRetorno } from '../pedido-do-retorno';
import {
  usePedidoDoRetorno,
  type FonteDoPedido,
} from '../use-pedido-do-retorno';
import type { EstadoDosRegistros } from '../use-registros-do-diario';
import { registroEm } from './fixtures';

const mockEmpurrar = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockEmpurrar }),
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));

const HOJE = '2026-12-01';
const ID_PRIMEIRA_ESCOLHA = '00000000-0000-4000-8000-00000000000a';
const ID_SEGUNDA_ESCOLHA = '00000000-0000-4000-8000-00000000000b';

function escolha(
  id: string,
  ano: number,
  mes: number,
  dia: number,
  texto?: string | null,
): RegistroCompleto {
  const base = registroEm(ano, mes, dia, 9, 0, {
    id,
    tipo: 'escolha',
    texto,
    pilares: [{ pilar: 'relacionamento', parte: 'relacionamento.familia' }],
    emocoes: ['esperanca'],
  });
  return {
    ...base,
    registro: { ...base.registro, prazo_retorno: '7_dias' },
  } as RegistroCompleto;
}

afterEach(() => {
  jest.restoreAllMocks();
  mockEmpurrar.mockClear();
});

describe.each(['claro', 'escuro'] as const)(
  'pedido em uma linha, tema %s',
  (tema) => {
    const montar = async (dados: RegistroCompleto) => {
      jest
        .spyOn(ReactNative, 'useColorScheme')
        .mockReturnValue(tema === 'escuro' ? 'dark' : 'light');
      await render(
        <ProvedorDeTema>
          <PedidoDoRetorno escolha={dados} hoje={HOJE} />
        </ProvedorDeTema>,
      );
    };

    // Redesenho (N3): saíram as etiquetas, o prazo, "Agora não" e o link das
    // outras escolhas. Fica só a pergunta (T1), o trecho e Responder.
    it('mostra só a pergunta, o trecho e "Responder"', async () => {
      await montar(
        escolha(
          ID_PRIMEIRA_ESCOLHA,
          2026,
          11,
          18,
          'Vou conversar com meu irmão sobre a viagem.',
        ),
      );
      expect(
        screen.getByRole('heading', {
          name: 'Como foi sua escolha de 18 de novembro?',
        }),
      ).toBeTruthy();
      const trecho = screen.getByText(
        '“Vou conversar com meu irmão sobre a viagem.”',
      );
      expect(trecho.props.numberOfLines).toBe(1);
      expect(
        screen
          .getAllByRole('button')
          .map((botao) => botao.props.accessibilityLabel),
      ).toEqual(['Responder']);
      expect(screen.queryByRole('link')).toBeNull();
      expect(
        screen.queryByText(/Prazo|Agora não|Família|Esperança/),
      ).toBeNull();
    });
  },
);

describe('pedido em uma linha', () => {
  const montar = (dados: RegistroCompleto) =>
    render(
      <ProvedorDeTema>
        <PedidoDoRetorno escolha={dados} hoje={HOJE} />
      </ProvedorDeTema>,
    );

  it('leva o ano quando a data é de outro ano', async () => {
    await montar(escolha(ID_PRIMEIRA_ESCOLHA, 2025, 11, 18));
    expect(
      screen.getByText('Como foi sua escolha de 18 de novembro de 2025?'),
    ).toBeTruthy();
  });

  it('escolha sem texto (null) mostra a frase de sem anotação', async () => {
    await montar(escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18, null));
    expect(screen.getByText('Nenhuma anotação feita no registro')).toBeTruthy();
  });

  it('"Responder" abre o retorno só com o id da escolha', async () => {
    await montar(escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18, 'Sigiloso'));
    await fireEvent.press(screen.getByRole('button', { name: 'Responder' }));
    expect(mockEmpurrar).toHaveBeenCalledWith({
      pathname: '/registro/retorno',
      params: { id: ID_PRIMEIRA_ESCOLHA },
    });
  });
});

describe('usePedidoDoRetorno', () => {
  const pronto = (...registros: RegistroCompleto[]): EstadoDosRegistros => ({
    estado: 'pronto',
    registros,
  });
  const comMarcas = (marcas: MarcaDaEscolha[] = []): FonteDoPedido => ({
    listarMarcas: jest.fn(async () => marcas),
  });
  const usar = (leitura: EstadoDosRegistros, fonte: FonteDoPedido) =>
    renderHook(
      (props: { leitura: EstadoDosRegistros }) => {
        const pedido = usePedidoDoRetorno(props.leitura, HOJE, fonte);
        // `null` é "não há pedido"; `undefined`, "ainda lendo".
        return pedido ? pedido.registro.id : pedido;
      },
      { initialProps: { leitura } },
    );

  it('é a escolha que aguarda há mais tempo', async () => {
    const { result: resultado } = await usar(
      pronto(
        escolha(ID_SEGUNDA_ESCOLHA, 2026, 11, 22),
        escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18),
      ),
      comMarcas(),
    );
    await waitFor(() => expect(resultado.current).toBe(ID_PRIMEIRA_ESCOLHA));
  });

  it('respeita "Agora não" marcado antes do redesenho', async () => {
    const { result: resultado } = await usar(
      pronto(
        escolha(ID_SEGUNDA_ESCOLHA, 2026, 11, 22),
        escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18),
      ),
      comMarcas([
        {
          escolha_id: ID_PRIMEIRA_ESCOLHA,
          agora_nao: true,
          pedido_apagado: false,
        },
      ]),
    );
    await waitFor(() => expect(resultado.current).toBe(ID_SEGUNDA_ESCOLHA));
  });

  it.each([
    ['um dia antes do prazo', 25, null],
    ['no dia do prazo', 24, ID_PRIMEIRA_ESCOLHA],
    ['um dia depois do prazo', 23, ID_PRIMEIRA_ESCOLHA],
  ])('%s', async (_nome, dia, esperado) => {
    const { result: resultado } = await usar(
      pronto(escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, dia)),
      comMarcas(),
    );
    await waitFor(() => expect(resultado.current).toBe(esperado));
  });

  it('não responde enquanto o diário é lido; na falha dele, não há pedido', async () => {
    const fonte = comMarcas();
    const { result: resultado, rerender: redesenhar } = await usar(
      { estado: 'carregando' },
      fonte,
    );
    expect(resultado.current).toBeUndefined();
    expect(fonte.listarMarcas).not.toHaveBeenCalled();
    await redesenhar({ leitura: { estado: 'falha' } });
    await waitFor(() => expect(resultado.current).toBeNull());
  });

  it('na falha das marcas não há pedido, e o erro não vai ao console', async () => {
    const espioes = (['error', 'warn', 'log'] as const).map((metodo) =>
      jest.spyOn(console, metodo).mockImplementation(() => {}),
    );
    const { result: resultado } = await usar(
      pronto(escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18)),
      {
        listarMarcas: async () => {
          throw new Error('texto do registro');
        },
      },
    );
    await waitFor(() => expect(resultado.current).toBeNull());
    for (const espiao of espioes) expect(espiao).not.toHaveBeenCalled();
  });

  it('a escolha apagada em outra aba sai na hora, com as marcas ainda por ler', async () => {
    let lidas = 0;
    const fonte: FonteDoPedido = {
      listarMarcas: () =>
        lidas++ === 0 ? Promise.resolve([]) : new Promise(() => {}),
    };
    const primeira = escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18);
    const segunda = escolha(ID_SEGUNDA_ESCOLHA, 2026, 11, 22);
    const { result: resultado, rerender: redesenhar } = await usar(
      pronto(primeira, segunda),
      fonte,
    );
    await waitFor(() => expect(resultado.current).toBe(ID_PRIMEIRA_ESCOLHA));
    // Outra mudança não tira o pedido da tela enquanto as marcas são lidas.
    await redesenhar({ leitura: pronto(primeira) });
    expect(resultado.current).toBe(ID_PRIMEIRA_ESCOLHA);
    await redesenhar({ leitura: pronto(segunda) });
    expect(resultado.current).toBeNull();
  });

  it('só a leitura mais recente vale, mesmo resolvida fora de ordem', async () => {
    const respostas: (() => void)[] = [];
    const fonte: FonteDoPedido = {
      // Cada leitura fica pendente até o teste resolvê-la.
      listarMarcas: () =>
        new Promise((resolver) => respostas.push(() => resolver([]))),
    };
    const { result: resultado, rerender: redesenhar } = await usar(
      pronto(escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18)),
      fonte,
    );
    await redesenhar({
      leitura: pronto(escolha(ID_SEGUNDA_ESCOLHA, 2026, 11, 22)),
    });
    const [antiga, nova] = [respostas[0]!, respostas.at(-1)!];
    await act(async () => nova());
    expect(resultado.current).toBe(ID_SEGUNDA_ESCOLHA);
    await act(async () => antiga());
    expect(resultado.current).toBe(ID_SEGUNDA_ESCOLHA);
  });
});
