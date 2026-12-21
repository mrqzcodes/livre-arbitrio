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
import type { NomeDoTema } from '../../../ui/tokens';
import { registroEm } from '../../diario/testes/fixtures';
import { escalaDeFonteDeUmaColuna, TelaEvolucao } from '../tela-evolucao';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {} }),
  usePathname: () => '/evolucao',
  Link: ({ children }: { children: unknown }) => children,
}));
const mockEscala = jest.fn(() => 1);
jest.mock('../../../ui/escala-da-fonte', () => ({
  useEscalaDaFonte: () => mockEscala(),
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

// Sexta-feira, 20/11/2026: semana de 15 a 21/11; semana anterior de 8 a 14/11;
// mês de novembro; mês anterior, outubro.
const dataDeHoje = new Date(2026, 10, 20, 12, 0);

function fonteFalsa() {
  const ouvintesDeRegistros = new Set<
    (registros: RegistroCompleto[]) => void
  >();
  const ouvintesDeFalha = new Set<(erro: unknown) => void>();
  const fonte: FonteDeRegistros = {
    observarRegistros: (aoReceber, aoFalhar) => {
      ouvintesDeRegistros.add(aoReceber);
      if (aoFalhar) ouvintesDeFalha.add(aoFalhar);
      return () => {
        ouvintesDeRegistros.delete(aoReceber);
        if (aoFalhar) ouvintesDeFalha.delete(aoFalhar);
      };
    },
  };
  return {
    fonte,
    emitir: (registros: RegistroCompleto[]) =>
      act(() => ouvintesDeRegistros.forEach((ouvinte) => ouvinte(registros))),
    falhar: () =>
      act(() =>
        ouvintesDeFalha.forEach((ouvinte) => ouvinte(new Error('falha'))),
      ),
  };
}

type Opcoes = { tema?: NomeDoTema; fontScale?: number };

async function montar(
  registros: RegistroCompleto[] | null,
  { tema = 'claro', fontScale = 1 }: Opcoes = {},
) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(tema === 'escuro' ? 'dark' : 'light');
  jest
    .spyOn(ReactNative, 'useWindowDimensions')
    .mockReturnValue({ width: 390, height: 800, scale: 1, fontScale });
  mockEscala.mockReturnValue(fontScale);
  const fonteDeTeste = fonteFalsa();
  await render(
    <ProvedorDeTema>
      <TelaEvolucao fonte={fonteDeTeste.fonte} hoje={dataDeHoje} />
    </ProvedorDeTema>,
  );
  if (registros) await fonteDeTeste.emitir(registros);
  return fonteDeTeste;
}

const lazer = [{ pilar: 'lazer', parte: 'lazer.descanso' }];
const registroComPeso = (
  dia: number,
  peso: number,
  extras: Parameters<typeof registroEm>[5] = {},
  mes = 11,
) => registroEm(2026, mes, dia, 10, 0, { peso_final: peso, ...extras });

const naSemana = registroComPeso(16, 80, {
  id: 'a',
  emocoes: ['calma'],
  pilares: lazer,
});
const outraNaSemana = registroComPeso(17, 40, {
  id: 'b',
  tipo: 'escolha',
  emocoes: ['calma'],
  pilares: lazer,
});
const naSemanaAnterior = registroComPeso(10, 50, { id: 'c', tipo: 'escolha' });

const registrosBase = [naSemana, outraNaSemana, naSemanaAnterior];

afterEach(() => jest.restoreAllMocks());

describe.each(['claro', 'escuro'] as const)('Evolução no tema %s', (tema) => {
  it('semana: destaque, diferença em pontos, barras e as quatro estatísticas', async () => {
    await montar(registrosBase, { tema });
    expect(screen.getByText('Peso por período')).toBeTruthy();
    expect(screen.getByText('60% Leve nesta semana')).toBeTruthy();
    expect(
      screen.getByText('10 pontos a mais que na semana anterior.'),
    ).toBeTruthy();
    expect(screen.getByText('Semana anterior')).toBeTruthy();
    expect(screen.getByText('Esta semana')).toBeTruthy();
    expect(screen.getByText('Leve 50%')).toBeTruthy();
    expect(screen.getByText('Pesado 50%')).toBeTruthy();
    expect(screen.getByText('Leve 60%')).toBeTruthy();
    expect(screen.getByText('Pesado 40%')).toBeTruthy();
    expect(screen.queryByText('Estatísticas')).toBeNull();
    expect(screen.getByLabelText('Estatísticas')).toBeTruthy();
    expect(screen.getByText('Registros')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByText('Escolhas')).toBeTruthy();
    expect(screen.getByText('1')).toBeTruthy();
    expect(screen.getByText('Emoção mais presente')).toBeTruthy();
    expect(screen.getByText('Calma')).toBeTruthy();
    expect(screen.getByText('Pilar mais presente')).toBeTruthy();
    expect(screen.getByText('Lazer')).toBeTruthy();
  });

  it('sem período anterior: frase do D-08 e barra tracejada com "Sem registros"', async () => {
    await montar([naSemana, outraNaSemana], { tema });
    expect(screen.getByText('60% Leve nesta semana')).toBeTruthy();
    expect(
      screen.getByText('Sem comparação: a semana anterior não tem registros.'),
    ).toBeTruthy();
    expect(screen.getByText('Sem registros')).toBeTruthy();
    expect(screen.queryByText(/pontos a mais/)).toBeNull();
  });

  it('período atual vazio: frase no lugar do título, sem barras; 0 e traço', async () => {
    await montar([naSemanaAnterior], { tema });
    expect(screen.getByText('Nenhum registro nesta semana.')).toBeTruthy();
    expect(screen.queryByText('Semana anterior')).toBeNull();
    expect(screen.queryByText('Esta semana')).toBeNull();
    expect(screen.getAllByText('0')).toHaveLength(2);
    expect(screen.getAllByText('—', { hidden: true })).toHaveLength(2);
  });
});

describe('Evolução: filtros', () => {
  it('Mês troca o período e os textos', async () => {
    await montar([...registrosBase, registroComPeso(20, 90, {}, 10)]);
    await fireEvent.press(screen.getByRole('radio', { name: 'Mês' }));
    expect(screen.getByText(/Leve neste mês/)).toBeTruthy();
    expect(screen.getByText(/no mês anterior/)).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Mês' })).toBeChecked();
  });

  it('mês anterior sem registros usa a frase do D-08', async () => {
    await montar(registrosBase);
    await fireEvent.press(screen.getByRole('radio', { name: 'Mês' }));
    expect(
      screen.getByText('Sem comparação: o mês anterior não tem registros.'),
    ).toBeTruthy();
  });

  it('mês atual vazio', async () => {
    await montar([registroComPeso(10, 50, {}, 10)]);
    await fireEvent.press(screen.getByRole('radio', { name: 'Mês' }));
    expect(screen.getByText('Nenhum registro neste mês.')).toBeTruthy();
  });

  it('Só escolhas: o retorno conta em Registros e no % Leve, mas não em Escolhas (R-05)', async () => {
    // Cenário da semana: vivência (80), escolha (40) e retorno (20).
    await montar([
      ...registrosBase,
      registroComPeso(18, 20, { id: 'd', tipo: 'retorno' }),
    ]);
    // Cada valor fica preso ao rótulo dele, dentro do mesmo item.
    const valorDaEstatistica = (rotulo: string) =>
      within(screen.getByText(rotulo).parent!).getByText(/^\d+$/).props
        .children;
    expect(valorDaEstatistica('Registros')).toBe(3);
    expect(valorDaEstatistica('Escolhas')).toBe(1);
    const interruptor = screen.getByRole('switch', { name: 'Só escolhas' });
    expect(interruptor).not.toBeChecked();
    await fireEvent.press(interruptor);
    expect(screen.getByRole('switch', { name: 'Só escolhas' })).toBeChecked();
    // Escolha (40) e retorno (20): média 30.
    expect(screen.getByText('30% Leve nesta semana')).toBeTruthy();
    expect(valorDaEstatistica('Registros')).toBe(2);
    expect(valorDaEstatistica('Escolhas')).toBe(1);
  });

  it('o interruptor traz "Inclui os retornos." como descrição', async () => {
    await montar(registrosBase);
    expect(screen.getByText('Inclui os retornos.')).toBeTruthy();
    expect(
      screen.getByRole('switch', { name: 'Só escolhas' }).props
        .accessibilityHint,
    ).toBe('Inclui os retornos.');
  });
});

describe('Evolução: diferença em pontos', () => {
  // % Leve = peso médio do período; o período anterior fica em 50%.
  it.each([
    [80, '30 pontos a mais que na semana anterior.'],
    [40, '10 pontos a menos que na semana anterior.'],
    [51, '1 ponto a mais que na semana anterior.'],
    [49, '1 ponto a menos que na semana anterior.'],
    [50, 'Mesmo percentual Leve que na semana anterior.'],
  ])('semana: peso %i mostra "%s"', async (pesoAtual, frase) => {
    await montar([registroComPeso(16, pesoAtual), registroComPeso(10, 50)]);
    expect(screen.getByText(frase)).toBeTruthy();
  });

  it.each([
    [80, '30 pontos a mais que no mês anterior.'],
    [40, '10 pontos a menos que no mês anterior.'],
    [51, '1 ponto a mais que no mês anterior.'],
    [49, '1 ponto a menos que no mês anterior.'],
    [50, 'Mesmo percentual Leve que no mês anterior.'],
  ])('mês: peso %i mostra "%s"', async (pesoAtual, frase) => {
    await montar([
      registroComPeso(16, pesoAtual),
      registroComPeso(20, 50, {}, 10),
    ]);
    await fireEvent.press(screen.getByRole('radio', { name: 'Mês' }));
    expect(screen.getByText(frase)).toBeTruthy();
    expect(screen.getByText('Mês anterior')).toBeTruthy();
    expect(screen.getByText('Este mês')).toBeTruthy();
  });
});

describe('Evolução: estatísticas e estados', () => {
  it('uma coluna com a fonte ampliada, duas com a fonte normal', async () => {
    await montar(registrosBase);
    const itemComDuasColunas = screen.getByText('Registros').parent?.parent;
    expect(JSON.stringify(itemComDuasColunas?.props.style)).not.toContain(
      '100%',
    );
    await screen.unmount();
    await montar(registrosBase, { fontScale: escalaDeFonteDeUmaColuna + 0.5 });
    const itemEmUmaColuna = screen.getByText('Registros').parent?.parent;
    expect(JSON.stringify(itemEmUmaColuna?.props.style)).toContain('100%');
  });

  it('as estatísticas formam uma região nomeada, sem título visível', async () => {
    await montar(registrosBase);
    expect(screen.getByLabelText('Estatísticas').props.role).toBe('region');
  });

  it('carregando e falha: só o título da área, sem texto novo', async () => {
    const fonteDeTeste = await montar(null);
    expect(screen.queryByText('Peso por período')).toBeNull();
    // Área própria desde o redesenho (N2): o título é o dela, não o do diário.
    expect(screen.getByRole('heading', { name: 'Evolução' })).toBeTruthy();
    expect(screen.queryByText('Meu diário')).toBeNull();
    await fonteDeTeste.falhar();
    expect(screen.queryByText('Peso por período')).toBeNull();
    expect(screen.queryByLabelText('Estatísticas')).toBeNull();
  });

  it('sem registro nenhum: período vazio, sem erro', async () => {
    await montar([]);
    expect(screen.getByText('Nenhum registro nesta semana.')).toBeTruthy();
  });
});

describe.each(['claro', 'escuro'] as const)(
  'Evolução vazia no tema %s (D-08)',
  (tema) => {
    const mudarPara = async (nome: string) =>
      fireEvent.press(screen.getByRole('radio', { name: nome }));
    const ligarSoEscolhas = async () =>
      fireEvent.press(screen.getByRole('switch', { name: 'Só escolhas' }));
    const vivenciaNaSemanaAnterior = registroComPeso(10, 50, { id: 'v' });

    it('Mês, período anterior vazio: frase do mês e barra com "Sem registros"', async () => {
      await montar([naSemana, outraNaSemana], { tema });
      await mudarPara('Mês');
      expect(
        screen.getByText('Sem comparação: o mês anterior não tem registros.'),
      ).toBeTruthy();
      expect(screen.getByText('Sem registros')).toBeTruthy();
    });

    it('Mês, período atual vazio: frase no lugar do título, sem barras', async () => {
      await montar([registroComPeso(10, 50, {}, 10)], { tema });
      await mudarPara('Mês');
      expect(screen.getByText('Nenhum registro neste mês.')).toBeTruthy();
      expect(screen.queryByText('Mês anterior')).toBeNull();
      expect(screen.queryByText('Este mês')).toBeNull();
    });

    it('Só escolhas, período atual sem escolhas: frase da semana, sem barras', async () => {
      await montar([naSemana, naSemanaAnterior], { tema });
      await ligarSoEscolhas();
      expect(screen.getByText('Nenhum registro nesta semana.')).toBeTruthy();
      expect(screen.queryByText('Esta semana')).toBeNull();
    });

    it('Só escolhas, período anterior sem escolhas: frase "Sem comparação" da semana', async () => {
      await montar([outraNaSemana, vivenciaNaSemanaAnterior], { tema });
      await ligarSoEscolhas();
      expect(
        screen.getByText(
          'Sem comparação: a semana anterior não tem registros.',
        ),
      ).toBeTruthy();
      expect(screen.getByText('Sem registros')).toBeTruthy();
    });

    it('Só escolhas no mês, período atual sem escolhas: frase do mês', async () => {
      await montar([naSemana], { tema });
      await mudarPara('Mês');
      await ligarSoEscolhas();
      expect(screen.getByText('Nenhum registro neste mês.')).toBeTruthy();
    });
  },
);
