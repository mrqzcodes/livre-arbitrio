import { expect, test } from './apoio.mjs';

// O Chromium pode ou não disparar `beforeinstallprompt` sozinho (a página é
// instalável). O teste aceita os dois começos e, se o navegador não ofereceu o
// pedido, dispara um evento no lugar.
test('Instalar: botão com o pedido, explicação depois de usado, console limpo', async ({
  page: pagina,
}) => {
  await pagina.goto('/privacidade-e-dados/instalar');
  await expect(
    pagina.getByRole('heading', { name: 'Instalar na tela inicial' }),
  ).toBeVisible();
  const explicacao = pagina.getByText(
    'Este navegador não mostrou o pedido de instalação.',
    { exact: false },
  );
  const instalar = pagina.getByRole('button', { name: 'Instalar' });
  await expect(instalar.or(explicacao)).toBeVisible();

  if (await explicacao.isVisible()) {
    await pagina.evaluate(() => {
      const evento = new Event('beforeinstallprompt', { cancelable: true });
      evento.prompt = () => Promise.resolve();
      window.dispatchEvent(evento);
    });
  }
  await expect(instalar).toBeVisible();
  await expect(
    pagina.getByText('O navegador vai pedir a sua confirmação.'),
  ).toBeVisible();

  await instalar.click();
  await expect(explicacao).toBeVisible();
  await expect(instalar).toHaveCount(0);
});
