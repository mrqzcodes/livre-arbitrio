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
const terminarATroca = () =>
  act(async () => {
    jest.advanceTimersByTime(duracao.vista + 50);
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

  it('nas áreas de Mais a troca também anda, com Mais marcado', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/escolhas-e-retornos' });
    await tocar('Mais');
    expect(titulo('Escolhas e retornos', true)).not.toBeNull();
    await terminarATroca();
    await fireEvent.press(screen.getByRole('link', { name: 'Pilares' }));
    // Mais e Pilares ficam na mesma posição da barra: troca sem deslize.
    expect(titulo('Mais', true)).toBeNull();
    expect(titulo('Pilares')).not.toBeNull();
  });

  it('com "reduzir movimento", a área nova aparece na hora, sem a antiga', async () => {
    mockReduzido = true;
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    await tocar('Escolhas');
    expect(titulo('Escolhas e retornos')).not.toBeNull();
    expect(titulo('Meu diário', true)).toBeNull();
  });

  it('o Novo registro não desliza: a área sai na hora', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/evolucao' });
    await fireEvent.press(
      barra().getByRole('button', { name: 'Novo registro' }),
    );
    expect(titulo('Novo registro')).not.toBeNull();
    expect(titulo('Evolução', true)).toBeNull();
  });

  it('sair do Novo registro pela barra também não desliza', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/novo-registro' });
    await tocar('Escolhas');
    expect(titulo('Escolhas e retornos')).not.toBeNull();
    expect(titulo('Novo registro', true)).toBeNull();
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
