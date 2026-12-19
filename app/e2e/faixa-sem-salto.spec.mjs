// VF-20: com registros, a posição dos controles não muda depois que a tela
// aparece. A faixa das baterias e o conteúdo da área entram juntos, na primeira
// leitura do diário: no celular em todas as áreas com a faixa, e no computador
// em Pilares.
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

const casos = [
  { largura: 320, rota: '/privacidade-e-dados' },
  { largura: 320, rota: '/privacidade-e-dados/importar' },
  { largura: 1280, rota: '/pilares' },
];

for (const { largura, rota } of casos) {
  test(`${largura} px, ${rota}: a posição dos controles não muda depois que a tela aparece`, async ({
    page: pagina,
    context: contexto,
  }) => {
    await pagina.setViewportSize({ width: largura, height: 800 });
    await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
    await entrarPeloComecar(pagina);
    await guardarRegistro(pagina, {
      texto: 'Caminhei no intervalo do trabalho.',
      pilar: 'Lazer',
      parte: 'Descanso',
      emocao: 'Calma',
    });

    const soltar = await segurarALeitura(pagina);

    await pagina.goto(rota);
    const controle = pagina.getByRole('main').locator('a, button').first();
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
