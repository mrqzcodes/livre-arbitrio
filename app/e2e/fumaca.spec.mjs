import { expect, test } from './apoio.mjs';

test('sem dados: boas-vindas até Meu diário, console limpo', async ({
  page: pagina,
}) => {
  await pagina.goto('/');
  await pagina.getByRole('button', { name: 'Começar' }).click();
  await expect(pagina).toHaveURL(/\/meu-diario$/);
  await expect(
    pagina.getByRole('heading', { name: 'Meu diário' }),
  ).toBeVisible();
});
