import { expect, test } from './apoio.mjs';
import {
  apagarODiarioInteiro,
  baterias,
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

test('diário apagado em outra aba: a aba com rascunho vai às boas-vindas com o aviso e o rascunho não aparece no diário recomeçado', async ({
  page: abaDoRascunho,
  context: contexto,
}) => {
  await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
  await entrarPeloComecar(abaDoRascunho);
  await guardarRegistro(abaDoRascunho, {
    texto: 'Caminhei no intervalo do trabalho.',
    pilar: 'Lazer',
    parte: 'Descanso',
    emocao: 'Calma',
  });

  // Aba 1: rascunho aberto, na revisão, pronto para guardar.
  await abaDoRascunho.getByRole('button', { name: 'Novo registro' }).click();
  await abaDoRascunho
    .getByRole('textbox')
    .fill('Rascunho que não deve ser gravado.');
  await abaDoRascunho.getByRole('button', { name: /^Pilar e parte/ }).click();
  await abaDoRascunho
    .getByRole('button', { name: 'Trabalho', exact: true })
    .click();
  await abaDoRascunho.getByRole('checkbox', { name: /^Carreira/ }).click();
  await abaDoRascunho.getByRole('button', { name: 'Confirmar' }).click();
  await abaDoRascunho.getByRole('button', { name: /^Emoções/ }).click();
  await abaDoRascunho
    .getByRole('button', { name: 'Raiva', exact: true })
    .click();
  await abaDoRascunho.getByRole('button', { name: 'Confirmar' }).click();
  await abaDoRascunho.getByRole('button', { name: 'Revisar registro' }).click();
  await expect(
    abaDoRascunho.getByRole('button', { name: 'Guardar para sempre' }),
  ).toBeVisible();

  // Aba 2, no mesmo navegador: apaga o diário inteiro.
  const abaQueApaga = await contexto.newPage();
  await abaQueApaga.goto('/meu-diario');
  await apagarODiarioInteiro(abaQueApaga);
  await expect(
    abaQueApaga.getByRole('heading', {
      name: 'Boas-vindas ao Livre Arbítrio',
      level: 1,
    }),
  ).toBeVisible();

  // Aba 1: mostra as boas-vindas com o aviso, sem o rascunho.
  await abaDoRascunho.bringToFront();
  await expect(
    abaDoRascunho.getByRole('heading', {
      name: 'Boas-vindas ao Livre Arbítrio',
      level: 1,
    }),
  ).toBeVisible();
  await expect(
    abaDoRascunho.getByText('O diário foi apagado deste aparelho.'),
  ).toBeVisible();
  await expect(
    abaDoRascunho.getByRole('button', { name: 'Guardar para sempre' }),
  ).toHaveCount(0);

  // Nada foi gravado: o diário recomeça vazio, nas duas abas.
  await abaDoRascunho.getByRole('button', { name: 'Começar' }).click();
  await expect(baterias(abaDoRascunho).leve).toHaveAccessibleName(
    'Leve: sem registros',
  );
  await expect(
    abaDoRascunho.getByText('Nenhum registro guardado ainda.'),
  ).toBeVisible();
  await expect(
    abaDoRascunho.getByText('Rascunho que não deve ser gravado.'),
  ).toHaveCount(0);
  await abaQueApaga.getByRole('button', { name: 'Começar' }).click();
  await expect(
    abaQueApaga.getByText('Nenhum registro guardado ainda.'),
  ).toBeVisible();
});
