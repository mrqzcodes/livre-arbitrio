import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { cores, type NomeDoTema } from '../../../ui/tokens';
import { registroEm } from '../../diario/testes/fixtures';
import {
  definirAvisoDeApagado,
  limparAvisoDeApagado,
} from '../../diario/aviso-de-apagado';
import { celulasDoMes, mesVizinho, rotuloDoMes } from '../mes';
import { TelaDoDiario } from '../../diario/tela-do-diario';

let mockCelular = true;
jest.mock('../../../ui/layout', () => ({
  ...jest.requireActual('../../../ui/layout'),
  useLayoutDeCelular: () => mockCelular,
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }),
  Link: ({ children, href }: { children: never; href: unknown }) =>
    jest.requireActual('react').cloneElement(children, { href }),
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

const mockAbrir = jest.fn();
let mockAoEscolher: (dia: string) => void = () => {};
jest.mock('../escolher-data', () => ({
  useSeletorDeData: (
    _botao: unknown,
    _diaMaximo: string,
    _nome: string,
    aoEscolher: (dia: string) => void,
  ) => {
    mockAoEscolher = aoEscolher;
    return mockAbrir;
  },
}));

const dataDeHoje20 = new Date(2026, 10, 20, 12, 0);

function fonteCom(registros: RegistroCompleto[]): FonteDeRegistros {
  return {
    observarRegistros: (ouvinte) => {
      ouvinte(registros);
      return () => {};
    },
  };
}

async function montar(
  registros: RegistroCompleto[],
  tema: NomeDoTema = 'claro',
  largura = 390,
  dataDeHoje = dataDeHoje20,
) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(tema === 'claro' ? 'light' : 'dark');
  jest
    .spyOn(ReactNative, 'useWindowDimensions')
    .mockReturnValue({ width: largura, height: 800, scale: 1, fontScale: 1 });
  await render(
    <ProvedorDeTema>
      <TelaDoDiario
        vista="calendario"
        origem="/meu-diario/calendario"
        fonte={fonteCom(registros)}
        hoje={dataDeHoje}
      />
    </ProvedorDeTema>,
  );
}

afterEach(() => {
  jest.restoreAllMocks();
  limparAvisoDeApagado();
});

const registrosDoDia20 = [
  registroEm(2026, 11, 20, 9, 20, {
    id: 'a',
    texto: 'Fiz uma pausa para caminhar.',
    peso_final: 85,
  }),
];

describe('grade do mês', () => {
  it('começa no domingo: novembro de 2026 abre num domingo', () => {
    expect(celulasDoMes({ ano: 2026, mes: 11 }).indexOf(1)).toBe(0);
    expect(celulasDoMes({ ano: 2026, mes: 12 }).indexOf(1)).toBe(2);
    expect(mesVizinho({ ano: 2026, mes: 12 }, 1)).toEqual({
      ano: 2027,
      mes: 1,
    });
    expect(mesVizinho({ ano: 2026, mes: 1 }, -1)).toEqual({
      ano: 2025,
      mes: 12,
    });
    expect(rotuloDoMes({ ano: 2026, mes: 11 })).toBe('Novembro de 2026');
  });

  it('mostra o mês, o dia marcado com nome acessível e o dia de hoje selecionado', async () => {
    await montar(registrosDoDia20);
    expect(screen.getByText('Novembro de 2026')).toBeTruthy();
    const botao = screen.getByRole('button', {
      name: '20 de novembro: Leve 85%, Pesado 15%',
    });
    expect(botao.props['aria-pressed']).toBe(true);
    expect(screen.getByRole('button', { name: '19 de novembro' })).toBeTruthy();
  });

  it('trocar de mês deixa todos os dias sem seleção e sem detalhe, inclusive ao voltar ao mês atual', async () => {
    await montar(registrosDoDia20);
    const selecionados = () =>
      screen
        .getAllByRole('button')
        .filter((botao) => botao.props['aria-pressed'] === true);
    expect(selecionados()).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));
    expect(screen.getByText('Outubro de 2026')).toBeTruthy();
    expect(selecionados()).toHaveLength(0);
    expect(screen.queryByText('Hoje, 20 de novembro')).toBeNull();
    expect(screen.queryByText('Nenhum registro neste dia.')).toBeNull();
    expect(screen.queryByText('Peso do dia')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Próximo mês' }));
    expect(screen.getByText('Novembro de 2026')).toBeTruthy();
    expect(selecionados()).toHaveLength(0);
    expect(screen.queryByText('Hoje, 20 de novembro')).toBeNull();
  });

  it('selecionar um dia depois de trocar de mês mostra o detalhe dele', async () => {
    await montar(registrosDoDia20);
    await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));
    await fireEvent.press(screen.getByRole('button', { name: '1 de outubro' }));
    expect(screen.getByText('1 de outubro')).toBeTruthy();
    expect(screen.getByText('Nenhum registro neste dia.')).toBeTruthy();
  });

  it('"Próximo mês" fica desabilitada no mês atual e habilitada em mês passado', async () => {
    await montar(registrosDoDia20);
    const botaoProximoMes = () =>
      screen.getByRole('button', { name: 'Próximo mês' });
    expect(botaoProximoMes()).toBeDisabled();
    await fireEvent.press(botaoProximoMes());
    expect(screen.getByText('Novembro de 2026')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));
    expect(botaoProximoMes()).toBeEnabled();
  });

  it('dia futuro fica desabilitado, não muda a seleção; hoje segue selecionável', async () => {
    await montar(registrosDoDia20);
    const futuro = screen.getByRole('button', { name: '21 de novembro' });
    expect(futuro).toBeDisabled();
    await fireEvent.press(futuro);
    expect(screen.getByText('Hoje, 20 de novembro')).toBeTruthy();
    await fireEvent.press(
      screen.getByRole('button', { name: '19 de novembro' }),
    );
    await fireEvent.press(
      screen.getByRole('button', { name: /^20 de novembro/ }),
    );
    expect(screen.getByText('Hoje, 20 de novembro')).toBeTruthy();
  });

  it('virada de ano: em janeiro volta a dezembro; em dezembro não avança', async () => {
    await montar([], 'claro', 390, new Date(2027, 0, 10, 12, 0));
    await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));
    expect(screen.getByText('Dezembro de 2026')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Próximo mês' }));
    expect(screen.getByText('Janeiro de 2027')).toBeTruthy();
    await screen.unmount();
    await montar([], 'claro', 390, new Date(2026, 11, 15, 12, 0));
    expect(screen.getByRole('button', { name: 'Próximo mês' })).toBeDisabled();
  });
});

describe('detalhe do dia', () => {
  it('mostra o rótulo do dia, o peso, a emoção predominante e o registro com link só com id e origem', async () => {
    await montar(registrosDoDia20);
    expect(screen.getByText('Hoje, 20 de novembro')).toBeTruthy();
    expect(screen.getByText('Peso do dia')).toBeTruthy();
    expect(
      screen.getAllByRole('img', { name: 'Leve 85%' }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText('Emoção predominante')).toBeTruthy();
    expect(screen.getAllByText('Calma').length).toBeGreaterThan(0);
    const linkDoRegistro = screen
      .getAllByRole('link')
      .find((link) => link.props.href?.pathname === '/registro')!;
    expect(linkDoRegistro.props.href).toEqual({
      pathname: '/registro',
      params: { id: 'a', origem: '/meu-diario/calendario' },
    });
  });

  // Decisões do Eli de 24/12/2026 (#280): valem na linha do registro, aqui também.
  it('o registro 100% de um lado e a ligação do retorno aparecem, e o título do dia não se repete', async () => {
    await montar([
      registroEm(2026, 11, 2, 9, 0, { id: 'e', tipo: 'escolha' }),
      registroEm(2026, 11, 20, 18, 10, {
        id: 'r',
        tipo: 'retorno',
        escolha_id: 'e',
        texto: 'Deu certo.',
        peso_final: 0,
      }),
    ]);
    expect(
      screen.getByText('Retorno da escolha de 2 de novembro'),
    ).toBeTruthy();
    expect(screen.getByText('Descanso · Calma · 100% Pesado')).toBeTruthy();
    expect(screen.getAllByText('Hoje, 20 de novembro')).toHaveLength(1);
  });

  it('tocar noutro dia troca o detalhe; dia sem registros mostra o texto do D-08, sem peso', async () => {
    await montar(registrosDoDia20);
    await fireEvent.press(
      screen.getByRole('button', { name: '19 de novembro' }),
    );
    expect(screen.getByText('Ontem, 19 de novembro')).toBeTruthy();
    expect(screen.getByText('Nenhum registro neste dia.')).toBeTruthy();
    expect(screen.queryByText('Peso do dia')).toBeNull();
  });

  it('no celular o detalhe vem depois da grade; no computador ficam lado a lado', async () => {
    await montar(registrosDoDia20, 'claro', 390);
    expect(
      screen
        .getAllByText(/^(Novembro de 2026|Hoje, 20 de novembro)$/)
        .map((texto) => texto.children[0]),
    ).toEqual(['Novembro de 2026', 'Hoje, 20 de novembro']);
    expect(
      ReactNative.StyleSheet.flatten(
        screen.getByTestId('pagina-do-calendario').props.style,
      )?.flexDirection,
    ).toBeUndefined();
  });
});

describe('layout', () => {
  afterEach(() => {
    mockCelular = true;
  });

  it('no celular as colunas empilham; no computador ficam lado a lado', async () => {
    const pagina = () =>
      ReactNative.StyleSheet.flatten(
        screen.getByTestId('pagina-do-calendario').props.style,
      );
    await montar(registrosDoDia20);
    expect(pagina()?.flexDirection).toBeUndefined();
    await cleanup();
    mockCelular = false;
    await montar(registrosDoDia20);
    expect(pagina()?.flexDirection).toBe('row');
  });
});

describe('temas', () => {
  it.each(['claro', 'escuro'] as const)('desenha no tema %s', async (tema) => {
    await montar(registrosDoDia20, tema, 1200);
    expect(screen.getByText('Novembro de 2026')).toBeTruthy();
    expect(screen.getByText('Dias com registro')).toBeTruthy();
  });

  // Redesenho: fundo do protótipo e contorno do guia (p. 12).
  it.each(['claro', 'escuro'] as const)(
    'o dia escolhido tem fundo e contorno próprios no tema %s',
    async (tema) => {
      await montar(registrosDoDia20, tema);
      const estiloDoDia = (nome: string | RegExp) =>
        ReactNative.StyleSheet.flatten(
          (
            screen.getByRole('button', { name: nome })
              .children[0] as unknown as {
              props: { style: object };
            }
          ).props.style,
        ) as { backgroundColor?: string; borderColor?: string };
      expect(estiloDoDia(/^20 de novembro/)).toMatchObject({
        backgroundColor: cores[tema].navegacaoAtual,
        borderColor: cores[tema].anelDoDiaSelecionado,
      });
      expect(estiloDoDia('19 de novembro')).toMatchObject({
        borderColor: 'transparent',
      });
      expect(estiloDoDia('19 de novembro').backgroundColor).toBeUndefined();
    },
  );
});

describe('título do dia e aviso de apagado', () => {
  it('o primeiro dia do mês se escreve "1 de dezembro", nunca "1º"', async () => {
    await montar([], 'claro', 390, new Date(2026, 11, 15, 12, 0));
    await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Próximo mês' }));
    await fireEvent.press(
      screen.getByRole('button', { name: /^1 de dezembro/ }),
    );
    expect(screen.getByText('1 de dezembro')).toBeTruthy();
    expect(screen.queryByText(/1º/)).toBeNull();
  });

  it('mostra o aviso de apagado no topo e o tira ao sair da tela', async () => {
    definirAvisoDeApagado('Registro apagado.');
    await montar(registrosDoDia20);
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByText('Registro apagado.')).toBeTruthy();
    await screen.unmount();
    await montar(registrosDoDia20);
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('escolher a data (MD-05)', () => {
  const botaoDaData = (nome = 'Novembro de 2026') =>
    screen.getByRole('button', { name: nome });
  const selecionados = () =>
    screen
      .getAllByRole('button')
      .filter((botao) => botao.props['aria-pressed'] === true);

  beforeEach(() => mockAbrir.mockReset());

  it('abre com o dia aberto e, sem dia aberto, com valor vazio', async () => {
    await montar(registrosDoDia20);
    await fireEvent.press(botaoDaData());
    expect(mockAbrir).toHaveBeenLastCalledWith('2026-11-20');
    await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));
    await fireEvent.press(botaoDaData('Outubro de 2026'));
    expect(mockAbrir).toHaveBeenLastCalledWith('');
  });

  it('o texto do botão acompanha as setas', async () => {
    await montar(registrosDoDia20);
    await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));
    expect(botaoDaData('Outubro de 2026')).toBeTruthy();
  });

  it('troca de mês: vai ao dia escolhido e mostra o detalhe dele', async () => {
    await montar(registrosDoDia20);
    await act(async () => mockAoEscolher('2026-10-05'));
    expect(screen.getByText('Outubro de 2026')).toBeTruthy();
    expect(screen.getByText('5 de outubro')).toBeTruthy();
    expect(screen.getByText('Nenhum registro neste dia.')).toBeTruthy();
    expect(selecionados()).toHaveLength(1);
  });

  it('troca de ano', async () => {
    await montar(registrosDoDia20);
    await act(async () => mockAoEscolher('2025-03-10'));
    expect(screen.getByText('Março de 2025')).toBeTruthy();
    expect(selecionados()).toHaveLength(1);
  });

  it('cancelar (nenhum change) mantém o mês e o dia', async () => {
    await montar(registrosDoDia20);
    await fireEvent.press(botaoDaData());
    expect(screen.getByText('Novembro de 2026')).toBeTruthy();
    expect(selecionados()).toHaveLength(1);
    expect(screen.getByText('Peso do dia')).toBeTruthy();
  });
});

describe.each(['claro', 'escuro'] as const)(
  'dia sem registros no tema %s (D-08)',
  (tema) => {
    it.each([390, 1200])(
      'largura %i: sem peso, sem marcador na grade e com o texto aprovado',
      async (largura) => {
        await montar(registrosDoDia20, tema, largura);
        await fireEvent.press(
          screen.getByRole('button', { name: '19 de novembro' }),
        );
        expect(screen.getByText('Nenhum registro neste dia.')).toBeTruthy();
        expect(screen.queryByText('Peso do dia')).toBeNull();
        // Nome sem "Leve/Pesado" é o dia sem marcador na grade.
        expect(
          screen.getByRole('button', { name: '19 de novembro' }),
        ).toBeTruthy();
        expect(
          screen.queryByRole('button', { name: /^19 de novembro:/ }),
        ).toBeNull();
      },
    );
  },
);
