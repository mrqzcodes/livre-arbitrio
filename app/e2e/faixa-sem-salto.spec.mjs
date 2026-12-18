// VF-20: no celular, com registros, a posição dos controles não muda depois que
// a tela aparece. A faixa das baterias e o conteúdo da área entram juntos.
import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use({
  ...fusoDosTestes,
  viewport: { width: 320, height: 640 },
});

const NOME_DO_BANCO = 'livre-arbitrio';
const posicaoDe = async (localizador) => (await localizador.boundingBox()).y;

for (const rota of ['/privacidade-e-dados', '/privacidade-e-dados/importar']) {
  test(`${rota}: a posição dos controles não muda depois que a tela aparece`, async ({
    page: pagina,
    context: contexto,
  }) => {
    await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
    await entrarPeloComecar(pagina);
    await guardarRegistro(pagina, {
      texto: 'Caminhei no intervalo do trabalho.',
      pilar: 'Lazer',
      parte: 'Descanso',
      emocao: 'Calma',
    });

    // Atrasa só a leitura dos registros: uma transação de escrita fica aberta
    // na tabela `registro` (por um número fixo de leituras, porque o relógio do
    // teste é fixo), e a leitura da faixa espera por ela. A leitura das
    // boas-vindas (tabela `preferencia`) não espera.
    await pagina.addInitScript((nomeDoBanco) => {
      const abrir = indexedDB.open(nomeDoBanco);
      abrir.onsuccess = () => {
        const tabela = abrir.result
          .transaction('registro', 'readwrite')
          .objectStore('registro');
        let restantes = 15000;
        const manter = () => {
          restantes -= 1;
          if (restantes > 0) tabela.get('inexistente').onsuccess = manter;
        };
        manter();
      };
    }, NOME_DO_BANCO);
    await pagina.goto(rota);
    // O primeiro controle da tela, medido assim que ele aparece.
    const controle = pagina.getByRole('main').locator('a, button').first();
    await controle.waitFor();
    const antes = await posicaoDe(controle);

    // Depois da faixa, e de um tempo para qualquer deslocamento tardio.
    await expect(
      pagina.getByRole('img', { name: /^Leve \d+%/ }).first(),
    ).toBeVisible();
    await pagina.waitForTimeout(500);
    expect(await posicaoDe(controle)).toBe(antes);
  });
}
