import { StyleSheet } from 'react-native';
import { fireEvent, within } from '@testing-library/react-native';
import { renderRouter, screen } from 'expo-router/testing-library';
import { guardarAba } from '../ui/areas';
import { navegacao } from '../ui/tokens';

// A faixa das baterias lê o repositório; aqui ele emite "sem registros" e não
// usa Dexie (a leitura em si é testada em faixa-ligada.test.tsx).
jest.mock('../dados/repositorio-do-app', () => ({
  repositorioDoApp: {
    observarRegistros: (ouvinte: (registros: never[]) => void) => {
      ouvinte([]);
      return () => {};
    },
  },
}));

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
      .map((l) => within(l).getByText(/./).props.children);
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

// Ordem em que dois rótulos aparecem na árvore (a ordem de leitura).
function posicao(rotulo: string) {
  let n = 0;
  let achado = -1;
  const visitar = (no: unknown) => {
    if (!no || typeof no === 'string') return;
    if (Array.isArray(no)) return no.forEach(visitar);
    const { props, children } = no as {
      props: Record<string, unknown>;
      children: unknown;
    };
    if (
      achado < 0 &&
      (props?.['aria-label'] === rotulo || props?.accessibilityLabel === rotulo)
    )
      achado = n;
    n += 1;
    visitar(children);
  };
  visitar(screen.toJSON());
  return achado;
}

const areasDaFaixa = [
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

describe('faixa das baterias nas áreas', () => {
  it.each(areasDaFaixa)('no celular aparece uma vez em %s', async (rota) => {
    janela(390);
    await renderRouter(pastaDasRotas, { initialUrl: rota });
    expect(
      await screen.findAllByRole('img', { name: 'Leve: sem registros' }),
    ).toHaveLength(1);
    expect(
      screen.getAllByRole('img', { name: 'Pesado: sem registros' }),
    ).toHaveLength(1);
  });

  it.each(areasDaFaixa)('no computador não aparece em %s', async (rota) => {
    janela(navegacao.pontoDeDuasColunas);
    await renderRouter(pastaDasRotas, { initialUrl: rota });
    expect(screen.queryByRole('img', { name: /^Leve/ })).toBeNull();
    expect(screen.queryByRole('img', { name: /^Pesado/ })).toBeNull();
  });

  it.each(areasDaFaixa.filter((r) => r.startsWith('/meu-diario')))(
    'em %s vem antes das abas',
    async (rota) => {
      janela(390);
      await renderRouter(pastaDasRotas, { initialUrl: rota });
      await screen.findByRole('img', { name: 'Leve: sem registros' });
      const faixa = posicao('Leve: sem registros');
      const abas = posicao('Meu diário');
      expect(faixa).toBeGreaterThanOrEqual(0);
      expect(abas).toBeGreaterThan(faixa);
    },
  );
});
