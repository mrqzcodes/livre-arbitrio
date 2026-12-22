import { renderRouter, screen } from 'expo-router/testing-library';

// As telas leem o repositório; aqui ele emite "sem registros" e não usa Dexie
// (a leitura em si é testada em faixa-ligada.test.tsx).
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

const pastaDasRotas = './src/app';

const rotas: [string, string][] = [
  ['/meu-diario', 'Meu diário'],
  ['/meu-diario/linha-do-tempo', 'Meu diário'],
  ['/meu-diario/calendario', 'Meu diário'],
  // Área própria desde o redesenho (N2); o endereço antigo é conferido em
  // rota-da-evolucao.test.tsx.
  ['/evolucao', 'Evolução'],
  ['/escolhas-e-retornos', 'Escolhas e retornos'],
  ['/mais', 'Mais'],
  ['/leituras', 'Leituras'],
  ['/pilares', 'Pilares'],
  ['/modo-vitrine', 'Modo vitrine'],
  ['/privacidade-e-dados', 'Privacidade e dados'],
];

describe('catálogo de componentes', () => {
  it('abre em desenvolvimento', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/catalogo' });
    expect(screen).toHavePathname('/catalogo');
    expect(
      screen.getByRole('heading', { name: 'Catálogo: tema claro' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: 'Catálogo: tema escuro' }),
    ).toBeTruthy();
  });

  it('fora do desenvolvimento leva ao início', async () => {
    const anterior = (globalThis as { __DEV__?: boolean }).__DEV__;
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;
    try {
      await renderRouter(pastaDasRotas, { initialUrl: '/catalogo' });
      expect(screen).toHavePathname('/meu-diario');
    } finally {
      (globalThis as { __DEV__?: boolean }).__DEV__ = anterior;
    }
  });
});

describe('rota raiz', () => {
  it('leva a Meu diário', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/' });
    expect(screen).toHavePathname('/meu-diario');
  });
});

describe('rota do Novo registro', () => {
  it('abre com o formulário e sem conteúdo de registro na URL', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/novo-registro' });
    expect(screen).toHavePathname('/novo-registro');
    expect(
      await screen.findByRole('heading', { name: 'Novo registro' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Revisar registro' }),
    ).toBeTruthy();
    expect(screen).toHaveSearchParams({});
  });
});

describe('rotas das áreas', () => {
  it.each(rotas)('%s mostra o título da área', async (caminho, titulo) => {
    await renderRouter(pastaDasRotas, { initialUrl: caminho });
    expect(screen).toHavePathname(caminho);
    expect(await screen.findByRole('heading', { name: titulo })).toBeTruthy();
  });
});

describe('abas de Meu diário', () => {
  it.each(['/meu-diario', '/meu-diario/linha-do-tempo'])(
    '%s abre com a aba Lista selecionada',
    async (caminho) => {
      await renderRouter(pastaDasRotas, { initialUrl: caminho });
      const aba = screen.getByRole('link', { name: 'Lista' });
      expect(aba.props['aria-current']).toBe('page');
      expect(
        screen.getByRole('link', { name: 'Calendário' }).props['aria-current'],
      ).toBeUndefined();
    },
  );
});
