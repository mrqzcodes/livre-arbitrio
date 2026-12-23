import { act, fireEvent, within } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { apagarTodosOsRascunhos } from '../telas/registro/rascunhos';
import { duracao } from '../ui/tokens';

// Folha do registro (redesenho, F1), com as rotas de verdade: a área fica
// montada atrás, fora do leitor de tela; a folha só sai depois de descer; com
// "reduzir movimento", tudo na hora. O caminho da folha em si (distância,
// 520 e 360 ms, curva `folha`, a tela que encolhe e a barra que desce) é
// conferido no navegador, em app/e2e/folha-do-registro.spec.mjs.
jest.mock('../dados/repositorio-do-app', () => ({
  repositorioDoApp: {
    observarRegistros: (ouvinte: (registros: never[]) => void) => {
      ouvinte([]);
      return () => {};
    },
    lerIdentificadorDoDiario: async () => null,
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
  apagarTodosOsRascunhos();
});
afterEach(() => jest.useRealTimers());

const passar = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });
const folha = () => screen.queryByTestId('folha', { hidden: true });
const titulo = (nome: string, escondidos = false) =>
  screen.queryByRole('heading', { name: nome, hidden: escondidos });
const botao = (nome: string) => screen.getByRole('button', { name: nome });
const abrir = async () => {
  await fireEvent.press(botao('Novo registro'));
  await passar(duracao.folhaAbre + 50);
};
const anotacao = () => screen.getByLabelText('Anotação (opcional)');

describe('folha do registro no celular', () => {
  it('sobe por cima da área, que continua montada atrás com a barra, inertes', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/evolucao' });
    await abrir();
    expect(screen).toHavePathname('/novo-registro');
    expect(folha()).toHaveProp('role', 'dialog');
    expect(folha()).toHaveProp('aria-modal', true);
    expect(folha()).toHaveProp('aria-label', 'Novo registro');
    expect(titulo('Novo registro')).not.toBeNull();
    expect(titulo('Evolução')).toBeNull();
    expect(titulo('Evolução', true)).not.toBeNull();
    expect(screen.queryByLabelText('Áreas')).toBeNull();
    expect(screen.getByTestId('barra-inferior', { hidden: true })).toHaveProp(
      'inert',
      true,
    );
  });

  it('o X fecha a folha, que só sai depois de descer, e devolve a mesma área, com a barra', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/evolucao' });
    await abrir();
    await fireEvent.press(botao('Fechar'));
    expect(screen).toHavePathname('/evolucao');
    // Descendo, é só imagem.
    expect(folha()).toHaveProp('inert', true);
    expect(titulo('Novo registro')).toBeNull();
    expect(titulo('Evolução')).not.toBeNull();
    await passar(duracao.folhaFecha + 50);
    expect(folha()).toBeNull();
    expect(
      within(screen.getByLabelText('Áreas')).getByRole('link', {
        name: 'Evolução',
      }),
    ).toHaveProp('aria-current', 'page');
  });

  it('com "reduzir movimento", abre e fecha na hora', async () => {
    mockReduzido = true;
    await renderRouter(pastaDasRotas, { initialUrl: '/evolucao' });
    await fireEvent.press(botao('Novo registro'));
    expect(titulo('Novo registro')).not.toBeNull();
    await fireEvent.press(botao('Fechar'));
    expect(folha()).toBeNull();
    expect(titulo('Evolução')).not.toBeNull();
  });

  it('aberta pelo endereço, o X vai a Meu diário', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/novo-registro' });
    expect(titulo('Novo registro')).not.toBeNull();
    await fireEvent.press(botao('Fechar'));
    expect(screen).toHavePathname('/meu-diario');
  });

  it('o rascunho volta ao fechar e reabrir, no primeiro passo; Descartar o apaga', async () => {
    mockReduzido = true;
    await renderRouter(pastaDasRotas, { initialUrl: '/evolucao' });
    await abrir();
    expect(screen.queryByRole('button', { name: 'Descartar' })).toBeNull();
    await fireEvent.changeText(anotacao(), 'Caminhei.');
    await fireEvent.press(botao('Continuar'));
    await fireEvent.press(botao('Calma'));
    await fireEvent.press(botao('Voltar'));
    await fireEvent.press(botao('Fechar'));
    expect(folha()).toBeNull();

    await abrir();
    expect(anotacao()).toHaveProp('value', 'Caminhei.');
    await fireEvent.press(botao('Continuar'));
    expect(botao('Calma')).toHaveProp('aria-pressed', true);
    await fireEvent.press(botao('Voltar'));
    await fireEvent.press(botao('Descartar'));
    expect(folha()).toBeNull();
    expect(screen).toHavePathname('/evolucao');

    await abrir();
    expect(anotacao()).toHaveProp('value', '');
    await fireEvent.press(botao('Continuar'));
    expect(botao('Calma')).toHaveProp('aria-pressed', false);
  });
});

describe('folha do registro no computador', () => {
  it('abre ao lado do menu, que continua respondendo: não é um diálogo modal', async () => {
    mockLargura.mockReturnValue(1280);
    // No computador, o botão Novo registro fica em Meu diário.
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    await abrir();
    expect(folha()).not.toHaveProp('aria-modal', true);
    expect(titulo('Meu diário')).toBeNull();
    await fireEvent.press(
      screen.getByRole('link', { name: 'Escolhas e retornos' }),
    );
    expect(screen).toHavePathname('/escolhas-e-retornos');
    await passar(duracao.folhaFecha + 50);
    expect(folha()).toBeNull();
  });
});
