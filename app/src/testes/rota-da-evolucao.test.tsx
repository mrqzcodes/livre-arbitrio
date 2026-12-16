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

// O título (h1 "Meu diário") é o mesmo das outras abas: o que prova que a rota
// da Evolução abriu é o conteúdo exclusivo dela.
describe('rota da Evolução', () => {
  it('abre com o conteúdo próprio da aba', async () => {
    await renderRouter('./src/app', { initialUrl: '/meu-diario/evolucao' });
    expect(screen).toHavePathname('/meu-diario/evolucao');
    expect(
      await screen.findByRole('heading', { name: 'Peso por período' }),
    ).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Semana' })).toBeTruthy();
    expect(screen.getByRole('switch', { name: 'Só escolhas' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Meu diário' })).toBeTruthy();
  });
});
