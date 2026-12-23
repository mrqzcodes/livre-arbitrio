import * as ReactNative from 'react-native';
import { StyleSheet } from 'react-native';
import { fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { guardarAba } from '../ui/areas';
import {
  alvoMinimo,
  anelDeFoco,
  cores,
  estadoDeInteracao,
  navegacao,
  type NomeDoTema,
} from '../ui/tokens';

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

  // Barra inferior (redesenho, N1), nas medidas do protótipo.
  it('barra de 68 px com a linha no topo, no fundo da tela', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    const barra = screen.getByLabelText('Áreas');
    expect(estilo(barra)).toMatchObject({
      height: 68,
      borderTopWidth: 1,
      borderTopColor: cores[tema].linha,
      backgroundColor: cores[tema].fundo,
    });
  });

  it('itens com a altura da barra, rótulo de 13 px e a área atual em destaque', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/evolucao' });
    const atual = screen.getByRole('link', { name: 'Evolução' });
    const outro = screen.getByRole('link', { name: 'Diário' });
    for (const item of [atual, outro]) {
      expect(estilo(item).flex).toBe(1);
      expect(estilo(item).paddingTop).toBe(7);
    }
    const rotulo = (item: No) =>
      estilo(item.children[1] as No) as Record<string, unknown>;
    expect(rotulo(atual)).toMatchObject({
      fontSize: 13,
      color: cores[tema].texto,
      fontWeight: '600',
    });
    expect(rotulo(outro)).toMatchObject({
      fontSize: 13,
      color: cores[tema].textoDeApoio,
    });
    expect(rotulo(outro).fontWeight).toBeUndefined();
  });

  it('Novo registro é um círculo de 52 px na cor da ação principal', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    const novo = screen.getByRole('button', { name: 'Novo registro' });
    expect(estilo(novo)).toMatchObject({
      width: 52,
      height: 52,
      borderRadius: 999,
      backgroundColor: cores[tema].acaoPrincipal,
    });
    expect(estilo(novo.parent!).width).toBe(64);
  });

  it('item da barra e Novo registro: pressionado e com foco', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    const item = screen.getByRole('link', { name: 'Escolhas' });
    await fireEvent(item, 'pressIn');
    expect(estilo(item).opacity).toBe(estadoDeInteracao.opacidadePressionado);
    await fireEvent(item, 'pressOut');
    expect(estilo(item).opacity).toBeUndefined();
    await fireEvent(item, 'focus');
    expect(estilo(item)).toMatchObject({
      outlineWidth: anelDeFoco.espessura,
      outlineColor: cores[tema].anelDeFoco,
    });
    const novo = screen.getByRole('button', { name: 'Novo registro' });
    await fireEvent(novo, 'focus');
    // Sobre a cor da ação, o anel ganha o respiro na cor do fundo.
    expect(estilo(novo)).toMatchObject({
      outlineColor: cores[tema].anelDeFoco,
      boxShadow: `0 0 0 ${anelDeFoco.afastamento}px ${cores[tema].fundo}`,
    });
  });

  it('linhas de Mais: 60 px com a linha embaixo, pressionadas e com foco', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/mais' });
    const linha = screen.getByRole('link', { name: 'Leituras' });
    expect(estilo(linha)).toMatchObject({
      minHeight: 60,
      borderBottomWidth: 1,
      borderBottomColor: cores[tema].linha,
    });
    expect(estilo(linha).minHeight).toBeGreaterThanOrEqual(alvoMinimo);
    await fireEvent(linha, 'pressIn');
    expect(estilo(linha).opacity).toBe(estadoDeInteracao.opacidadePressionado);
    await fireEvent(linha, 'pressOut');
    await fireEvent(linha, 'focus');
    expect(estilo(linha).outlineColor).toBe(cores[tema].anelDeFoco);
  });

  // Redesenho: o trilho de Lista e Calendário no lugar das abas sublinhadas.
  it('Lista e Calendário: opções de 44 px sobre o trilho, com o indicador na escolhida', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    const grupo = await screen.findByLabelText('Ver registros por');
    expect(estilo(grupo).backgroundColor).toBe(cores[tema].painel);
    const lista = screen.getByRole('radio', { name: 'Lista' });
    const calendario = screen.getByRole('radio', { name: 'Calendário' });
    for (const opcao of [lista, calendario])
      expect(estilo(opcao).minHeight).toBeGreaterThanOrEqual(alvoMinimo);
    expect(
      estilo(screen.getByTestId('indicador-do-trilho', { hidden: true })),
    ).toMatchObject({ backgroundColor: cores[tema].selecionada });
    await fireEvent(calendario, 'pressIn');
    expect(estilo(calendario).opacity).toBe(
      estadoDeInteracao.opacidadePressionado,
    );
    await fireEvent(calendario, 'pressOut');
    await fireEvent(calendario, 'focus');
    expect(estilo(calendario)).toMatchObject({
      outlineWidth: anelDeFoco.espessura,
      outlineColor: cores[tema].anelDeFoco,
    });
  });
});
