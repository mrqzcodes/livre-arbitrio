import { expect, test } from './apoio.mjs';

// Determinístico: o Chromium instalável dispara o `beforeinstallprompt` dele.
// O script abaixo roda antes do app, derruba o evento real e deixa só o do
// teste, com `prompt` e `userChoice` controlados.
test.beforeEach(async ({ page: pagina }) => {
  await pagina.addInitScript(() => {
    window.addEventListener(
      'beforeinstallprompt',
      (evento) => {
        // O evento real do navegador é confiável; o do teste, não.
        if (evento.isTrusted) evento.stopImmediatePropagation();
      },
      true,
    );
    window.__chamadasDePrompt = 0;
    window.__dispararPedido = () => {
      const pedido = {};
      pedido.userChoice = new Promise((resolve) => {
        pedido.escolher = (resultado) => resolve({ outcome: resultado });
      });
      const evento = new Event('beforeinstallprompt', { cancelable: true });
      evento.prompt = () => {
        window.__chamadasDePrompt += 1;
        return Promise.resolve();
      };
      evento.userChoice = pedido.userChoice;
      window.__escolher = pedido.escolher;
      window.dispatchEvent(evento);
    };
  });
  await pagina.goto('/');
  await pagina.getByRole('button', { name: 'Começar' }).click();
  await expect(pagina).toHaveURL(/\/meu-diario$/);
  await pagina.goto('/privacidade-e-dados/instalar');
  await expect(
    pagina.getByRole('heading', { level: 1, name: 'Instalar na tela inicial' }),
  ).toBeVisible();
});

const explicacao = (pagina) =>
  pagina.getByText('Este navegador não mostrou o pedido de instalação.', {
    exact: false,
  });

test('sem pedido: a explicação; com pedido: o botão', async ({
  page: pagina,
}) => {
  await expect(explicacao(pagina)).toBeVisible();
  await expect(pagina.getByRole('button', { name: 'Instalar' })).toHaveCount(0);
  await pagina.evaluate(() => window.__dispararPedido());
  await expect(pagina.getByRole('button', { name: 'Instalar' })).toBeVisible();
  await expect(
    pagina.getByText('O navegador vai pedir a sua confirmação.'),
  ).toBeVisible();
  await expect(explicacao(pagina)).toHaveCount(0);
});

test('recusa: a explicação aparece e o foco vai para o painel', async ({
  page: pagina,
}) => {
  await pagina.evaluate(() => window.__dispararPedido());
  const botao = pagina.getByRole('button', { name: 'Instalar' });
  await botao.click();
  // Com o pedido aberto o botão fica e não aceita outro toque.
  await expect(botao).toBeVisible();
  await botao.click({ force: true });
  expect(await pagina.evaluate(() => window.__chamadasDePrompt)).toBe(1);
  await pagina.evaluate(() => window.__escolher('dismissed'));
  await expect(explicacao(pagina)).toBeVisible();
  await expect(botao).toHaveCount(0);
  const focoNoPainel = await pagina.evaluate(() =>
    document.activeElement?.textContent?.includes(
      'Este navegador não mostrou o pedido de instalação.',
    ),
  );
  expect(focoNoPainel).toBe(true);
});

test('aceite: "Instalado na tela inicial" com o foco no resultado', async ({
  page: pagina,
}) => {
  await pagina.evaluate(() => window.__dispararPedido());
  await pagina.getByRole('button', { name: 'Instalar' }).click();
  await pagina.evaluate(() => window.__escolher('accepted'));
  await expect(pagina.getByRole('button', { name: 'Instalar' })).toHaveCount(0);
  await expect(explicacao(pagina)).toHaveCount(0);
  await expect(
    pagina.getByText('Instalado, o Livre Arbítrio abre direto', {
      exact: false,
    }),
  ).toBeVisible();
  const resultado = pagina.getByText('Instalado na tela inicial', {
    exact: true,
  });
  await expect(resultado).toBeVisible();
  const focoNoResultado = await pagina.evaluate(
    () => document.activeElement?.textContent === 'Instalado na tela inicial',
  );
  expect(focoNoResultado).toBe(true);
});
