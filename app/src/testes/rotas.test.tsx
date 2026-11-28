import { renderRouter, screen } from 'expo-router/testing-library';

const pastaDasRotas = './src/app';

const rotas: [string, string][] = [
  ['/meu-diario', 'Meu diário'],
  ['/meu-diario/linha-do-tempo', 'Linha do tempo'],
  ['/meu-diario/calendario', 'Calendário'],
  ['/meu-diario/evolucao', 'Evolução'],
  ['/escolhas-e-retornos', 'Escolhas e retornos'],
  ['/leituras', 'Leituras'],
  ['/pilares', 'Pilares'],
  ['/modo-vitrine', 'Modo vitrine'],
  ['/privacidade-e-dados', 'Privacidade e dados'],
];

describe('rotas das áreas', () => {
  it.each(rotas)('%s mostra o título da área', async (caminho, titulo) => {
    await renderRouter(pastaDasRotas, { initialUrl: caminho });
    expect(screen).toHavePathname(caminho);
    expect(screen.getByRole('heading', { name: titulo })).toBeTruthy();
  });
});
