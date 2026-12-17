import { expect, test } from './apoio.mjs';
import { entrarPeloComecar, fixarDataEHora, fusoDosTestes } from './passos.mjs';

test.use(fusoDosTestes);

test('registro no limite de 5.000 caracteres continua em novo registro, e os dois aparecem ligados', async ({
  page: pagina,
  context: contexto,
}) => {
  await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
  await entrarPeloComecar(pagina);
  const textoDoLimite = 'a'.repeat(5000);
  const textoDaContinuacao = 'Segue o mesmo assunto.';

  // Preenche até o limite, sem revisar, para o aviso do limite aparecer.
  await pagina.getByRole('button', { name: 'Novo registro' }).click();
  await pagina.getByRole('textbox').fill(textoDoLimite);
  await pagina.getByRole('button', { name: /^Pilar e parte/ }).click();
  await pagina.getByRole('button', { name: 'Lazer', exact: true }).click();
  await pagina.getByRole('checkbox', { name: /^Descanso/ }).click();
  await pagina.getByRole('button', { name: 'Confirmar' }).click();
  await pagina.getByRole('button', { name: /^Emoções/ }).click();
  await pagina.getByRole('button', { name: 'Calma', exact: true }).click();
  await pagina.getByRole('button', { name: 'Confirmar' }).click();
  await expect(pagina.getByRole('status')).toContainText(
    '5.000 / 5.000 caracteres',
  );

  await pagina
    .getByRole('group', { name: 'Intensidade de calma' })
    .getByRole('button', { name: 'Média' })
    .click();

  // Continuar leva à revisão do registro cheio; guardar abre o novo registro
  // com os pilares e as emoções já marcados e a anotação vazia.
  await pagina
    .getByRole('button', { name: 'Continuar em novo registro' })
    .click();
  await pagina.getByRole('button', { name: 'Guardar para sempre' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Novo registro', level: 1 }),
  ).toBeVisible();
  await expect(pagina.getByRole('textbox')).toHaveValue('');
  // A intensidade marcada também vai para o novo registro.
  await expect(
    pagina
      .getByRole('group', { name: 'Intensidade de calma' })
      .getByRole('button', { name: 'Média' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    pagina.getByRole('button', { name: /^Pilar e parte Lazer · Descanso/ }),
  ).toBeVisible();
  await expect(
    pagina.getByRole('button', { name: /^Emoções Calma/ }),
  ).toBeVisible();

  await pagina.getByRole('textbox').fill(textoDaContinuacao);
  await pagina.getByRole('button', { name: 'Revisar registro' }).click();
  await pagina.getByRole('button', { name: 'Guardar para sempre' }).click();
  await pagina.getByRole('button', { name: 'Voltar ao diário' }).click();

  // Na linha do tempo, a continuação aponta para o registro de origem.
  await pagina
    .getByRole('link', { name: `Vivência · 15h00. ${textoDaContinuacao}` })
    .click();
  await expect(
    pagina.getByRole('heading', { name: 'Continuação de', level: 2 }),
  ).toBeVisible();
  await pagina
    .getByRole('link')
    .filter({ hasText: 'Vivência · 10 de dezembro, 15h00' })
    .click();
  await expect(pagina.getByText(textoDoLimite)).toBeVisible();
  await expect(
    pagina.getByRole('heading', { name: 'Continua em', level: 2 }),
  ).toBeVisible();
  await expect(
    pagina.getByRole('link', {
      name: `Continua em: Vivência · 10 de dezembro, 15h00. ${textoDaContinuacao}`,
    }),
  ).toBeVisible();
});
