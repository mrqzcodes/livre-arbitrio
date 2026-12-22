import { renderRouter, screen } from 'expo-router/testing-library';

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
});
