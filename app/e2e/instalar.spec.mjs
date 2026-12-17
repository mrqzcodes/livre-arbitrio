import { expect, test } from './apoio.mjs';

// O Chromium de teste não dispara `beforeinstallprompt` sozinho: sem o evento,
// a página mostra a explicação. Com o evento, mostra o botão Instalar.
test('Instalar: explicação sem pedido e botão com o pedido, console limpo', async ({
  page: pagina,
}) => {
  await pagina.goto('/privacidade-e-dados/instalar');
  await expect(
    pagina.getByRole('heading', { name: 'Instalar na tela inicial' }),
  ).toBeVisible();
  await expect(
    pagina.getByText('Este navegador não mostrou o pedido de instalação.', {
      exact: false,
    }),
  ).toBeVisible();
  await expect(pagina.getByRole('button', { name: 'Instalar' })).toHaveCount(0);

  await pagina.evaluate(() => {
    const evento = new Event('beforeinstallprompt', { cancelable: true });
    evento.prompt = () => Promise.resolve();
    window.dispatchEvent(evento);
  });
  await expect(pagina.getByRole('button', { name: 'Instalar' })).toBeVisible();
  await expect(
    pagina.getByText('O navegador vai pedir a sua confirmação.'),
  ).toBeVisible();

  await pagina.getByRole('button', { name: 'Instalar' }).click();
  await expect(
    pagina.getByText('Este navegador não mostrou o pedido de instalação.', {
      exact: false,
    }),
  ).toBeVisible();
});
