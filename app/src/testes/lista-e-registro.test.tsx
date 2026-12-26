import { act, fireEvent, within } from '@testing-library/react-native';
import { router as roteador } from 'expo-router';
import { renderRouter, screen } from 'expo-router/testing-library';
import type { RegistroCompleto } from '../dados/repositorio';
import { registro } from '../telas/registro-aberto/testes/fixtures';

// Lista e registro com as rotas de verdade (RD-09): largura, endereço e histórico.
// O que a coluna mostra está em src/telas/diario/testes/registro-ao-lado.web.test.tsx;
// movimento, foco e rolagem, em app/e2e/lista-e-registro.spec.mjs.
let mockGravados: RegistroCompleto[] = [];
const mockObservar = jest.fn(
  (ouvinte: (registros: RegistroCompleto[]) => void) => {
    ouvinte(mockGravados);
    return () => {};
  },
);
jest.mock('../dados/repositorio-do-app', () => ({
  repositorioDoApp: {
    observarRegistros: (ouvinte: never) => mockObservar(ouvinte),
    listarRegistros: async () => mockGravados,
    listarMarcas: async () => [],
    lerIdentificadorDoDiario: async () => null,
  },
}));

const mockLargura = jest.fn<number, []>();
jest.mock('../ui/largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura(),
}));

// As trocas de tela, na hora: o caminho delas é conferido no navegador.
jest.mock('../ui/movimento', () => ({
  ...jest.requireActual('../ui/movimento'),
  useMovimentoReduzido: () => true,
}));

jest.setTimeout(300000);

const idDe = (numero: number) => `0192f3a4-7b1c-7d2e-8f3a-00000000000${numero}`;
const vivencia = registro({ id: idDe(1), texto: 'Almocei com calma.' });
const escolha = registro({
  id: idDe(2),
  tipo: 'escolha',
  texto: 'Decidi caminhar.',
  quando: [2026, 11, 19, 9, 20],
});
const retorno = registro({
  id: idDe(3),
  tipo: 'retorno',
  escolha_id: idDe(2),
  texto: 'Caminhei.',
  quando: [2026, 11, 18, 9, 20],
});

beforeEach(() => {
  mockLargura.mockReturnValue(1280);
  mockGravados = [vivencia, escolha, retorno];
  mockObservar.mockClear();
});

const abrirEm = async (initialUrl: string) => {
  const tela = await renderRouter('./src/app', { initialUrl });
  await act(async () => {});
  return tela;
};
const lista = () => screen.queryByTestId('lista-do-diario');
const coluna = () => screen.queryByTestId('registro-ao-lado');
const titulo = (nome: string) => screen.queryByRole('heading', { name: nome });
const escolher = async (texto: string, dentro = lista()!) => {
  await fireEvent.press(within(dentro).getByText(texto));
  await act(async () => {});
};
const voltarNoHistorico = async () => {
  await act(async () => roteador.back());
  await act(async () => {});
};
const aoLado = () =>
  coluna() && within(coluna()!).getAllByRole('heading')[0]!.props.children;
const enderecoDe = ({ registro: { id } }: RegistroCompleto) => ({
  id,
  origem: '/meu-diario',
});

describe('três colunas, a partir de 1.200 px', () => {
  it('escolher vários e voltar pelo histórico: cada um tem endereço, e o diário é o mesmo', async () => {
    await abrirEm('/meu-diario');
    expect(aoLado()).toBe('Vivência');
    const listaDoComeco = lista();
    const leituras = mockObservar.mock.calls.length;

    await escolher('Decidi caminhar.');
    expect(screen).toHavePathname('/registro');
    expect(screen).toHaveSearchParams(enderecoDe(escolha));
    expect(aoLado()).toBe('Escolha');
    await escolher('Caminhei.');
    expect(screen).toHaveSearchParams(enderecoDe(retorno));
    expect(aoLado()).toBe('Retorno');

    await voltarNoHistorico();
    expect(screen).toHaveSearchParams(enderecoDe(escolha));
    expect(aoLado()).toBe('Escolha');
    await voltarNoHistorico();
    expect(screen).toHavePathname('/meu-diario');
    expect(aoLado()).toBe('Vivência');

    expect(lista()).toBe(listaDoComeco);
    expect(mockObservar).toHaveBeenCalledTimes(leituras);
  });

  it('tocar no registro que já está no endereço não navega de novo', async () => {
    const { getRouterState: rotas } = await abrirEm('/meu-diario');
    // Sem escolha, o primeiro está aberto ao lado, mas o endereço é o da lista.
    await escolher('Almocei com calma.');
    expect(screen).toHaveSearchParams(enderecoDe(vivencia));
    const antes = rotas();
    await escolher('Almocei com calma.');
    expect(rotas()).toBe(antes);
    expect(aoLado()).toBe('Vivência');
    await voltarNoHistorico();
    expect(screen).toHavePathname('/meu-diario');
  });

  it('o menu continua marcando Meu diário, e só ele', async () => {
    await abrirEm('/meu-diario');
    await escolher('Decidi caminhar.');
    const marcados = within(screen.getByLabelText('Menu'))
      .getAllByRole('link')
      .filter((link) => link.props['aria-current'] === 'page')
      .map((link) => within(link).getByText(/./).props.children);
    expect(marcados).toEqual(['Meu diário']);
  });

  it('o cartão ligado abre ao lado e também é um passo do histórico', async () => {
    await abrirEm('/meu-diario');
    await escolher('Caminhei.');
    await escolher('Decidi caminhar.', coluna()!);
    expect(aoLado()).toBe('Escolha');
    expect(screen).toHaveSearchParams({
      ...enderecoDe(escolha),
      via: idDe(3),
    });
    await voltarNoHistorico();
    expect(aoLado()).toBe('Retorno');
  });

  it('"Apagar registro" ao lado leva o registro de onde a pessoa veio', async () => {
    await abrirEm('/meu-diario');
    await escolher('Caminhei.');
    await escolher('Decidi caminhar.', coluna()!);
    await escolher('Apagar registro', coluna()!);
    expect(screen).toHavePathname('/registro/apagar');
    expect(screen).toHaveSearchParams({
      ...enderecoDe(escolha),
      via: idDe(3),
    });
  });

  it('o endereço do registro abre direto; o de um que não existe vira o da lista', async () => {
    await abrirEm(`/registro?id=${idDe(3)}&origem=/meu-diario`);
    expect(aoLado()).toBe('Retorno');
    expect(titulo('Meu diário')).not.toBeNull();

    await abrirEm(`/registro?id=${idDe(9)}&origem=/meu-diario`);
    expect(screen).toHavePathname('/meu-diario');
    expect(aoLado()).toBe('Vivência');
  });

  it.each(['/meu-diario/calendario', '/escolhas-e-retornos'])(
    'o registro aberto por %s continua em tela própria',
    async (origem) => {
      await abrirEm(`/registro?id=${idDe(2)}&origem=${origem}`);
      expect(lista()).toBeNull();
      expect(coluna()).toBeNull();
      expect(titulo('Escolha')).not.toBeNull();
      expect(screen.getByRole('button', { name: 'Voltar' })).toBeTruthy();
    },
  );

  it('no Calendário, a coluna não aparece', async () => {
    await abrirEm('/meu-diario/calendario');
    expect(titulo('Meu diário')).not.toBeNull();
    expect(coluna()).toBeNull();
  });
});

describe('abaixo de 1.200 px', () => {
  it.each([390, 960, 1199])(
    'em %i px, o registro abre em tela própria, e "Voltar" devolve a lista',
    async (largura) => {
      mockLargura.mockReturnValue(largura);
      await abrirEm('/meu-diario');
      expect(coluna()).toBeNull();
      await escolher('Decidi caminhar.');
      expect(titulo('Escolha')).not.toBeNull();
      expect(titulo('Meu diário')).toBeNull();
      expect(coluna()).toBeNull();
      await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
      await act(async () => {});
      expect(screen).toHavePathname('/meu-diario');
      expect(lista()).not.toBeNull();
    },
  );

  it('o cartão ligado é um passo do histórico: "Voltar" devolve o registro de antes', async () => {
    mockLargura.mockReturnValue(390);
    await abrirEm('/meu-diario');
    await escolher('Caminhei.');
    await fireEvent.press(screen.getByText('Decidi caminhar.'));
    await act(async () => {});
    expect(titulo('Escolha')).not.toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
    await act(async () => {});
    expect(screen).toHavePathname('/registro');
    expect(titulo('Retorno')).not.toBeNull();
  });
});
