import {
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import type { NomeDoTema } from '../../../ui/tokens';
import { registroEm } from '../../diario/testes/fixtures';
import { celulasDoMes, mesVizinho, rotuloDoMes } from '../mes';
import { TelaCalendario } from '../tela-calendario';

let mockCelular = true;
jest.mock('../../../ui/layout', () => ({
  ...jest.requireActual('../../../ui/layout'),
  useLayoutDeCelular: () => mockCelular,
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: () => '/meu-diario/calendario',
  Link: ({ children, href }: { children: never; href: unknown }) =>
    jest.requireActual('react').cloneElement(children, { href }),
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

const hoje = new Date(2026, 10, 20, 12, 0);

function fonteCom(registros: RegistroCompleto[]): FonteDeRegistros {
  return {
    observarRegistros: (o) => {
      o(registros);
      return () => {};
    },
  };
}

async function montar(
  registros: RegistroCompleto[],
  tema: NomeDoTema = 'claro',
  largura = 390,
) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(tema === 'claro' ? 'light' : 'dark');
  jest
    .spyOn(ReactNative, 'useWindowDimensions')
    .mockReturnValue({ width: largura, height: 800, scale: 1, fontScale: 1 });
  await render(
    <ProvedorDeTema>
      <TelaCalendario fonte={fonteCom(registros)} hoje={hoje} />
    </ProvedorDeTema>,
  );
}

afterEach(() => jest.restoreAllMocks());

const dia20 = [
  registroEm(2026, 11, 20, 9, 20, {
    id: 'a',
    texto: 'Fiz uma pausa para caminhar.',
    peso_final: 85,
  }),
];

describe('grade do mês', () => {
  it('começa no domingo: novembro de 2026 abre numa domingo', () => {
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
    await montar(dia20);
    expect(screen.getByText('Novembro de 2026')).toBeTruthy();
    const botao = screen.getByRole('button', {
      name: '20 de novembro: Leve 85%, Pesado 15%',
    });
    expect(botao.props['aria-pressed']).toBe(true);
    expect(screen.getByRole('button', { name: '19 de novembro' })).toBeTruthy();
  });

  it('as setas trocam o mês', async () => {
    await montar(dia20);
    await fireEvent.press(screen.getByRole('button', { name: 'Mês anterior' }));
    expect(screen.getByText('Outubro de 2026')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Próximo mês' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Próximo mês' }));
    expect(screen.getByText('Dezembro de 2026')).toBeTruthy();
  });
});

describe('detalhe do dia', () => {
  it('mostra o rótulo do dia, o peso, a emoção predominante e o registro com link só com id e origem', async () => {
    await montar(dia20);
    expect(screen.getByText('Hoje, 20 de novembro')).toBeTruthy();
    expect(screen.getByText('Peso do dia')).toBeTruthy();
    expect(
      screen.getAllByRole('img', { name: 'Leve 85%' }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText('Emoção predominante')).toBeTruthy();
    expect(screen.getAllByText('Calma').length).toBeGreaterThan(0);
    const link = screen
      .getAllByRole('link')
      .find((l) => l.props.href?.pathname === '/registro')!;
    expect(link.props.href).toEqual({
      pathname: '/registro',
      params: { id: 'a', origem: '/meu-diario/calendario' },
    });
  });

  it('tocar noutro dia troca o detalhe; dia sem registros mostra o texto do D-08, sem peso', async () => {
    await montar(dia20);
    await fireEvent.press(
      screen.getByRole('button', { name: '19 de novembro' }),
    );
    expect(screen.getByText('Ontem, 19 de novembro')).toBeTruthy();
    expect(screen.getByText('Nenhum registro neste dia.')).toBeTruthy();
    expect(screen.queryByText('Peso do dia')).toBeNull();
  });

  it('no celular o detalhe vem depois da grade; no computador ficam lado a lado', async () => {
    await montar(dia20, 'claro', 390);
    const textos = JSON.stringify(screen.toJSON());
    expect(textos.indexOf('Novembro de 2026')).toBeLessThan(
      textos.indexOf('Hoje, 20 de novembro'),
    );
    expect(
      ReactNative.StyleSheet.flatten(
        screen.getByTestId('pagina-do-calendario').props.style,
      ).flexDirection,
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
    await montar(dia20);
    expect(pagina().flexDirection).toBeUndefined();
    await cleanup();
    mockCelular = false;
    await montar(dia20);
    expect(pagina().flexDirection).toBe('row');
  });
});

describe('temas', () => {
  it.each(['claro', 'escuro'] as const)('desenha no tema %s', async (tema) => {
    await montar(dia20, tema, 1200);
    expect(screen.getByText('Novembro de 2026')).toBeTruthy();
    expect(screen.getByText('Dias com registro')).toBeTruthy();
  });
});
