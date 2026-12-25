import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { StyleSheet } from 'react-native';
import { ProvedorDeTema } from '../../../ui/tema';
import type { MarcaDaEscolha } from '../../../dados/repositorio';
import { guardarPosicaoDaLista } from '../../diario/posicao-da-lista';
import { cores, type NomeDoTema } from '../../../ui/tokens';
import { registro } from '../../registro-aberto/testes/fixtures';
import { nomeDoLink } from '../cartao-da-escolha';
import { TelaEscolhasERetornos } from '../tela-escolhas-e-retornos';
import {
  aguardandoMaisPerto,
  fonteDaArea,
  marcaSemRetorno,
  semRetorno,
  todas,
} from './fixtures';

const mockRoteador = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};
const mockFocos: (() => void | (() => void))[] = [];
jest.mock('expo-router', () => {
  const { cloneElement } = jest.requireActual('react');
  return {
    useRouter: () => mockRoteador,
    useFocusEffect: (cb: () => void | (() => void)) => {
      const { useEffect } = jest.requireActual('react');
      useEffect(() => {
        mockFocos.push(cb);
        return cb();
      }, [cb]);
    },
    usePathname: () => '/escolhas-e-retornos',
    Link: ({ children, href }: { children: never; href: unknown }) =>
      cloneElement(children, { href }),
  };
});
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));

beforeEach(() => {
  mockFocos.length = 0;
  jest.useFakeTimers({
    now: new Date(2026, 10, 22, 12, 0),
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
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function abrir(
  fonte: ReturnType<typeof fonteDaArea>,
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
      <TelaEscolhasERetornos fonte={fonte} />
    </ProvedorDeTema>,
  );
  await screen.findAllByRole('heading');
}

describe.each(['claro', 'escuro'] as const)('Área, tema %s', (tema) => {
  describe.each([390, 1024])('largura %i', (largura) => {
    it('título, texto e as quatro seções na ordem', async () => {
      await abrir(fonteDaArea(todas, [marcaSemRetorno]), tema, largura);
      expect(screen.getAllByRole('heading')[0]!.props.children).toBe(
        'Escolhas e retornos',
      );
      expect(
        screen.getByText('Suas escolhas e os retornos ligados a elas.'),
      ).toBeTruthy();
      const secoes = screen
        .getAllByRole('heading')
        .slice(1)
        .map((titulo) => titulo.props.children);
      expect(secoes).toEqual([
        'Aguardando preenchimento do retorno',
        'Antes do prazo',
        'Com retorno',
        'Sem retorno',
      ]);
    });

    it('ordem dentro das seções: prazo mais próximo e escolha mais recente', async () => {
      await abrir(fonteDaArea(todas, [marcaSemRetorno]), tema, largura);
      // Os links vêm na ordem do documento: as quatro seções, uma depois da outra.
      const ids = screen
        .getAllByRole('link')
        .map((link) => link.props.href.params.id);
      // Aguardando e Antes do prazo: o prazo mais próximo primeiro. Com
      // retorno: mais recente primeiro; escolha e retorno juntos.
      expect(ids).toEqual([
        'ag-1',
        'ag-2',
        'an-1',
        'an-2',
        'cr-2',
        'rt-2',
        'cr-1',
        'rt-1',
        'sr-1',
      ]);
    });
  });

  it.each([
    [
      'aguardando',
      'ag-1',
      'Escolha · 10 de novembro, 09h00. Aguardando primeira. Prazo: 17 de novembro.',
      'Aguardando primeira.',
      'Prazo: 17 de novembro',
    ],
    [
      'antes do prazo',
      'an-1',
      'Escolha · 21 de novembro, 09h00. Antes primeira. Retorno em 28 de novembro.',
      'Antes primeira.',
      'Retorno em 28 de novembro',
    ],
    [
      'retorno',
      'rt-2',
      'Retorno · 16 de novembro, 09h00. Retorno da recente.',
      'Retorno da recente.',
      undefined,
    ],
    [
      'pedido apagado',
      'sr-1',
      'Escolha · 3 de novembro, 09h00. Sem retorno um. Pedido de retorno apagado.',
      'Sem retorno um.',
      'Pedido de retorno apagado',
    ],
  ])(
    'cartão %s: nome na ordem da tela com a pontuação do sistema',
    async (_caso, id, nome, texto, situacao) => {
      await abrir(fonteDaArea(todas, [marcaSemRetorno]), tema);
      const link = screen
        .getAllByRole('link')
        .find((candidato) => candidato.props.href.params.id === id)!;
      expect(link.props.accessibilityLabel).toBe(nome);
      expect(link.props['aria-describedby']).toBeUndefined();
      // getByText ignora o que está escondido do leitor de tela (aria-hidden).
      expect(within(link).getByText(texto)).toBeTruthy();
      if (situacao) expect(within(link).getByText(situacao)).toBeTruthy();
    },
  );

  it('cartão abre o registro com a origem da área', async () => {
    await abrir(fonteDaArea(todas, [marcaSemRetorno]), tema);
    const link = screen.getAllByRole('link')[0]!;
    expect(link.props.href).toEqual({
      pathname: '/registro',
      params: { id: 'ag-1', origem: '/escolhas-e-retornos' },
    });
    expect(screen.getByText('Escolha · 10 de novembro, 09h00')).toBeTruthy();
    expect(screen.getByText('Prazo: 17 de novembro')).toBeTruthy();
    expect(screen.getByText('Retorno em 28 de novembro')).toBeTruthy();
    expect(screen.getByText('Pedido de retorno apagado')).toBeTruthy();
  });

  it('"Responder" só em Aguardando, fora do link, e leva ao retorno', async () => {
    await abrir(fonteDaArea(todas, [marcaSemRetorno]), tema);
    const botoes = screen.getAllByRole('button', { name: 'Responder' });
    expect(botoes).toHaveLength(2);
    expect(screen.queryAllByRole('link', { name: /Responder/ })).toHaveLength(
      0,
    );
    await fireEvent.press(botoes[0]!);
    expect(mockRoteador.push).toHaveBeenCalledWith({
      pathname: '/registro/retorno',
      params: { id: aguardandoMaisPerto.registro.id },
    });
  });

  it('com retorno: o retorno abre o próprio registro e a linha é decorativa', async () => {
    await abrir(fonteDaArea(todas, [marcaSemRetorno]), tema);
    const retorno = screen.getByRole('link', { name: /Retorno da recente/ });
    expect(retorno.props.href).toEqual({
      pathname: '/registro',
      params: { id: 'rt-2', origem: '/escolhas-e-retornos' },
    });
    const linhas: unknown[] = [];
    const percorrer = (no: unknown) => {
      if (!no || typeof no !== 'object') return;
      const noTipado = no as {
        props?: { style?: unknown };
        children?: unknown[];
      };
      const estilo = StyleSheet.flatten(noTipado.props?.style as never) as
        { width?: number; backgroundColor?: string } | undefined;
      if (
        estilo?.width === 2 &&
        estilo.backgroundColor === cores[tema].linhaDeLigacao
      )
        linhas.push(no);
      noTipado.children?.forEach(percorrer);
    };
    percorrer(screen.toJSON());
    // Duas escolhas com retorno: duas linhas de 2 px, nas cores do LEIAME.
    expect(linhas).toHaveLength(2);
    expect(cores.claro.linhaDeLigacao).not.toBe(cores.escuro.linhaDeLigacao);
  });

  it('o retorno não tem linha de situação nem "Responder"', async () => {
    await abrir(fonteDaArea(todas, [marcaSemRetorno]), tema);
    const retorno = screen
      .getAllByRole('link')
      .find((candidato) => candidato.props.href.params.id === 'rt-2')!;
    expect(retorno.props.accessibilityLabel).toBe(
      'Retorno · 16 de novembro, 09h00. Retorno da recente.',
    );
    expect(within(retorno).queryByText(/Prazo|Retorno em/)).toBeNull();
    expect(
      within(retorno.parent!.parent!).queryByRole('button', {
        name: 'Responder',
      }),
    ).toBeNull();
  });
});

describe('nomeDoLink', () => {
  it.each([
    ['vazio', '', 'Nenhuma anotação feita no registro.'],
    ['só com espaços', '   ', 'Nenhuma anotação feita no registro.'],
    ['sem pontuação', 'Decidi caminhar', 'Decidi caminhar.'],
    ['com ponto', 'Decidi caminhar.', 'Decidi caminhar.'],
    ['com exclamação', 'Decidi caminhar!', 'Decidi caminhar!'],
    ['com interrogação', 'Decidi caminhar?', 'Decidi caminhar?'],
    ['com reticências', 'Decidi caminhar…', 'Decidi caminhar…'],
    ['com ponto e espaço no fim', 'Decidi caminhar. ', 'Decidi caminhar.'],
  ])('texto %s', (_caso, texto, trecho) => {
    const { registro: escolha } = registro({
      id: 'escolha',
      tipo: 'escolha',
      texto,
      quando: [2026, 11, 10, 9, 0],
    });
    expect(nomeDoLink(escolha, undefined)).toBe(
      `Escolha · 10 de novembro, 09h00. ${trecho}`,
    );
    expect(nomeDoLink(escolha, { texto: 'Prazo: 17 de novembro' })).toBe(
      `Escolha · 10 de novembro, 09h00. ${trecho} Prazo: 17 de novembro.`,
    );
  });
});

describe('Seções que somem e área vazia', () => {
  it('seção sem escolhas não aparece', async () => {
    await abrir(fonteDaArea([semRetorno], [marcaSemRetorno]));
    expect(
      screen
        .getAllByRole('heading')
        .slice(1)
        .map((titulo) => titulo.props.children),
    ).toEqual(['Sem retorno']);
    expect(screen.queryByText('Antes do prazo')).toBeNull();
    expect(
      screen.queryByText('Aguardando preenchimento do retorno'),
    ).toBeNull();
    expect(screen.queryByText('Com retorno')).toBeNull();
  });

  it.each(['claro', 'escuro'] as const)(
    'área vazia, tema %s: os dois textos e nenhuma seção',
    async (tema) => {
      await abrir(fonteDaArea([]), tema);
      expect(
        screen.getByText('Nenhuma escolha registrada ainda.'),
      ).toBeTruthy();
      expect(
        screen.getByText(
          'Para registrar uma escolha, ligue “É uma escolha” no Novo registro e escolha o prazo do retorno.',
        ),
      ).toBeTruthy();
      expect(screen.getAllByRole('heading')).toHaveLength(1);
    },
  );

  it('vivências sozinhas também deixam a área vazia', async () => {
    await abrir(fonteDaArea([registro({ id: 'v' })]));
    expect(screen.getByText('Nenhuma escolha registrada ainda.')).toBeTruthy();
  });

  it('na falha da leitura, nada de lista, a mensagem aprovada e nenhum log', async () => {
    const espioes = (['log', 'warn', 'error'] as const).map((metodo) =>
      jest.spyOn(console, metodo).mockImplementation(() => {}),
    );
    await abrir({
      observarRegistros: (_ouvinte, aoFalhar) => {
        aoFalhar?.(new Error('texto do registro'));
        return () => {};
      },
      listarMarcas: async () => [],
    });
    expect(screen.queryByText('Nenhuma escolha registrada ainda.')).toBeNull();
    expect(screen.queryAllByRole('list')).toHaveLength(0);
    expect(
      screen.getByText(
        'Não foi possível carregar suas escolhas e retornos. Tente novamente.',
      ),
    ).toBeTruthy();
    espioes.forEach((espiao) => expect(espiao).not.toHaveBeenCalled());
  });

  it('não há campo de edição', async () => {
    await abrir(fonteDaArea(todas, [marcaSemRetorno]));
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
  });
});

describe('Marcas do pedido mudam com a área aberta', () => {
  it('ao ganhar o foco, a escolha passa de Aguardando para Sem retorno', async () => {
    // Só a tabela de marcas muda (`pedido_retorno`): `observarRegistros` não avisa.
    const marcas: MarcaDaEscolha[] = [];
    await abrir({
      observarRegistros: (ouvinte) => {
        ouvinte([aguardandoMaisPerto]);
        return () => {};
      },
      listarMarcas: async () => marcas,
    });
    expect(
      screen.getAllByRole('heading').map((titulo) => titulo.props.children),
    ).toEqual(['Escolhas e retornos', 'Aguardando preenchimento do retorno']);
    expect(screen.getByText('Prazo: 17 de novembro')).toBeTruthy();
    // A pessoa apagou o pedido na escolha aberta e voltou à área.
    marcas.push({
      escolha_id: aguardandoMaisPerto.registro.id,
      agora_nao: false,
      pedido_apagado: true,
    });
    await act(async () => {
      for (const cb of [...mockFocos]) cb();
    });
    await waitFor(() =>
      expect(
        screen.getAllByRole('heading').map((titulo) => titulo.props.children),
      ).toEqual(['Escolhas e retornos', 'Sem retorno']),
    );
    expect(screen.getByText('Pedido de retorno apagado')).toBeTruthy();
    expect(screen.queryByText('Prazo: 17 de novembro')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Responder' })).toBeNull();
  });
});

// RD-08 (#284): a posição e as linhas são as da Lista do diário (testadas lá);
// aqui, que a área as usa com a rota dela.
describe('lista virtualizada', () => {
  const muitas = Array.from({ length: 300 }, (_vazio, indice) =>
    registro({
      id: `escolha-${indice}`,
      tipo: 'escolha',
      texto: `Escolha fictícia ${indice}.`,
      prazo_retorno: '7_dias',
      quando: [2026, 11, 20, 9, indice % 60],
    }),
  );
  let rolarPara: jest.SpyInstance;
  beforeEach(() => {
    rolarPara = jest
      .spyOn(ReactNative.FlatList.prototype, 'scrollToOffset')
      .mockImplementation(() => {});
  });
  afterEach(() => guardarPosicaoDaLista('/escolhas-e-retornos', 0));

  it('com 300 escolhas, só as primeiras são desenhadas', async () => {
    await abrir(fonteDaArea(muitas));
    expect(screen.getAllByRole('link').length).toBeLessThanOrEqual(24);
    expect(rolarPara).not.toHaveBeenCalled();
  });

  it('ao voltar, vai à posição em que a pessoa estava, com as linhas que levam até lá', async () => {
    guardarPosicaoDaLista('/escolhas-e-retornos', 3000);
    await abrir(fonteDaArea(muitas));
    expect(rolarPara).toHaveBeenCalledWith({ offset: 3000, animated: false });
    // Mesmo se todos os cartões tivessem a altura mínima, chegariam à posição.
    expect(screen.getAllByRole('link').length).toBeGreaterThan(3000 / 100);
  });
});
