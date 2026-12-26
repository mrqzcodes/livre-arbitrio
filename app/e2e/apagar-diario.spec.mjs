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

// VF-24: um toque em "Começar" se perdia quando o aviso chegava e o empurrava.
for (const largura of [320, 390, 768, 1280])
  test(`depois de apagar, "Começar" não sai do lugar em ${largura} px`, async ({
    page: pagina,
  }) => {
    await pagina.setViewportSize({ width: largura, height: 800 });
    await entrarPeloComecar(pagina);
    if (largura < 960) await pagina.goto('/mais');
    // A cada quadro, a distância de "Começar" até o alto da página.
    await pagina.evaluate(() => {
      window.__alturas = [];
      const medir = () => {
        const comecar = [...document.querySelectorAll('[role="button"]')].find(
          (botao) => botao.textContent === 'Começar',
        );
        if (comecar)
          window.__alturas.push(
            comecar.getBoundingClientRect().top -
              document.querySelector('[role="main"]').getBoundingClientRect()
                .top,
          );
        requestAnimationFrame(medir);
      };
      medir();
    });
    await apagarODiarioInteiro(pagina);
    await expect(pagina.getByRole('status')).toHaveText(
      'O diário foi apagado deste aparelho.',
    );
    const alturas = await pagina.evaluate(
      () =>
        new Promise((pronto) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => pronto(window.__alturas)),
          ),
        ),
    );
    expect(alturas.length).toBeGreaterThan(5);
    expect(new Set(alturas).size).toBe(1);
  });
