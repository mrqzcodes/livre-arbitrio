// VF-20: com registros, a posição dos controles não muda depois que a tela
// aparece. No computador, em Pilares, a faixa das baterias e o conteúdo entram
// juntos, na primeira leitura do diário. No celular nenhuma área tem a faixa
// (decisão do Eli, 18/12/2026): a área aparece sem esperar a leitura, e nada
// entra acima dela quando a leitura chega nem quando a barra inferior aparece.
import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
  segurarALeitura,
} from './passos.mjs';

test.use(fusoDosTestes);

const posicaoDe = async (localizador) => (await localizador.boundingBox()).y;

const guardarUmRegistro = (pagina) =>
  guardarRegistro(pagina, {
    texto: 'Caminhei no intervalo do trabalho.',
    pilar: 'Lazer',
    parte: 'Descanso',
    emocao: 'Calma',
  });

for (const rota of [
  '/privacidade-e-dados',
  '/privacidade-e-dados/importar',
  '/leituras',
  '/mais',
]) {
  test(`320 px, ${rota}: sem a faixa, a área aparece com a leitura travada e não se desloca`, async ({
    page: pagina,
    context: contexto,
  }) => {
    await pagina.setViewportSize({ width: 320, height: 800 });
    await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
    await entrarPeloComecar(pagina);
    await guardarUmRegistro(pagina);

    const soltar = await segurarALeitura(pagina);
    await pagina.goto(rota);
    // O título e o primeiro controle (Leituras não tem controle).
    const titulo = pagina.getByRole('main').getByRole('heading', { level: 1 });
    const controle = pagina.getByRole('main').locator('a, button').first();
    const temControle = rota !== '/leituras';
    const barra = pagina.getByRole('navigation', { name: 'Áreas' });
    try {
      await expect(titulo).toBeVisible();
      if (temControle) await expect(controle).toBeVisible();
      const antes = [
        await posicaoDe(titulo),
        temControle ? await posicaoDe(controle) : null,
      ];
      await expect(barra).toBeVisible();
      await soltar();
      // Dois quadros: o que a leitura mudaria já estaria desenhado.
      await pagina.evaluate(
        () =>
          new Promise((pronto) =>
            requestAnimationFrame(() => requestAnimationFrame(pronto)),
          ),
      );
      const depois = [
        await posicaoDe(titulo),
        temControle ? await posicaoDe(controle) : null,
      ];
      expect(depois, 'posição do título e do primeiro controle').toEqual(antes);
      await expect(
        pagina.getByRole('img', { name: /^(Leve|Pesado)/ }),
      ).toHaveCount(0);
    } finally {
      await soltar().catch(() => {});
    }
  });
}

const casos = [{ largura: 1280, rota: '/pilares' }];

for (const { largura, rota } of casos) {
  test(`${largura} px, ${rota}: a posição dos controles não muda depois que a tela aparece`, async ({
    page: pagina,
    context: contexto,
  }) => {
    await pagina.setViewportSize({ width: largura, height: 800 });
    await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
    await entrarPeloComecar(pagina);
    await guardarUmRegistro(pagina);

    const soltar = await segurarALeitura(pagina);

    await pagina.goto(rota);
    const controle = pagina
      .getByRole('main')
      .locator('a, button, [role="switch"]')
      .first();
    const faixa = pagina.getByRole('img', { name: /^Leve \d+%/ });

    try {
      // Leitura travada: a faixa não existe. Se a área já aparece, é ela que
      // depois se desloca (o defeito).
      await pagina.getByRole('main').waitFor();
      const apareceuAntes = await controle
        .waitFor({ timeout: 1500 })
        .then(() => true)
        .catch(() => false);
      expect(await faixa.count()).toBe(0);
      const antes = apareceuAntes ? await posicaoDe(controle) : undefined;

      await soltar();
      await expect(faixa.first()).toBeVisible();
      await expect(controle).toBeVisible();
      const depois = await posicaoDe(controle);

      expect(apareceuAntes, 'a área apareceu antes da faixa').toBe(false);
      expect(antes ?? depois, 'posição antes e depois da faixa').toBe(depois);
    } finally {
      // Solta a leitura mesmo se o teste falhar, para a transação não ficar
      // presa até o fim do contexto.
      await soltar().catch(() => {});
    }
  });
}
