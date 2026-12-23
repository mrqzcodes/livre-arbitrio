import { StyleSheet } from 'react-native';
import { act, fireEvent, within } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { guardarAba } from '../ui/areas';
import { navegacao } from '../ui/tokens';

// A faixa das baterias lê o repositório; aqui ele emite "sem registros" e não
// usa Dexie (a leitura em si é testada em faixa-ligada.test.tsx).
jest.mock('../dados/repositorio-do-app', () => ({
  repositorioDoApp: {
    // Emite depois do primeiro desenho, como a leitura de verdade.
    observarRegistros: (ouvinte: (registros: never[]) => void) => {
      let ativo = true;
      void Promise.resolve().then(() => ativo && ouvinte([]));
      return () => {
        ativo = false;
      };
    },
  },
}));

// O primeiro teste do arquivo compila todas as rotas e pode passar de 90 s em
// máquina lenta.
jest.setTimeout(300000);

const pastaDasRotas = './src/app';

// Menu lateral do computador: Evolução entra depois de Meu diário (N1).
const nomesDasAreas = [
  'Meu diário',
  'Evolução',
  'Escolhas e retornos',
  'Leituras',
  'Pilares',
  'Modo vitrine',
  'Privacidade e dados',
];

const mockLargura = jest.fn<number, []>();
jest.mock('../ui/largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura(),
}));

function janela(largura: number) {
  mockLargura.mockReturnValue(largura);
}

beforeEach(() => {
  guardarAba('/meu-diario');
});

const barra = () => screen.queryByLabelText('Áreas');
const itemDaBarra = (nome: string) =>
  within(barra() as never).getByRole('link', { name: nome });

describe('celular', () => {
  beforeEach(() => janela(320));

  it('não tem a logo nem o menu recolhido: a barra inferior faz a navegação', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    expect(screen.queryByRole('img', { name: 'Livre Arbítrio' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Abrir menu' })).toBeNull();
    expect(screen.queryByLabelText('Menu')).toBeNull();
    expect(barra()).toBeTruthy();
  });

  it('a barra tem Diário, Evolução, Novo registro, Escolhas e Mais, nessa ordem', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    const nomes = within(barra() as never)
      .getAllByRole(/^(link|button)$/)
      .map(
        (controle) =>
          controle.props.accessibilityLabel ??
          within(controle).getByText(/./).props.children,
      );
    expect(nomes).toEqual([
      'Diário',
      'Evolução',
      'Novo registro',
      'Escolhas',
      'Mais',
    ]);
  });

  it.each([
    ['/meu-diario', 'Diário'],
    ['/meu-diario/calendario', 'Diário'],
    ['/evolucao', 'Evolução'],
    ['/escolhas-e-retornos', 'Escolhas'],
    ['/mais', 'Mais'],
    ['/pilares', 'Mais'],
    ['/leituras', 'Mais'],
    ['/privacidade-e-dados', 'Mais'],
    ['/privacidade-e-dados/exportar', 'Mais'],
  ])('em %s a barra marca %s', async (rota, nome) => {
    await renderRouter(pastaDasRotas, { initialUrl: rota });
    const marcados = within(barra() as never)
      .getAllByRole('link')
      .filter((link) => link.props['aria-current'] === 'page');
    expect(marcados).toEqual([itemDaBarra(nome)]);
  });

  it('tocar num item da barra abre a área, e a barra continua', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    await fireEvent.press(itemDaBarra('Evolução'));
    expect(screen).toHavePathname('/evolucao');
    expect(
      await screen.findByRole('heading', { name: 'Evolução' }),
    ).toBeTruthy();
    await fireEvent.press(itemDaBarra('Escolhas'));
    expect(screen).toHavePathname('/escolhas-e-retornos');
    await fireEvent.press(itemDaBarra('Mais'));
    expect(screen).toHavePathname('/mais');
    expect(await screen.findByRole('heading', { name: 'Mais' })).toBeTruthy();
  });

  it('Novo registro, no meio da barra, abre a folha do registro por cima dela', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    await fireEvent.press(
      within(barra() as never).getByRole('button', { name: 'Novo registro' }),
    );
    expect(screen).toHavePathname('/novo-registro');
    expect(screen).toHaveSearchParams({});
    expect(
      await screen.findByRole('heading', { name: 'Novo registro' }),
    ).toBeTruthy();
    expect(barra()).toBeNull();
  });

  it('Mais leva a Pilares, Leituras, Modo vitrine e Privacidade e dados', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/mais' });
    // A tela vem antes da barra, que tem os outros quatro links.
    const nomes = screen
      .getAllByRole('link')
      .map((link) => within(link).getByText(/./).props.children);
    expect(nomes).toEqual([
      'Pilares',
      'Leituras',
      'Modo vitrine',
      'Privacidade e dados',
      'Diário',
      'Evolução',
      'Escolhas',
      'Mais',
    ]);
    await fireEvent.press(screen.getByRole('link', { name: 'Leituras' }));
    expect(screen).toHavePathname('/leituras');
  });
});

describe('computador', () => {
  beforeEach(() => janela(1280));

  it('mostra o menu lateral com a logo e Evolução, sem a barra inferior', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/leituras' });
    expect(screen.getByRole('img', { name: 'Livre Arbítrio' })).toBeTruthy();
    expect(barra()).toBeNull();
    const ordem = within(screen.getByLabelText('Menu'))
      .getAllByRole('link')
      .map((link) => within(link).getByText(/./).props.children);
    expect(ordem).toEqual(nomesDasAreas);
    expect(
      screen.getByRole('link', { name: 'Leituras' }).props['aria-current'],
    ).toBe('page');
  });

  it('Evolução é área do menu, com endereço próprio', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    await fireEvent.press(screen.getByRole('link', { name: 'Evolução' }));
    expect(screen).toHavePathname('/evolucao');
    expect(
      screen.getByRole('link', { name: 'Evolução' }).props['aria-current'],
    ).toBe('page');
  });

  it('a partir de 960 px usa duas colunas', async () => {
    janela(960);
    await renderRouter(pastaDasRotas, { initialUrl: '/leituras' });
    expect(barra()).toBeNull();
    expect(screen.getByLabelText('Menu')).toBeTruthy();
  });

  it('abaixo de 960 px usa uma coluna', async () => {
    janela(959);
    await renderRouter(pastaDasRotas, { initialUrl: '/leituras' });
    expect(barra()).toBeTruthy();
    expect(screen.queryByLabelText('Menu')).toBeNull();
  });
});

// Redesenho: as abas viraram um grupo de opções únicas, "Ver registros por".
describe('vistas de Meu diário', () => {
  beforeEach(() => janela(1280));
  const vista = (nome: string) => screen.findByRole('radio', { name: nome });

  it('marcam a vista da rota', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario/calendario' });
    expect(await vista('Calendário')).toBeChecked();
    expect(await vista('Lista')).not.toBeChecked();
  });

  it('a Lista é a vista da página inicial, e só há Lista e Calendário', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    const grupo = await screen.findByLabelText('Ver registros por');
    expect(
      within(grupo)
        .getAllByRole('radio')
        .map((opcao) => within(opcao).getByText(/./).props.children),
    ).toEqual(['Lista', 'Calendário']);
    expect(await vista('Lista')).toBeChecked();
  });

  it('trocar de vista muda a rota sem desmontar o topo da tela', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    await vista('Lista');
    const lista = screen.getByTestId('lista-do-diario');
    await fireEvent.press(await vista('Calendário'));
    expect(screen).toHavePathname('/meu-diario/calendario');
    expect(screen.getByTestId('pagina-do-calendario')).toBeTruthy();
    expect(screen.getByTestId('lista-do-diario')).toBe(lista);
    expect(await vista('Calendário')).toBeChecked();
  });

  it('guardam a posição ao sair de Meu diário e voltar pelo menu', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    await fireEvent.press(await vista('Calendário'));
    expect(screen).toHavePathname('/meu-diario/calendario');
    await fireEvent.press(screen.getByRole('link', { name: 'Leituras' }));
    expect(screen).toHavePathname('/leituras');
    await fireEvent.press(screen.getByRole('link', { name: 'Meu diário' }));
    expect(screen).toHavePathname('/meu-diario/calendario');
  });

  it('a barra do celular também volta à última vista escolhida', async () => {
    janela(320);
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario/calendario' });
    await fireEvent.press(itemDaBarra('Escolhas'));
    expect(screen).toHavePathname('/escolhas-e-retornos');
    await fireEvent.press(itemDaBarra('Diário'));
    expect(screen).toHavePathname('/meu-diario/calendario');
  });
});

describe('320 px', () => {
  beforeEach(() => janela(320));

  it('Lista e Calendário dividem a largura por igual', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    const opcoes = await screen.findAllByRole('radio');
    expect(
      opcoes.map((opcao) => StyleSheet.flatten(opcao.props.style).flexGrow),
    ).toEqual([1, 1]);
  });

  it('o nome dos itens do menu lateral encolhe', async () => {
    janela(1280);
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    const nome = within(
      screen.getByRole('link', { name: 'Privacidade e dados' }),
    ).getByText('Privacidade e dados');
    expect(StyleSheet.flatten(nome.props.style).flexShrink).toBe(1);
  });

  it('o menu lateral rola quando falta altura', async () => {
    janela(1280);
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    let no = screen.getByLabelText('Menu').parent;
    let achou = false;
    while (no) {
      if (no.type === 'RCTScrollView') achou = true;
      no = no.parent;
    }
    expect(achou).toBe(true);
  });
});

// Deixa a leitura das baterias terminar: só então vale afirmar que a faixa não
// está na tela.
async function esperarALeitura() {
  await act(async () => {
    for (let indice = 0; indice < 20; indice += 1) {
      jest.runOnlyPendingTimers();
      await Promise.resolve();
    }
  });
}

const todasAsAreas = [
  '/meu-diario',
  '/meu-diario/linha-do-tempo',
  '/meu-diario/calendario',
  '/evolucao',
  '/escolhas-e-retornos',
  '/leituras',
  '/pilares',
  '/mais',
  '/modo-vitrine',
  '/privacidade-e-dados',
];

const areasDoDiario = todasAsAreas.filter((rota) =>
  rota.startsWith('/meu-diario'),
);
const outrasAreas = todasAsAreas.filter(
  (rota) => !rota.startsWith('/meu-diario'),
);

describe('faixa das baterias nas áreas', () => {
  // Decisão do Eli (18/12/2026): no celular nenhuma área mostra a faixa; as
  // baterias ficam no topo do Diário e no Modo vitrine.
  it.each([...outrasAreas, '/novo-registro'])(
    'no celular não há faixa em %s',
    async (rota) => {
      janela(390);
      await renderRouter(pastaDasRotas, { initialUrl: rota });
      await esperarALeitura();
      expect(
        screen.queryByTestId('faixa-das-baterias', { hidden: true }),
      ).toBeNull();
      if (rota === '/modo-vitrine') {
        expect(screen.getAllByRole('img')).toHaveLength(2);
      } else if (rota !== '/pilares') {
        expect(screen.queryByRole('img', { name: /^Leve/ })).toBeNull();
      }
    },
  );

  // Meu diário abre com as baterias (V1): uma de cada, no tamanho "topo" (84 px
  // de altura). As de 19 px são a cópia do título, fora do leitor de tela.
  async function soAsDoTopo() {
    await esperarALeitura();
    expect(screen.getAllByRole('img', { name: /^Leve/ })).toHaveLength(1);
    expect(screen.getAllByRole('img', { name: /^Pesado/ })).toHaveLength(1);
    const alturas = within(screen.getByTestId('baterias-do-topo'))
      .getAllByTestId('corpo', { hidden: true })
      .map((corpo) => StyleSheet.flatten(corpo.props.style).height);
    expect(alturas).toEqual([84, 84]);
    expect(
      screen.queryByTestId('faixa-das-baterias', { hidden: true }),
    ).toBeNull();
    expect(screen.queryByTestId('divisoria')).toBeNull();
  }

  it.each(areasDoDiario)(
    'no celular só o topo do diário tem baterias em %s',
    async (rota) => {
      janela(390);
      await renderRouter(pastaDasRotas, { initialUrl: rota });
      await screen.findByLabelText('Ver registros por');
      await soAsDoTopo();
    },
  );

  // F0-08d: no computador a faixa entra só em Evolução e Pilares. O Calendário a
  // perdeu no redesenho (V1): abre com as baterias grandes.
  const comFaixaNoComputador = ['/evolucao', '/pilares'];
  const semFaixaNoComputador = todasAsAreas.filter(
    (rota) => !comFaixaNoComputador.includes(rota),
  );

  it.each(comFaixaNoComputador)(
    'no computador há uma faixa em %s',
    async (rota) => {
      janela(navegacao.pontoDeDuasColunas);
      await renderRouter(pastaDasRotas, { initialUrl: rota });
      await esperarALeitura();
      expect(
        screen.getAllByTestId('faixa-das-baterias', { hidden: true }),
      ).toHaveLength(1);
    },
  );

  it.each(semFaixaNoComputador)(
    'no computador não há faixa em %s',
    async (rota) => {
      janela(navegacao.pontoDeDuasColunas);
      await renderRouter(pastaDasRotas, { initialUrl: rota });
      await esperarALeitura();
      expect(
        screen.queryByTestId('faixa-das-baterias', { hidden: true }),
      ).toBeNull();
      if (rota.startsWith('/meu-diario')) {
        expect(screen.getAllByRole('img', { name: /^Leve/ })).toHaveLength(1);
      } else if (rota === '/modo-vitrine') {
        // As baterias grandes da vitrine; não é a faixa.
        expect(screen.getAllByRole('img')).toHaveLength(2);
      } else {
        expect(screen.queryByRole('img', { name: /^Leve/ })).toBeNull();
        expect(screen.queryByRole('img', { name: /^Pesado/ })).toBeNull();
      }
    },
  );
});

// Quantos rolos (RCTScrollView) envolvem o nó. Em Meu diário a lista
// virtualizada é o único rolador (`rolagemPropria`); com um ScrollView por fora
// ela renderizaria os 5.000 registros de uma vez.
function rolosAcima(no: { parent: unknown } | null) {
  let quantidadeDeRolos = 0;
  let atual = no?.parent as { type?: unknown; parent: unknown } | null;
  while (atual) {
    if (atual.type === 'RCTScrollView') quantidadeDeRolos += 1;
    atual = atual.parent as typeof atual;
  }
  return quantidadeDeRolos;
}

describe.each([390, 1280])(
  'rolagem das áreas com a janela de %i px',
  (largura) => {
    beforeEach(() => janela(largura));

    it.each([
      '/meu-diario',
      '/meu-diario/linha-do-tempo',
      '/meu-diario/calendario',
    ])('em %s só a lista rola, sem ScrollView por fora', async (rota) => {
      await renderRouter(pastaDasRotas, { initialUrl: rota });
      const troca = await screen.findByLabelText('Ver registros por');
      expect(rolosAcima(troca)).toBe(1);
      // O título fica fora do rolador: as baterias encolhem para ele.
      expect(
        rolosAcima(screen.getByRole('heading', { name: 'Meu diário' })),
      ).toBe(0);
    });

    it('em /pilares o ScrollView da estrutura continua', async () => {
      await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
      const titulo = await screen.findByRole('heading', { name: 'Pilares' });
      expect(rolosAcima(titulo)).toBe(1);
    });
  },
);
