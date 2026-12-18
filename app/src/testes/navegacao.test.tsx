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

const nomesDasAreas = [
  'Meu diário',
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

describe('celular', () => {
  beforeEach(() => janela(320));

  it('tem a logo com o nome acessível e o menu recolhido', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    expect(screen.getByRole('img', { name: 'Livre Arbítrio' })).toBeTruthy();
    const botao = screen.getByRole('button', { name: 'Abrir menu' });
    expect(botao.props.accessibilityState.expanded).toBe(false);
    expect(screen.queryByRole('link', { name: 'Leituras' })).toBeNull();
  });

  it('o mesmo botão abre e fecha o menu', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir menu' }));
    const fechar = screen.getByRole('button', { name: 'Fechar menu' });
    expect(fechar.props.accessibilityState.expanded).toBe(true);
    expect(screen.queryByRole('button', { name: 'Abrir menu' })).toBeNull();
    await fireEvent.press(fechar);
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Leituras' })).toBeNull();
  });

  it('mostra as seis áreas na ordem e marca a atual', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir menu' }));
    const ordem = screen
      .getAllByRole('link')
      .map((link) => within(link).getByText(/./).props.children);
    expect(ordem).toEqual(nomesDasAreas);
    expect(
      screen.getByRole('link', { name: 'Pilares' }).props['aria-current'],
    ).toBe('page');
    expect(
      screen.getByRole('link', { name: 'Leituras' }).props['aria-current'],
    ).toBeUndefined();
  });

  it('esconde o resto da tela do leitor de tela com o menu aberto', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    expect(screen.getByRole('heading', { name: 'Pilares' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir menu' }));
    expect(screen.queryByRole('heading', { name: 'Pilares' })).toBeNull();
  });

  it('tocar numa área abre a área e fecha o menu', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir menu' }));
    await fireEvent.press(screen.getByRole('link', { name: 'Leituras' }));
    expect(screen).toHavePathname('/leituras');
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Leituras' })).toBeNull();
  });
});

describe('computador', () => {
  beforeEach(() => janela(1280));

  it('mostra o menu lateral com a logo e sem o botão do menu', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/leituras' });
    expect(screen.getByRole('img', { name: 'Livre Arbítrio' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Abrir menu' })).toBeNull();
    for (const nome of nomesDasAreas) {
      expect(screen.getByRole('link', { name: nome })).toBeTruthy();
    }
    expect(
      screen.getByRole('link', { name: 'Leituras' }).props['aria-current'],
    ).toBe('page');
    expect(screen.getByLabelText('Menu')).toBeTruthy();
  });

  it('a partir de 960 px usa duas colunas', async () => {
    janela(960);
    await renderRouter(pastaDasRotas, { initialUrl: '/leituras' });
    expect(screen.queryByRole('button', { name: 'Abrir menu' })).toBeNull();
  });

  it('abaixo de 960 px usa uma coluna', async () => {
    janela(959);
    await renderRouter(pastaDasRotas, { initialUrl: '/leituras' });
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toBeTruthy();
  });
});

describe('abas de Meu diário', () => {
  beforeEach(() => janela(1280));

  it('marcam a aba da rota', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario/calendario' });
    expect(
      screen.getByRole('link', { name: 'Calendário' }).props['aria-current'],
    ).toBe('page');
    expect(
      screen.getByRole('link', { name: 'Linha do tempo' }).props[
        'aria-current'
      ],
    ).toBeUndefined();
  });

  it('a navegação das abas se chama Meu diário', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    expect(screen.getByLabelText('Meu diário')).toBeTruthy();
  });

  it('a linha do tempo é a aba da página inicial', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    expect(
      screen.getByRole('link', { name: 'Linha do tempo' }).props[
        'aria-current'
      ],
    ).toBe('page');
  });

  it('guardam a posição ao sair de Meu diário e voltar pelo menu', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    await fireEvent.press(screen.getByRole('link', { name: 'Evolução' }));
    expect(screen).toHavePathname('/meu-diario/evolucao');
    await fireEvent.press(screen.getByRole('link', { name: 'Leituras' }));
    expect(screen).toHavePathname('/leituras');
    await fireEvent.press(screen.getByRole('link', { name: 'Meu diário' }));
    expect(screen).toHavePathname('/meu-diario/evolucao');
  });
});

describe('320 px', () => {
  beforeEach(() => janela(320));

  it('as abas de Meu diário quebram de linha', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    const abas = screen.getByLabelText('Meu diário');
    expect(StyleSheet.flatten(abas.props.style).flexWrap).toBe('wrap');
  });

  it('o nome dos itens do menu encolhe', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir menu' }));
    const nome = within(
      screen.getByRole('link', { name: 'Privacidade e dados' }),
    ).getByText('Privacidade e dados');
    expect(StyleSheet.flatten(nome.props.style).flexShrink).toBe(1);
  });

  it('o menu aberto rola quando falta altura', async () => {
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    await fireEvent.press(screen.getByRole('button', { name: 'Abrir menu' }));
    let no = screen.getByLabelText('Menu').parent;
    let achou = false;
    while (no) {
      if (no.type === 'RCTScrollView') achou = true;
      no = no.parent;
    }
    expect(achou).toBe(true);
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
  '/meu-diario/evolucao',
  '/escolhas-e-retornos',
  '/leituras',
  '/pilares',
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
  it.each(outrasAreas)('no celular aparece uma vez em %s', async (rota) => {
    janela(390);
    await renderRouter(pastaDasRotas, { initialUrl: rota });
    expect(
      await screen.findAllByRole('img', { name: 'Leve: sem registros' }),
    ).toHaveLength(1);
    expect(
      screen.getAllByRole('img', { name: 'Pesado: sem registros' }),
    ).toHaveLength(1);
  });

  // Em Meu diário só o cartão (MD-01) tem baterias: uma de cada, no tamanho
  // "cartão" (114 px de altura), nunca a faixa compacta (19 px).
  async function soAsDoCartao() {
    await esperarALeitura();
    expect(screen.getAllByRole('img', { name: /^Leve/ })).toHaveLength(1);
    expect(screen.getAllByRole('img', { name: /^Pesado/ })).toHaveLength(1);
    const alturas = screen
      .getAllByTestId('corpo', { hidden: true })
      .map((corpo) => StyleSheet.flatten(corpo.props.style).height);
    expect(alturas).toEqual([114, 114]);
    expect(screen.queryByTestId('divisoria')).toBeNull();
  }

  it.each(areasDoDiario)(
    'no celular só o cartão tem baterias em %s',
    async (rota) => {
      janela(390);
      await renderRouter(pastaDasRotas, { initialUrl: rota });
      await screen.findByLabelText('Meu diário');
      await soAsDoCartao();
    },
  );

  // F0-08d: no computador a faixa entra só em Calendário, Evolução e Pilares.
  const comFaixaNoComputador = [
    '/meu-diario/calendario',
    '/meu-diario/evolucao',
    '/pilares',
  ];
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

// Quantos rolos (RCTScrollView) envolvem o nó. Na Linha do tempo a lista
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

    it.each(['/meu-diario', '/meu-diario/linha-do-tempo'])(
      'em %s só a lista rola, sem ScrollView por fora',
      async (rota) => {
        await renderRouter(pastaDasRotas, { initialUrl: rota });
        const titulo = await screen.findByRole('heading', {
          name: 'Seu diário em duas baterias',
        });
        expect(rolosAcima(titulo)).toBe(1);
      },
    );

    it.each([
      ['/pilares', 'Pilares'],
      ['/meu-diario/calendario', 'Meu diário'],
    ])('em %s o ScrollView da estrutura continua', async (rota, nome) => {
      await renderRouter(pastaDasRotas, { initialUrl: rota });
      const titulo = await screen.findByRole('heading', { name: nome });
      expect(rolosAcima(titulo)).toBe(1);
    });
  },
);
