import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import type { NomeDoTema } from '../../../ui/tokens';
import { registroEm } from '../../diario/testes/fixtures';
import { escalaDeFonteDeUmaColuna, TelaEvolucao } from '../tela-evolucao';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {} }),
  usePathname: () => '/meu-diario/evolucao',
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
const hoje = new Date(2026, 10, 20, 12, 0);

function fonteFalsa() {
  const ouvintes = new Set<(r: RegistroCompleto[]) => void>();
  const falhas = new Set<(e: unknown) => void>();
  const fonte: FonteDeRegistros = {
    observarRegistros: (o, f) => {
      ouvintes.add(o);
      if (f) falhas.add(f);
      return () => {
        ouvintes.delete(o);
        if (f) falhas.delete(f);
      };
    },
  };
  return {
    fonte,
    emitir: (r: RegistroCompleto[]) => act(() => ouvintes.forEach((o) => o(r))),
    falhar: () => act(() => falhas.forEach((f) => f(new Error('x')))),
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
  const f = fonteFalsa();
  await render(
    <ProvedorDeTema>
      <TelaEvolucao fonte={f.fonte} hoje={hoje} />
    </ProvedorDeTema>,
  );
  if (registros) await f.emitir(registros);
  return f;
}

const lazer = [{ pilar: 'lazer', parte: 'lazer.descanso' }];
const com = (
  dia: number,
  peso: number,
  extras: Parameters<typeof registroEm>[5] = {},
  mes = 11,
) => registroEm(2026, mes, dia, 10, 0, { peso_final: peso, ...extras });

const naSemana = com(16, 80, { id: 'a', emocoes: ['calma'], pilares: lazer });
const outraNaSemana = com(17, 40, {
  id: 'b',
  tipo: 'escolha',
  emocoes: ['calma'],
  pilares: lazer,
});
const naSemanaAnterior = com(10, 50, { id: 'c', tipo: 'escolha' });

const base = [naSemana, outraNaSemana, naSemanaAnterior];

afterEach(() => jest.restoreAllMocks());

describe.each(['claro', 'escuro'] as const)('Evolução no tema %s', (tema) => {
  it('semana: destaque, diferença em pontos, barras e as quatro estatísticas', async () => {
    await montar(base, { tema });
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
    expect(screen.getByText('Estatísticas')).toBeTruthy();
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
    await montar([...base, com(20, 90, {}, 10)]);
    await fireEvent.press(screen.getByRole('radio', { name: 'Mês' }));
    expect(screen.getByText(/Leve neste mês/)).toBeTruthy();
    expect(screen.getByText(/no mês anterior/)).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Mês' })).toBeChecked();
  });

  it('mês anterior sem registros usa a frase do D-08', async () => {
    await montar(base);
    await fireEvent.press(screen.getByRole('radio', { name: 'Mês' }));
    expect(
      screen.getByText('Sem comparação: o mês anterior não tem registros.'),
    ).toBeTruthy();
  });

  it('mês atual vazio', async () => {
    await montar([com(10, 50, {}, 10)]);
    await fireEvent.press(screen.getByRole('radio', { name: 'Mês' }));
    expect(screen.getByText('Nenhum registro neste mês.')).toBeTruthy();
  });

  it('Só escolhas mantém escolhas e retornos e tira as vivências', async () => {
    await montar([...base, com(18, 20, { id: 'd', tipo: 'retorno' })]);
    expect(screen.getByText('3')).toBeTruthy();
    const chave = screen.getByRole('switch', { name: 'Só escolhas' });
    expect(chave).not.toBeChecked();
    await fireEvent.press(chave);
    expect(screen.getByRole('switch', { name: 'Só escolhas' })).toBeChecked();
    // Escolha (40) e retorno (20): média 30.
    expect(screen.getByText('30% Leve nesta semana')).toBeTruthy();
    expect(screen.getByText('Escolhas').parent?.parent).toBeTruthy();
    expect(screen.queryByText('3')).toBeNull();
  });

  it('o interruptor traz "Inclui os retornos." como descrição', async () => {
    await montar(base);
    expect(screen.getByText('Inclui os retornos.')).toBeTruthy();
    expect(
      screen.getByRole('switch', { name: 'Só escolhas' }).props
        .accessibilityHint,
    ).toBe('Inclui os retornos.');
  });
});

describe('Evolução: estatísticas e estados', () => {
  it('uma coluna com a fonte ampliada, duas com a fonte normal', async () => {
    await montar(base);
    const item = screen.getByText('Registros').parent?.parent;
    expect(JSON.stringify(item?.props.style)).not.toContain('100%');
    await screen.unmount();
    await montar(base, { fontScale: escalaDeFonteDeUmaColuna + 0.5 });
    const ampliado = screen.getByText('Registros').parent?.parent;
    expect(JSON.stringify(ampliado?.props.style)).toContain('100%');
  });

  it('as estatísticas formam uma região nomeada pelo título', async () => {
    await montar(base);
    expect(screen.getByLabelText('Estatísticas').props.role).toBe('region');
  });

  it('carregando e falha: só o cabeçalho, sem texto novo', async () => {
    const f = await montar(null);
    expect(screen.queryByText('Peso por período')).toBeNull();
    expect(screen.getByText('Meu diário')).toBeTruthy();
    await f.falhar();
    expect(screen.queryByText('Peso por período')).toBeNull();
    expect(screen.queryByText('Estatísticas')).toBeNull();
  });

  it('sem registro nenhum: período vazio, sem erro', async () => {
    await montar([]);
    expect(screen.getByText('Nenhum registro nesta semana.')).toBeTruthy();
  });
});
