import { expect, test } from './apoio.mjs';
import {
  baterias,
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

test('apagar um registro: some da lista e as baterias acompanham', async ({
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
  await guardarRegistro(pagina, {
    texto: 'Discuti com um colega.',
    pilar: 'Trabalho',
    parte: 'Carreira',
    emocao: 'Raiva',
  });
  const { leve, pesado } = baterias(pagina);
  await expect(leve).toHaveAccessibleName('Leve 50%');
  await expect(pesado).toHaveAccessibleName('Pesado 50%');

  await pagina
    .getByRole('link', { name: 'Vivência · 15h00. Discuti com um colega.' })
    .click();
  await pagina.getByRole('button', { name: 'Apagar registro' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Apagar este registro?', level: 1 }),
  ).toBeVisible();

  // Cancelar não apaga nada.
  await pagina.getByRole('button', { name: 'Cancelar' }).click();
  await expect(
    pagina.getByRole('button', { name: 'Apagar registro' }),
  ).toBeVisible();
  await pagina.getByRole('button', { name: 'Apagar registro' }).click();
  await pagina.getByRole('button', { name: 'Apagar registro' }).click();

  await expect(
    pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
  ).toBeVisible();
  // Antes do resto: o aviso some sozinho (VF-25).
  await expect(pagina.getByRole('status')).toContainText('Registro apagado.');
  await expect(
    pagina.getByRole('link', {
      name: 'Vivência · 15h00. Caminhei no intervalo do trabalho.',
    }),
  ).toBeVisible();
  await expect(
    pagina.getByRole('link', {
      name: 'Vivência · 15h00. Discuti com um colega.',
    }),
  ).toHaveCount(0);
  await expect(leve).toHaveAccessibleName('Leve 100%');
  await expect(pesado).toHaveAccessibleName('Pesado 0%');
});
