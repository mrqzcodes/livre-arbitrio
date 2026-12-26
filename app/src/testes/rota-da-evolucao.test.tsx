import { act, fireEvent } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';

let mockLargura = 390;
const mockOuvintes = new Set<() => void>();
jest.mock('../ui/largura-da-janela', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { useSyncExternalStore } = require('react');
  return {
    useLarguraDaJanela: () =>
      useSyncExternalStore(
        (ouvinte: () => void) => {
          mockOuvintes.add(ouvinte);
          return () => mockOuvintes.delete(ouvinte);
        },
        () => mockLargura,
      ),
  };
});
const mudarLargura = (largura: number) =>
  act(async () => {
    mockLargura = largura;
    mockOuvintes.forEach((ouvinte) => ouvinte());
  });
afterEach(() => {
  mockLargura = 390;
});

// O diário sem registros: a leitura termina e a Evolução desenha o período vazio.
jest.mock('../dados/repositorio-do-app', () => ({
  repositorioDoApp: {
    observarRegistros: (aoReceber: (registros: never[]) => void) => {
      aoReceber([]);
      return () => {};
    },
  },
}));

// Evolução virou área com endereço próprio (redesenho, N2).
describe('rota da Evolução', () => {
  it('abre com o título e o conteúdo próprios da área', async () => {
    await renderRouter('./src/app', { initialUrl: '/evolucao' });
    expect(screen).toHavePathname('/evolucao');
    expect(
      await screen.findByRole('heading', { name: 'Peso por período' }),
    ).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Evolução' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Semana' })).toBeTruthy();
    expect(screen.getByRole('switch', { name: 'Só escolhas' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Meu diário' })).toBeNull();
  });

  it('o endereço antigo, de quando era aba do diário, leva ao novo', async () => {
    await renderRouter('./src/app', { initialUrl: '/meu-diario/evolucao' });
    expect(
      await screen.findByRole('heading', { name: 'Peso por período' }),
    ).toBeTruthy();
    expect(screen).toHavePathname('/evolucao');
  });

  it('girar um tablet que cruza 960 px mantém o período e o filtro escolhidos', async () => {
    mockLargura = 768;
    await renderRouter('./src/app', { initialUrl: '/evolucao' });
    await fireEvent.press(await screen.findByRole('radio', { name: 'Mês' }));
    await fireEvent.press(screen.getByRole('switch', { name: 'Só escolhas' }));
    for (const largura of [1024, 768]) {
      await mudarLargura(largura);
      expect(screen.queryByLabelText('Menu') === null).toBe(largura < 960);
      expect(screen.getByRole('radio', { name: 'Mês' })).toBeChecked();
      expect(screen.getByRole('switch', { name: 'Só escolhas' })).toBeChecked();
    }
  });
});
