import { expect, test } from './apoio.mjs';
import {
  baterias,
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

test('apagar o diário inteiro: confirmação, boas-vindas com o aviso e diário vazio depois de Começar', async ({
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

  await pagina.getByRole('link', { name: 'Privacidade e dados' }).click();
  await pagina.getByRole('button', { name: 'Apagar o diário inteiro' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Apagar o diário inteiro?', level: 1 }),
  ).toBeVisible();

  // Sem a palavra certa, o diário não é apagado e a tela mostra o erro.
  const campo = pagina.getByRole('textbox', {
    name: 'Para confirmar, digite APAGAR',
  });
  await campo.fill('apagu');
  await pagina
    .getByRole('button', { name: 'Apagar o diário', exact: true })
    .click();
  await expect(pagina.getByText('Digite APAGAR para confirmar.')).toBeVisible();
  await expect(
    pagina.getByRole('heading', { name: 'Apagar o diário inteiro?', level: 1 }),
  ).toBeVisible();

  await campo.fill('APAGAR');
  await pagina
    .getByRole('button', { name: 'Apagar o diário', exact: true })
    .click();
  await expect(
    pagina.getByRole('heading', {
      name: 'Boas-vindas ao Livre Arbítrio',
      level: 1,
    }),
  ).toBeVisible();
  await expect(
    pagina.getByText('O diário foi apagado deste aparelho.'),
  ).toBeVisible();

  await pagina.getByRole('button', { name: 'Começar' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
  ).toBeVisible();
  await expect(baterias(pagina).leve).toHaveAccessibleName(
    'Leve: sem registros',
  );
  await expect(
    pagina.getByText('Nenhum registro guardado ainda.'),
  ).toBeVisible();
  await expect(
    pagina.getByRole('link', {
      name: 'Vivência · 15h00. Caminhei no intervalo do trabalho.',
    }),
  ).toHaveCount(0);
});
