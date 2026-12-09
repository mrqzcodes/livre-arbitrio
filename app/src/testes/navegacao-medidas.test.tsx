import * as ReactNative from 'react-native';
import { StyleSheet } from 'react-native';
import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { guardarAba } from '../ui/areas';
import { alvoMinimo, cores, navegacao, type NomeDoTema } from '../ui/tokens';

// Medidas da VF-07 (#164), conferidas nas pranchas D-01 e D-05 (ver o PR). Os
// testes leem os estilos renderizados; voltar ao desenho antigo os derruba.

jest.mock('../dados/repositorio-do-app', () => ({
  repositorioDoApp: {
    observarRegistros: (ouvinte: (registros: never[]) => void) => {
      let ativo = true;
      void Promise.resolve().then(() => ativo && ouvinte([]));
      return () => {
        ativo = false;
      };
    },
  },
}));

jest.setTimeout(300000);

const pastaDasRotas = './src/app';

const mockLargura = jest.fn<number, []>();
jest.mock('../ui/largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura(),
}));

const temas: NomeDoTema[] = ['claro', 'escuro'];

function noTema(nome: NomeDoTema) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(nome === 'escuro' ? 'dark' : 'light');
}

type No = ReturnType<typeof screen.getByRole>;

function estilo(no: No) {
  return StyleSheet.flatten(no.props.style) ?? {};
}

// Sobe pela árvore até o primeiro ancestral que define a propriedade.
function ancestralCom(no: No, propriedade: string): No {
  let atual: No | null = no.parent;
  while (atual) {
    if (estilo(atual)[propriedade as 'paddingTop'] !== undefined) return atual;
    atual = atual.parent;
  }
  throw new Error(`sem ancestral com ${propriedade}`);
}

beforeEach(() => guardarAba('/meu-diario'));
afterEach(() => jest.restoreAllMocks());

describe.each(temas)('menu lateral no computador, tema %s', (tema) => {
  beforeEach(() => {
    mockLargura.mockReturnValue(1280);
    noTema(tema);
  });

  it('espaços verticais da D-01: 26 até a logo, 20 até a divisória, 16 até o item, 24 no fim', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/leituras' });
    const caixaDaLogo = ancestralCom(
      screen.getByRole('img', { name: 'Livre Arbítrio' }),
      'paddingTop',
    );
    expect(estilo(caixaDaLogo).paddingTop).toBe(26);
    expect(estilo(caixaDaLogo).paddingBottom).toBe(20);
    const divisoria = caixaDaLogo.parent!.children[1] as No;
    expect(estilo(divisoria)).toMatchObject({
      height: 1,
      marginBottom: 16,
      backgroundColor: cores[tema].linha,
    });
    let rolagem: No | null = caixaDaLogo.parent;
    while (rolagem && !rolagem.props.contentContainerStyle) {
      rolagem = rolagem.parent;
    }
    const conteudo = StyleSheet.flatten(rolagem!.props.contentContainerStyle);
    expect(conteudo.paddingBottom).toBe(24);
    expect(conteudo.paddingHorizontal).toBe(navegacao.margemDoMenu);
  });

  it('item de 48 px com 4 px entre eles e a linha lateral', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/leituras' });
    for (const nome of ['Meu diário', 'Pilares', 'Privacidade e dados']) {
      const item = estilo(screen.getByRole('link', { name: nome }));
      expect(item.minHeight).toBe(48);
      expect(item.minHeight).toBeGreaterThanOrEqual(alvoMinimo);
    }
    const grupo = screen.getByRole('link', { name: 'Leituras' }).parent!
      .parent!;
    expect(estilo(grupo).gap).toBe(4);
    const lateral = ancestralCom(
      screen.getByLabelText('Menu'),
      'borderRightWidth',
    );
    expect(estilo(lateral)).toMatchObject({
      borderRightWidth: 1,
      borderRightColor: cores[tema].linha,
    });
  });

  it('item ativo com o fundo de navegação atual', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/leituras' });
    expect(
      estilo(screen.getByRole('link', { name: 'Leituras' })).backgroundColor,
    ).toBe(cores[tema].navegacaoAtual);
    expect(
      estilo(screen.getByRole('link', { name: 'Pilares' })).backgroundColor,
    ).toBeUndefined();
  });
});

describe.each(temas)('celular, tema %s', (tema) => {
  beforeEach(() => {
    mockLargura.mockReturnValue(390);
    noTema(tema);
  });

  it('botão do menu a 18 px da borda, com alvo de 44 x 44', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    const botao = screen.getByRole('button', { name: 'Abrir menu' });
    expect(estilo(botao)).toMatchObject({ width: 44, height: 44 });
    const cabecalho = estilo(botao.parent!);
    // Ícone de 24 centrado no alvo de 44: 10 px de cada lado.
    const iconeAteABorda =
      Number(cabecalho.paddingRight) + (44 - navegacao.tamanhoDoIcone) / 2;
    expect(iconeAteABorda).toBe(18);
    expect(cabecalho.paddingLeft).toBe(16);
  });

  it('item do menu aberto continua com 52 px', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir menu' }));
    expect(
      estilo(screen.getByRole('link', { name: 'Leituras' })).minHeight,
    ).toBe(52);
    expect(
      estilo(screen.getByRole('link', { name: 'Pilares' })).backgroundColor,
    ).toBe(cores[tema].navegacaoAtual);
  });

  it('abas com 15 px por lado (cerca de 30 px entre os textos) e alvo de 44', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    const abas = screen.getByLabelText('Meu diário');
    expect(estilo(abas)).toMatchObject({
      paddingHorizontal: 16,
      flexWrap: 'wrap',
    });
    const aba = estilo(screen.getByRole('link', { name: 'Calendário' }));
    expect(aba.paddingHorizontal).toBe(15);
    expect(Number(aba.paddingHorizontal) * 2).toBeGreaterThanOrEqual(27);
    expect(Number(aba.paddingHorizontal) * 2).toBeLessThanOrEqual(31);
    expect(aba.minHeight).toBeGreaterThanOrEqual(alvoMinimo);
    const atual = estilo(screen.getByRole('link', { name: 'Linha do tempo' }));
    expect(atual.borderBottomColor).toBe(cores[tema].selecionada);
  });
});
