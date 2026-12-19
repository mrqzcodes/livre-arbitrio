import { renderRouter, screen } from 'expo-router/testing-library';

// A faixa das baterias lê o repositório; aqui ele emite "sem registros" e não
// usa Dexie (a leitura em si é testada em faixa-ligada.test.tsx). No celular a
// área só aparece com a primeira leitura (VF-20), então a leitura precisa vir.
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
  // A Evolução não tem título próprio (guia, p. 13): o cabeçalho de Meu diário
  // abre a página, como na Linha do tempo. O conteúdo próprio dela é conferido
  // em rota-da-evolucao.test.tsx.
  ['/meu-diario/evolucao', 'Meu diário'],
  ['/escolhas-e-retornos', 'Escolhas e retornos'],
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
    '%s abre com a aba Linha do tempo selecionada',
    async (caminho) => {
      await renderRouter(pastaDasRotas, { initialUrl: caminho });
      const aba = screen.getByRole('link', { name: 'Linha do tempo' });
      expect(aba.props['aria-current']).toBe('page');
      expect(
        screen.getByRole('link', { name: 'Calendário' }).props['aria-current'],
      ).toBeUndefined();
    },
  );
});
