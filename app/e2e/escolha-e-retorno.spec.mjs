import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

test('escolha com prazo: pedido de retorno depois do prazo, resposta e área Escolhas e retornos', async ({
  page: pagina,
  context: contexto,
}) => {
  await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
  await entrarPeloComecar(pagina);
  await guardarRegistro(pagina, {
    texto: 'Decidi caminhar todo dia.',
    pilar: 'Trabalho',
    parte: 'Carreira',
    emocao: 'Esperança',
    prazo: '7 dias',
  });

  // Antes do prazo (17 de dezembro) não há pedido em Meu diário.
  await expect(
    pagina.getByRole('heading', { name: 'Como foram suas escolhas?' }),
  ).toHaveCount(0);
  await pagina.getByRole('link', { name: 'Escolhas e retornos' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Antes do prazo', level: 2 }),
  ).toBeVisible();

  // Com a data depois do prazo, Meu diário pede o retorno.
  await fixarDataEHora(contexto, '2026-12-18T09:00:00-03:00');
  await pagina.goto('/meu-diario');
  await expect(
    pagina.getByRole('heading', { name: 'Como foram suas escolhas?' }),
  ).toBeVisible();
  await expect(pagina.getByText('Prazo: 17 de dezembro')).toBeVisible();
  await pagina.getByRole('button', { name: 'Responder' }).click();

  await expect(
    pagina.getByRole('heading', { name: 'Retorno', level: 1 }),
  ).toBeVisible();
  await pagina.getByRole('textbox').fill('Caminhei quase todos os dias.');
  await pagina.getByRole('button', { name: 'Revisar retorno' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Revisar retorno', level: 1 }),
  ).toBeVisible();
  await pagina.getByRole('button', { name: 'Guardar para sempre' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Retorno guardado', level: 1 }),
  ).toBeVisible();

  // O pedido some do diário; a escolha aparece com o retorno ligado.
  await pagina.getByRole('link', { name: 'Escolhas e retornos' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Com retorno', level: 2 }),
  ).toBeVisible();
  await expect(
    pagina.getByRole('link', {
      name: 'Retorno · 18 de dezembro, 09h00. Caminhei quase todos os dias.',
    }),
  ).toBeVisible();
  await expect(
    pagina.getByRole('heading', {
      name: 'Aguardando preenchimento do retorno',
    }),
  ).toHaveCount(0);
  await pagina
    .getByRole('link', {
      name: /^Escolha · 10 de dezembro, 15h00\. Decidi caminhar todo dia\./,
    })
    .click();
  await expect(
    pagina.getByRole('heading', { name: 'Retorno desta escolha', level: 2 }),
  ).toBeVisible();
  await expect(pagina.getByText('Caminhei quase todos os dias.')).toBeVisible();
});
