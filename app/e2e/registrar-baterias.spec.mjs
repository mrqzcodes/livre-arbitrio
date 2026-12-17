import { expect, test } from './apoio.mjs';
import {
  baterias,
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

test('registrar muda as baterias: de sem registros a valores, e outro registro de peso oposto move os valores', async ({
  page: pagina,
  context: contexto,
}) => {
  await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
  await entrarPeloComecar(pagina);
  const { leve, pesado } = baterias(pagina);
  await expect(leve).toHaveAccessibleName('Leve: sem registros');
  await expect(pesado).toHaveAccessibleName('Pesado: sem registros');

  await guardarRegistro(pagina, {
    texto: 'Caminhei no intervalo do trabalho.',
    pilar: 'Lazer',
    parte: 'Descanso',
    emocao: 'Calma',
  });
  await expect(leve).toHaveAccessibleName('Leve 100%');
  await expect(pesado).toHaveAccessibleName('Pesado 0%');
  await expect(
    pagina.getByRole('link', {
      name: 'Vivência · 15h00. Caminhei no intervalo do trabalho.',
    }),
  ).toBeVisible();

  await guardarRegistro(pagina, {
    texto: 'Discuti com um colega.',
    pilar: 'Trabalho',
    parte: 'Carreira',
    emocao: 'Raiva',
  });
  await expect(leve).toHaveAccessibleName('Leve 50%');
  await expect(pesado).toHaveAccessibleName('Pesado 50%');
});
