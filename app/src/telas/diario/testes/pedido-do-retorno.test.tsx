import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import type { MarcaDaEscolha } from '@livre-arbitrio/dominio';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import type { NomeDoTema } from '../../../ui/tokens';
import { PedidoDoRetorno } from '../pedido-do-retorno';
import type { FonteDoPedido } from '../use-pedido-do-retorno';
import { registroEm } from './fixtures';

const mockEmpurrar = jest.fn();
jest.mock('expo-router', () => {
  const { cloneElement } = jest.requireActual('react');
  return {
    useRouter: () => ({ push: mockEmpurrar }),
    Link: ({ children, href }: { children: never; href: unknown }) =>
      cloneElement(children, { href }),
  };
});
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));

// Hoje: 1º de dezembro de 2026.
const AGORA = new Date(2026, 11, 1, 12, 0);

function escolha(
  id: string,
  ano: number,
  mes: number,
  dia: number,
  extras: { prazo?: string; texto?: string | null } = {},
): RegistroCompleto {
  const base = registroEm(ano, mes, dia, 9, 0, {
    id,
    tipo: 'escolha',
    texto: extras.texto,
    pilares: [{ pilar: 'relacionamento', parte: 'relacionamento.familia' }],
    emocoes: ['esperanca'],
  });
  return {
    ...base,
    registro: { ...base.registro, prazo_retorno: extras.prazo ?? '7_dias' },
  } as RegistroCompleto;
}

const ID_PRIMEIRA_ESCOLHA = '00000000-0000-4000-8000-00000000000a';
const ID_SEGUNDA_ESCOLHA = '00000000-0000-4000-8000-00000000000b';
const ID_TERCEIRA_ESCOLHA = '00000000-0000-4000-8000-00000000000c';

function fonteFalsa(registros: RegistroCompleto[]) {
  const marcas: MarcaDaEscolha[] = [];
  const marcar = jest.fn(async (id: string) => {
    marcas.push({ escolha_id: id, agora_nao: true, pedido_apagado: false });
  });
  const fonte: FonteDoPedido = {
    observarRegistros: (ouvinte) => {
      ouvinte(registros);
      return () => {};
    },
    listarRegistros: async () => registros,
    listarMarcas: jest.fn(async () => marcas),
    marcarAgoraNao: marcar,
  };
  return { fonte, marcar };
}

async function montar(
  fonte: FonteDoPedido,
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
      <PedidoDoRetorno fonte={fonte} />
    </ProvedorDeTema>,
  );
}

async function semCartao() {
  await waitFor(() =>
    expect(
      screen.queryByRole('heading', { name: 'Como foram suas escolhas?' }),
    ).toBeNull(),
  );
}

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
  'Pedido do retorno, tema %s',
  (tema) => {
    it('mostra a escolha que aguarda há mais tempo, com os textos do D-04', async () => {
      const { fonte } = fonteFalsa([
        escolha(ID_SEGUNDA_ESCOLHA, 2026, 11, 22, {
          texto: 'Segunda escolha.',
        }),
        escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18, {
          texto: 'Vou conversar com meu irmão sobre a viagem.',
        }),
      ]);
      await montar(fonte, tema);
      expect(
        await screen.findByRole('heading', {
          name: 'Como foram suas escolhas?',
        }),
      ).toBeTruthy();
      expect(screen.getByText('Sua escolha de 18 de novembro')).toBeTruthy();
      expect(
        screen.getByText('“Vou conversar com meu irmão sobre a viagem.”'),
      ).toBeTruthy();
      expect(screen.getByText('Relacionamento · Família')).toBeTruthy();
      expect(screen.getByText('Esperança')).toBeTruthy();
      expect(screen.getByText('Prazo: 25 de novembro')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Responder' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Agora não' })).toBeTruthy();
      expect(
        screen.getByRole('link', {
          name: 'Mais 1 escolha aguardando preenchimento do retorno',
        }),
      ).toBeTruthy();
    });

    it('não aparece antes do prazo nem sem escolhas', async () => {
      const { fonte } = fonteFalsa([escolha(ID_TERCEIRA_ESCOLHA, 2026, 12, 1)]);
      await montar(fonte, tema);
      await waitFor(() => expect(fonte.listarMarcas).toHaveBeenCalled());
      await semCartao();
    });
  },
);

describe('Pedido do retorno', () => {
  it('aparece no dia do prazo', async () => {
    // 24/11 + 7 dias = 1º de dezembro, o dia de hoje.
    const { fonte } = fonteFalsa([escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 24)]);
    await montar(fonte);
    expect(await screen.findByText('Prazo: 1 de dezembro')).toBeTruthy();
    expect(
      screen.queryByRole('link', { name: /aguardando preenchimento/ }),
    ).toBeNull();
  });

  it('leva o ano quando a data é de outro ano', async () => {
    const { fonte } = fonteFalsa([escolha(ID_PRIMEIRA_ESCOLHA, 2025, 11, 18)]);
    await montar(fonte);
    expect(
      await screen.findByText('Sua escolha de 18 de novembro de 2025'),
    ).toBeTruthy();
    expect(screen.getByText('Prazo: 25 de novembro de 2025')).toBeTruthy();
  });

  it('usa o plural a partir de duas outras escolhas', async () => {
    const { fonte } = fonteFalsa([
      escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18),
      escolha(ID_SEGUNDA_ESCOLHA, 2026, 11, 19),
      escolha(ID_TERCEIRA_ESCOLHA, 2026, 11, 20),
    ]);
    await montar(fonte);
    expect(
      await screen.findByRole('link', {
        name: 'Mais 2 escolhas aguardando preenchimento do retorno',
      }),
    ).toBeTruthy();
  });

  it('o link das outras leva à área Escolhas e retornos', async () => {
    const { fonte } = fonteFalsa([
      escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18),
      escolha(ID_SEGUNDA_ESCOLHA, 2026, 11, 19),
    ]);
    await montar(fonte);
    const link = await screen.findByRole('link', {
      name: /Mais 1 escolha/,
    });
    expect(link.props.href).toBe('/escolhas-e-retornos');
  });

  it('"Responder" abre o retorno só com o id da escolha', async () => {
    const { fonte } = fonteFalsa([
      escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18, { texto: 'Sigiloso' }),
    ]);
    await montar(fonte);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Responder' }),
    );
    expect(mockEmpurrar).toHaveBeenCalledWith({
      pathname: '/registro/retorno',
      params: { id: ID_PRIMEIRA_ESCOLHA },
    });
  });

  it('"Agora não" guarda a marca e mostra a outra escolha no lugar', async () => {
    const { fonte, marcar } = fonteFalsa([
      escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18, { texto: 'Primeira.' }),
      escolha(ID_SEGUNDA_ESCOLHA, 2026, 11, 22, { texto: 'Segunda.' }),
    ]);
    await montar(fonte);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Agora não' }),
    );
    expect(marcar).toHaveBeenCalledWith(ID_PRIMEIRA_ESCOLHA);
    expect(await screen.findByText('“Segunda.”')).toBeTruthy();
    expect(screen.queryByText('“Primeira.”')).toBeNull();
    expect(screen.getByText('Sua escolha de 22 de novembro')).toBeTruthy();
    // A outra escolha com "Agora não" continua contada.
    expect(
      screen.getByRole('link', {
        name: 'Mais 1 escolha aguardando preenchimento do retorno',
      }),
    ).toBeTruthy();
  });

  it('sem outra aguardando, "Agora não" tira o cartão', async () => {
    const { fonte } = fonteFalsa([escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18)]);
    await montar(fonte);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Agora não' }),
    );
    await semCartao();
  });

  it('na falha da leitura, não mostra o cartão nem o erro', async () => {
    const { fonte } = fonteFalsa([escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18)]);
    const erro = jest.spyOn(console, 'error').mockImplementation(() => {});
    const aviso = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const ler = jest.fn(async () => {
      throw new Error('texto do registro');
    });
    fonte.listarMarcas = ler;
    await montar(fonte);
    await waitFor(() => expect(ler).toHaveBeenCalled());
    await semCartao();
    expect(erro).not.toHaveBeenCalled();
    expect(aviso).not.toHaveBeenCalled();
  });

  it('no computador (1280 px) mostra o mesmo cartão', async () => {
    const { fonte } = fonteFalsa([escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18)]);
    await montar(fonte, 'claro', 1280);
    expect(await screen.findByText('Prazo: 25 de novembro')).toBeTruthy();
  });

  it('"Agora não" que falha mantém o cartão, não relê e não registra erro', async () => {
    const erro = jest.spyOn(console, 'error').mockImplementation(() => {});
    const aviso = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { fonte } = fonteFalsa([escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18)]);
    fonte.marcarAgoraNao = jest.fn(async () => {
      throw new Error('texto do registro');
    });
    await montar(fonte);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Agora não' }),
    );
    await waitFor(() => expect(fonte.marcarAgoraNao).toHaveBeenCalled());
    const leituras = (fonte.listarMarcas as jest.Mock).mock.calls.length;
    await new Promise((resolver) => setTimeout(resolver, 0));
    expect(screen.getByText('Sua escolha de 18 de novembro')).toBeTruthy();
    expect((fonte.listarMarcas as jest.Mock).mock.calls.length).toBe(leituras);
    expect(erro).not.toHaveBeenCalled();
    expect(aviso).not.toHaveBeenCalled();
  });

  it('dois toques seguidos em "Agora não" gravam uma vez só', async () => {
    const { fonte } = fonteFalsa([escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18)]);
    let liberar: () => void = () => {};
    const porta = new Promise<void>((resolver) => (liberar = resolver));
    const gravar = fonte.marcarAgoraNao;
    fonte.marcarAgoraNao = jest.fn(async (id: string) => {
      await porta;
      await gravar(id);
    });
    await montar(fonte);
    const botao = await screen.findByRole('button', { name: 'Agora não' });
    await fireEvent.press(botao);
    await fireEvent.press(botao);
    expect(fonte.marcarAgoraNao).toHaveBeenCalledTimes(1);
    liberar();
    // Espera a leitura que vem depois da gravação terminar antes de encerrar.
    await semCartao();
  });

  it('só a leitura mais recente atualiza o cartão, mesmo resolvida fora de ordem', async () => {
    const velha = [
      escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18, { texto: 'Velha.' }),
    ];
    const nova = [
      escolha(ID_SEGUNDA_ESCOLHA, 2026, 11, 22, { texto: 'Nova.' }),
    ];
    let emitir: (r: RegistroCompleto[]) => void = () => {};
    const resolvers: (() => void)[] = [];
    const fonte: FonteDoPedido = {
      observarRegistros: (ouvinte) => {
        emitir = ouvinte;
        return () => {};
      },
      listarRegistros: async () => [],
      // Cada leitura fica pendente até ser resolvida, na ordem que o teste quiser.
      listarMarcas: jest.fn(
        () =>
          new Promise<MarcaDaEscolha[]>((resolverPromessa) =>
            resolvers.push(() => resolverPromessa([])),
          ),
      ),
      marcarAgoraNao: async () => {},
    };
    await montar(fonte);
    emitir(velha);
    emitir(nova);
    await waitFor(() => expect(resolvers).toHaveLength(2));
    // A mais recente termina primeiro; a antiga termina depois e é descartada.
    resolvers[1]!();
    expect(await screen.findByText('“Nova.”')).toBeTruthy();
    resolvers[0]!();
    await new Promise((resolver) => setTimeout(resolver, 0));
    expect(screen.getByText('“Nova.”')).toBeTruthy();
    expect(screen.queryByText('“Velha.”')).toBeNull();
  });

  it.each([
    ['um dia antes do prazo', 2026, 11, 30, false],
    ['no dia do prazo', 2026, 11, 24, true],
    ['um dia depois do prazo', 2026, 11, 23, true],
  ])('%s', async (_nome, ano, mes, dia, aparece) => {
    const { fonte } = fonteFalsa([escolha(ID_PRIMEIRA_ESCOLHA, ano, mes, dia)]);
    await montar(fonte);
    if (aparece) {
      expect(
        await screen.findByRole('heading', {
          name: 'Como foram suas escolhas?',
        }),
      ).toBeTruthy();
    } else {
      await waitFor(() => expect(fonte.listarMarcas).toHaveBeenCalled());
      await semCartao();
    }
  });

  it('escolha sem texto (null) mostra a frase de sem anotação', async () => {
    const { fonte } = fonteFalsa([
      escolha(ID_PRIMEIRA_ESCOLHA, 2026, 11, 18, { texto: null }),
    ]);
    await montar(fonte);
    expect(
      await screen.findByText('Nenhuma anotação feita no registro'),
    ).toBeTruthy();
  });
});
