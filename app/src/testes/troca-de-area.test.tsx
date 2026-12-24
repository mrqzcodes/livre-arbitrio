import { act, fireEvent, within } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { duracao } from '../ui/tokens';

// Troca de área na barra (redesenho, tabela de movimento): a tela antiga fica
// montada só durante a troca, fora do leitor de tela; com "reduzir movimento",
// a nova aparece na hora. O deslize em si (sentido, 420 ms, curva `folha`, a
// barra parada e a marca) é conferido no navegador, em
// app/e2e/troca-de-area.spec.mjs.
jest.mock('../dados/repositorio-do-app', () => ({
  repositorioDoApp: {
    observarRegistros: (ouvinte: (registros: never[]) => void) => {
      ouvinte([]);
      return () => {};
    },
  },
}));

const mockLargura = jest.fn<number, []>();
jest.mock('../ui/largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura(),
}));

let mockReduzido = false;
jest.mock('../ui/movimento', () => ({
  ...jest.requireActual('../ui/movimento'),
  useMovimentoReduzido: () => mockReduzido,
}));

jest.setTimeout(300000);

const pastaDasRotas = './src/app';

beforeEach(() => {
  jest.useFakeTimers();
  mockLargura.mockReturnValue(390);
  mockReduzido = false;
});
afterEach(() => jest.useRealTimers());

const titulo = (nome: string, escondidos = false) =>
  screen.queryByRole('heading', { name: nome, hidden: escondidos });
const barra = () => within(screen.getByLabelText('Áreas'));
const tocar = (nome: string) =>
  fireEvent.press(barra().getByRole('link', { name: nome }));
const terminarATroca = (tempo: number = duracao.vista) =>
  act(async () => {
    jest.advanceTimersByTime(tempo + 50);
  });

describe('troca de área no celular', () => {
  it('a área antiga fica montada só durante a troca, fora do leitor de tela', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    await tocar('Evolução');
    expect(screen).toHavePathname('/evolucao');
    expect(titulo('Evolução')).not.toBeNull();
    expect(titulo('Meu diário')).toBeNull();
    expect(titulo('Meu diário', true)).not.toBeNull();
    await terminarATroca();
    expect(titulo('Meu diário', true)).toBeNull();
    expect(titulo('Evolução')).not.toBeNull();
  });

  it('nas áreas de Mais a troca também anda, e Pilares abre por cima de Mais', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/escolhas-e-retornos' });
    await tocar('Mais');
    expect(titulo('Escolhas e retornos', true)).not.toBeNull();
    await terminarATroca();
    await fireEvent.press(screen.getByRole('link', { name: 'Pilares' }));
    expect(titulo('Pilares')).not.toBeNull();
    // Mais recua atrás, fora do leitor de tela, e sai quando Pilares assenta.
    expect(titulo('Mais')).toBeNull();
    expect(titulo('Mais', true)).not.toBeNull();
    await terminarATroca(duracao.telaAbre);
    expect(titulo('Mais', true)).toBeNull();
    // A volta a Mais, pela barra: Pilares sai por onde entrou.
    await tocar('Mais');
    expect(titulo('Pilares', true)).not.toBeNull();
    await terminarATroca(duracao.telaVolta);
    expect(titulo('Pilares', true)).toBeNull();
    // As outras áreas de Mais ficam na mesma posição da barra: trocam na hora.
    await fireEvent.press(screen.getByRole('link', { name: 'Leituras' }));
    expect(titulo('Mais', true)).toBeNull();
    expect(titulo('Leituras')).not.toBeNull();
  });

  it('com "reduzir movimento", a área nova aparece na hora, sem a antiga', async () => {
    mockReduzido = true;
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    await tocar('Escolhas');
    expect(titulo('Escolhas e retornos')).not.toBeNull();
    expect(titulo('Meu diário', true)).toBeNull();
  });
});

describe.each([390, 1280])('Modo vitrine, largura %i', (largura) => {
  // O item da vitrine: em Mais, no celular, e no menu lateral, no computador.
  const abrir = async () => {
    await renderRouter(pastaDasRotas, {
      initialUrl: largura === 390 ? '/mais' : '/pilares',
    });
    await fireEvent.press(screen.getByRole('link', { name: 'Modo vitrine' }));
    expect(screen).toHavePathname('/modo-vitrine');
  };
  const daArea = largura === 390 ? 'Mais' : 'Pilares';
  const navegacao = largura === 390 ? 'Áreas' : 'Menu';
  beforeEach(() => mockLargura.mockReturnValue(largura));

  it('abre por cima da área, que fica atrás, com o menu, só durante a troca', async () => {
    await abrir();
    expect(titulo('Modo vitrine')).not.toBeNull();
    expect(titulo(daArea)).toBeNull();
    expect(titulo(daArea, true)).not.toBeNull();
    // Uma vitrine só: a área de trás continua sendo a de antes.
    expect(
      screen.getAllByRole('heading', { name: 'Modo vitrine', hidden: true }),
    ).toHaveLength(1);
    await terminarATroca(duracao.telaAbre);
    expect(titulo(daArea, true)).toBeNull();
    expect(screen.queryByLabelText(navegacao, { hidden: true })).toBeNull();
    // E a volta: a vitrine sai, e a área e o menu estão de novo na tela.
    await fireEvent.press(
      screen.getByRole('button', { name: 'Sair do modo vitrine' }),
    );
    expect(titulo(daArea)).not.toBeNull();
    expect(screen.queryByLabelText(navegacao)).not.toBeNull();
    expect(titulo('Modo vitrine')).toBeNull();
    expect(titulo('Modo vitrine', true)).not.toBeNull();
    await terminarATroca(duracao.telaVolta);
    expect(titulo('Modo vitrine', true)).toBeNull();
  });

  it('com "reduzir movimento", troca na hora nos dois sentidos', async () => {
    mockReduzido = true;
    await abrir();
    expect(titulo(daArea, true)).toBeNull();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Sair do modo vitrine' }),
    );
    expect(titulo('Modo vitrine', true)).toBeNull();
    expect(titulo(daArea)).not.toBeNull();
  });
});

describe('troca de área no computador', () => {
  it('troca na hora, como antes do redesenho', async () => {
    mockLargura.mockReturnValue(1280);
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    await fireEvent.press(screen.getByRole('link', { name: 'Evolução' }));
    expect(titulo('Evolução')).not.toBeNull();
    expect(titulo('Meu diário', true)).toBeNull();
  });
});
