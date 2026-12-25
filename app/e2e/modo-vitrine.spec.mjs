// PV-02: modo vitrine no Chromium real, no build de produção.
import { expect, test } from './apoio.mjs';
import { pausarORelogio } from './apoio-movimento.mjs';
import {
  baterias,
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

const registro = {
  texto: 'Caminhei no intervalo do trabalho.',
  pilar: 'Lazer',
  parte: 'Descanso',
  emocao: 'Calma',
};

async function abrirPeloMenu(pagina) {
  // No celular, abaixo de 960 px (navegacao.pontoDeDuasColunas), o Modo vitrine
  // fica em Mais, na barra inferior. Espera a troca de layout depois de um
  // redimensionamento.
  if (pagina.viewportSize().width < 960) {
    const mais = pagina
      .getByRole('navigation', { name: 'Áreas' })
      .getByRole('link', { name: 'Mais' });
    await expect(mais).toBeVisible();
    await mais.click();
    await expect(
      pagina.getByRole('heading', { name: 'Mais', level: 1 }),
    ).toBeVisible();
  }
  await pagina.getByRole('link', { name: 'Modo vitrine' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Modo vitrine', level: 1 }),
  ).toBeAttached();
}

// Cada bateria inteira dentro da janela na largura (na altura também, salvo com
// zoom: empilhadas, a página rola na vertical) e sem rolagem lateral. O rótulo
// nunca fica abaixo de 16 px de tamanho efetivo (fonte vezes a escala).
// Depois de setViewportSize o layout assenta um instante depois: a medida
// repete até passar (toPass), em vez de oscilar.
async function semCorte(pagina, opcoes) {
  await expect(() => medirSemCorte(pagina, opcoes)).toPass({
    timeout: 10_000,
  });
}

async function medirSemCorte(pagina, { rolaNaVertical }) {
  const { leve, pesado } = baterias(pagina);
  await expect(leve).toBeVisible();
  const janela = pagina.viewportSize();
  for (const bateria of [leve, pesado]) {
    const caixa = await bateria.boundingBox();
    expect(caixa.x).toBeGreaterThanOrEqual(0);
    expect(caixa.x + caixa.width).toBeLessThanOrEqual(janela.width);
    if (!rolaNaVertical) {
      expect(caixa.y).toBeGreaterThanOrEqual(0);
      expect(caixa.y + caixa.height).toBeLessThanOrEqual(janela.height);
    }
  }
  const sobra = await pagina.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(sobra).toBeLessThanOrEqual(0);
  for (const rotulo of [/^Leve \d+%$/, /^Pesado \d+%$/]) {
    // O rótulo pode ser mais largo que o corpo: ele também cabe na área livre,
    // que tem 16 px de margem e corta o que passa.
    const texto = await pagina.getByText(rotulo).boundingBox();
    expect(texto.x).toBeGreaterThanOrEqual(15.5);
    expect(texto.x + texto.width).toBeLessThanOrEqual(janela.width - 15.5);
    const efetivo = await pagina
      .getByText(rotulo)
      .evaluate(
        (no) =>
          parseFloat(getComputedStyle(no).fontSize) *
          (no.getBoundingClientRect().width / no.offsetWidth),
      );
    expect(efetivo).toBeGreaterThanOrEqual(15.9);
  }
}

test('entra pelo menu, sai por Esc e pelo X e volta à tela anterior', async ({
  page: pagina,
  context: contexto,
}) => {
  await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
  await entrarPeloComecar(pagina);
  await guardarRegistro(pagina, registro);

  await abrirPeloMenu(pagina);
  await expect(baterias(pagina).leve).toHaveAccessibleName(/^Leve \d+%$/);
  await expect(baterias(pagina).pesado).toHaveAccessibleName(/^Pesado \d+%$/);
  await expect(pagina.getByRole('img')).toHaveCount(2);
  // Ausências só depois de a tela carregar (as baterias já apareceram).
  await expect(
    pagina.getByRole('button', { name: 'Novo registro' }),
  ).toHaveCount(0);
  await expect(pagina.getByRole('link')).toHaveCount(0);
  await expect(pagina.getByRole('navigation')).toHaveCount(0);

  await pagina.keyboard.press('Escape');
  await expect(pagina).toHaveURL(/\/meu-diario/);
  await expect(
    pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
  ).toBeVisible();

  await abrirPeloMenu(pagina);
  await pagina.getByRole('button', { name: 'Sair do modo vitrine' }).click();
  await expect(pagina).toHaveURL(/\/meu-diario/);
  await expect(
    pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
  ).toBeVisible();
  await expect(
    pagina.getByRole('button', { name: 'Novo registro' }),
  ).toBeVisible();
  // O foco não se perde: fica dentro da área principal.
  await expect
    .poll(() =>
      pagina.evaluate(() => document.activeElement?.closest('main') !== null),
    )
    .toBe(true);
});

for (const [nome, janela, rolaNaVertical] of [
  ['320 px', { width: 320, height: 640 }, false],
  ['320 px baixo', { width: 320, height: 568 }, false],
  ['1280 px', { width: 1280, height: 800 }, false],
  ['celular deitado', { width: 667, height: 320 }, false],
  ['zoom de 200% em 320 px', { width: 160, height: 320 }, true],
]) {
  test(`baterias sem corte em ${nome}`, async ({
    page: pagina,
    context: contexto,
  }) => {
    await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
    await entrarPeloComecar(pagina);
    // Leve e Pesado em 50%: "Pesado 50%" é o rótulo mais largo do par.
    for (const emocao of ['Calma', 'Raiva'])
      await guardarRegistro(pagina, { ...registro, emocao });
    await pagina.setViewportSize(janela);
    await abrirPeloMenu(pagina);
    await semCorte(pagina, { rolaNaVertical });
    await expect(
      pagina.getByRole('button', { name: 'Sair do modo vitrine' }),
    ).toBeVisible();
  });
}

// "Pesado 100%" é o rótulo mais largo que existe.
for (const tema of ['light', 'dark'])
  for (const [largura, altura] of [
    [320, 568],
    [390, 844],
    [1280, 800],
  ])
    test(`"Pesado 100%" inteiro em ${largura} px, tema ${tema}`, async ({
      page: pagina,
      context: contexto,
    }) => {
      await pagina.emulateMedia({ colorScheme: tema });
      await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
      await entrarPeloComecar(pagina);
      await guardarRegistro(pagina, { ...registro, emocao: 'Raiva' });
      await pagina.setViewportSize({ width: largura, height: altura });
      await abrirPeloMenu(pagina);
      // O diário, com o registro ao lado, recua atrás dela.
      await expect(
        pagina.getByTestId('baterias-da-vitrine').getByText('Pesado 100%'),
      ).toBeVisible();
      await semCorte(pagina, { rolaNaVertical: false });
    });

test('a onda anda por cerca de 5 s ao abrir e para; "reduzir movimento" a para na hora', async ({
  page: pagina,
}) => {
  await pagina.clock.install({ time: new Date('2026-12-10T15:00:00-03:00') });
  await entrarPeloComecar(pagina);
  for (const emocao of ['Calma', 'Raiva'])
    await guardarRegistro(pagina, { ...registro, emocao });
  // Onde cada onda está; andando, o valor muda entre duas leituras.
  const ondas = () =>
    pagina.evaluate(() =>
      [...document.querySelectorAll('[data-testid="onda"]')].map((onda) => ({
        anda: getComputedStyle(onda).animationPlayState,
        animacoes: onda.getAnimations().length,
        deslocamentoDaOnda: new DOMMatrix(getComputedStyle(onda).transform).e,
      })),
    );
  // Com o relógio parado, a tela monta conforme ele anda.
  const abrirAndando = async () => {
    await pagina.getByRole('link', { name: 'Modo vitrine' }).click();
    await expect(async () => {
      await pagina.clock.runFor(16);
      expect((await ondas()).map(({ anda }) => anda)).toEqual([
        'running',
        'running',
      ]);
      await expect(pagina).toHaveURL(/\/modo-vitrine$/, { timeout: 50 });
    }).toPass({ intervals: [20] });
  };
  await pagina.goto('/pilares');
  await expect(pagina.getByRole('switch').first()).toBeVisible();
  await pausarORelogio(pagina);
  await abrirAndando();
  await pagina.clock.runFor(4500);
  expect((await ondas()).map(({ anda }) => anda)).toEqual([
    'running',
    'running',
  ]);
  await pagina.clock.runFor(600);
  // A animação é do navegador, fora do relógio simulado: a pausa vale no quadro
  // seguinte.
  await pagina.waitForTimeout(200);
  const paradas = await ondas();
  expect(paradas.map(({ anda }) => anda)).toEqual(['paused', 'paused']);
  await pagina.clock.runFor(5000);
  await pagina.waitForTimeout(200);
  expect(await ondas()).toEqual(paradas);

  // Reabrir move de novo; ligar a preferência com a vitrine aberta para na hora, e
  // desligar depois dos 5 s não a recomeça.
  await pagina.keyboard.press('Escape');
  await pagina.clock.runFor(1000);
  await abrirAndando();
  await pagina.clock.runFor(1000);
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  for (const { animacoes, deslocamentoDaOnda } of await ondas())
    expect({ animacoes, deslocamentoDaOnda }).toEqual({
      animacoes: 0,
      deslocamentoDaOnda: 0,
    });
  await pagina.clock.runFor(5000);
  await pagina.emulateMedia({ reducedMotion: 'no-preference' });
  expect((await ondas()).map(({ anda }) => anda)).toEqual(['paused', 'paused']);
});

// A vitrine continua montada enquanto sai (320 ms): nesse intervalo ela já não
// responde, senão a pessoa voltaria uma tela a mais.
test.describe('saindo pelo voltar do navegador', () => {
  // Diário, Mais e Modo vitrine no histórico; a saída fica parada no começo.
  const sairPeloVoltar = async (pagina) => {
    await pagina.setViewportSize({ width: 390, height: 800 });
    await pagina.clock.install();
    await entrarPeloComecar(pagina);
    await abrirPeloMenu(pagina);
    await expect(pagina.getByTestId('janela-saindo')).toHaveCount(0);
    await expect.poll(() => emTelaCheia(pagina)).toBe(true);
    await pausarORelogio(pagina);
    await pagina.goBack({ waitUntil: 'commit' });
    await expect(pagina.getByTestId('janela-saindo')).toHaveCount(1);
  };
  const emTelaCheia = (pagina) =>
    pagina.evaluate(() => document.fullscreenElement !== null);
  const ficaEmMais = async (pagina) => {
    await expect(pagina.getByTestId('janela-saindo')).toHaveCount(1);
    await pagina.clock.runFor(1000);
    await expect(pagina.getByTestId('janela-saindo')).toHaveCount(0);
    await expect(pagina).toHaveURL(/\/mais$/);
    await expect(
      pagina.getByRole('heading', { name: 'Mais', level: 1 }),
    ).toBeVisible();
  };

  test('Esc durante a saída não volta mais uma tela', async ({
    page: pagina,
  }) => {
    await sairPeloVoltar(pagina);
    await pagina.keyboard.press('Escape');
    await ficaEmMais(pagina);
  });

  test('a tela cheia é desfeita na hora, e isso não volta mais uma tela', async ({
    page: pagina,
  }) => {
    await sairPeloVoltar(pagina);
    await expect.poll(() => emTelaCheia(pagina)).toBe(false);
    await ficaEmMais(pagina);
  });

  test('sair da tela cheia durante a saída não volta mais uma tela', async ({
    page: pagina,
  }) => {
    await sairPeloVoltar(pagina);
    // O que o navegador faz quando o primeiro Esc só desfaz a tela cheia.
    await pagina.evaluate(async () => {
      if (document.fullscreenElement) await document.exitFullscreen();
    });
    await ficaEmMais(pagina);
  });

  test('voltar e avançar no meio da saída: Esc ainda sai da vitrine', async ({
    page: pagina,
  }) => {
    await sairPeloVoltar(pagina);
    await pagina.goForward({ waitUntil: 'commit' });
    await pagina.clock.runFor(1000);
    await expect(pagina.getByTestId('janela-saindo')).toHaveCount(0);
    await pagina.keyboard.press('Escape');
    await pagina.clock.runFor(1000);
    await expect(pagina).toHaveURL(/\/mais$/);
    // Saindo por Esc, e não pelo voltar, e avançando no meio: Esc sai de novo.
    await pagina.goForward({ waitUntil: 'commit' });
    await pagina.clock.runFor(1000);
    await pagina.keyboard.press('Escape');
    await expect(pagina.getByTestId('janela-saindo')).toHaveCount(1);
    await pagina.goForward({ waitUntil: 'commit' });
    await pagina.clock.runFor(1000);
    await expect(pagina).toHaveURL(/\/modo-vitrine$/);
    await pagina.keyboard.press('Escape');
    await pagina.clock.runFor(1000);
    await expect(pagina).toHaveURL(/\/mais$/);
  });
});

test('endereço direto: o X leva a Meu diário', async ({ page: pagina }) => {
  await entrarPeloComecar(pagina);
  await pagina.goto('/modo-vitrine');
  await expect(
    pagina.getByRole('heading', { name: 'Modo vitrine', level: 1 }),
  ).toBeAttached();
  await expect(baterias(pagina).leve).toBeVisible();
  await pagina.getByRole('button', { name: 'Sair do modo vitrine' }).click();
  await expect(pagina).toHaveURL(/\/meu-diario/);
});
