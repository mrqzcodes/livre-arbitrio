// PV-02: modo vitrine no Chromium real, no build de produção.
import { expect, test } from './apoio.mjs';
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

// Cada bateria inteira dentro da janela na largura (na altura também, salvo se
// empilhadas: aí a página rola na vertical) e sem rolagem lateral. O rótulo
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
  ['320 px', { width: 320, height: 640 }, true],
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
