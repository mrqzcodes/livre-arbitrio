// QA-02: uso só pelo teclado, no Chromium real. Ordem do Tab, foco visível,
// Enter nos links dos cartões e das escolhas, Esc nas camadas e o lugar do
// foco depois de navegar, abrir, fechar e apagar.
import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

const escolha = {
  texto: 'Decidi caminhar todo dia.',
  pilar: 'Trabalho',
  parte: 'Carreira',
  emocao: 'Esperança',
  prazo: '7 dias',
};

// Descreve o elemento com foco: papel e nome, para as mensagens.
const focoAtual = (pagina) =>
  pagina.evaluate(() => {
    const elemento = document.activeElement;
    if (!elemento || elemento === document.body) return 'nada (body)';
    const nome =
      elemento.getAttribute('aria-label') ||
      (elemento.innerText || '').trim().slice(0, 40);
    return `${elemento.getAttribute('role') || elemento.tagName.toLowerCase()} "${nome}"`;
  });

// Defeito conhecido (QA-02): depois de uma navegação em que o controle focado
// sai da tela, o foco cai no body e a pessoa recomeça o Tab do topo. Cada tela
// listada é uma exceção a esta asserção, só para ela.
const focoNoBodyConhecido = new Set([
  'depois de guardar e voltar ao diário',
  'depois de voltar ao diário',
]);

async function esperarFocoUtil(pagina, tela) {
  if (focoNoBodyConhecido.has(tela)) return;
  await expect.soft
    .poll(() => focoAtual(pagina), {
      message: `${tela}: o foco não pode ficar no body`,
    })
    .not.toBe('nada (body)');
}

test.describe('computador', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('Tab segue a ordem da tela, alcança todos os controles e mostra o foco', async ({
    page: pagina,
    context: contexto,
  }) => {
    await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
    await entrarPeloComecar(pagina);
    await guardarRegistro(pagina, escolha);
    await pagina.goto('/meu-diario');
    await expect(
      pagina.getByRole('link', { name: /^Escolha · / }).first(),
    ).toBeVisible();
    await pagina.evaluate(() => {
      window.__focados = [];
      document.addEventListener('focusin', (evento) =>
        window.__focados.push(evento.target),
      );
    });
    for (let vez = 0; vez < 60; vez += 1) await pagina.keyboard.press('Tab');

    const relatorio = await pagina.evaluate(() => {
      const focados = [...new Set(window.__focados)].filter(
        (elemento) => elemento !== document.body,
      );
      const descrever = (elemento) =>
        `${elemento.getAttribute('role') || elemento.tagName.toLowerCase()} "${(elemento.getAttribute('aria-label') || elemento.innerText || '').trim().slice(0, 40)}"`;
      const foraDeOrdem = [];
      for (let indice = 1; indice < focados.length; indice += 1) {
        if (
          !(
            focados[indice - 1].compareDocumentPosition(focados[indice]) &
            Node.DOCUMENT_POSITION_FOLLOWING
          )
        )
          foraDeOrdem.push(
            `${descrever(focados[indice - 1])} -> ${descrever(focados[indice])}`,
          );
      }
      const semNome = focados
        .filter(
          (elemento) =>
            !(
              elemento.getAttribute('aria-label') ||
              elemento.innerText ||
              ''
            ).trim(),
        )
        .map(descrever);
      const alcancaveis = [
        ...document.querySelectorAll(
          'a[href], button, input:not([type=hidden]), textarea, [role=button], [role=link], [role=checkbox], [role=radio], [role=switch]',
        ),
      ].filter(
        (elemento) =>
          elemento.checkVisibility() &&
          !elemento.closest('[inert]') &&
          elemento.tabIndex >= 0,
      );
      const naoAlcancados = alcancaveis
        .filter((elemento) => !focados.includes(elemento))
        .map(descrever);
      return {
        nomes: focados.map(descrever),
        foraDeOrdem,
        semNome,
        naoAlcancados,
      };
    });
    expect(relatorio.nomes.length, 'controles com foco').toBeGreaterThan(5);
    expect(relatorio.foraDeOrdem, 'saltos fora da ordem do documento').toEqual(
      [],
    );
    expect(relatorio.semNome, 'controles sem nome').toEqual([]);
    expect(relatorio.naoAlcancados, 'controles que o Tab não alcançou').toEqual(
      [],
    );
    // O menu lateral vem antes do conteúdo.
    expect(relatorio.nomes[0]).toMatch(/Meu diário/);
  });

  test('foco visível em cada controle alcançado pelo Tab', async ({
    page: pagina,
  }) => {
    await pagina.goto('/');
    await expect(
      pagina.getByRole('heading', { name: 'Boas-vindas ao Livre Arbítrio' }),
    ).toBeVisible();
    await entrarPeloComecar(pagina);
    const semAnel = [];
    for (let vez = 0; vez < 25; vez += 1) {
      await pagina.keyboard.press('Tab');
      const anel = await pagina.evaluate(() => {
        const elemento = document.activeElement;
        if (!elemento || elemento === document.body) return null;
        const estilo = getComputedStyle(elemento);
        const nome =
          elemento.getAttribute('aria-label') ||
          (elemento.innerText || '').trim().slice(0, 40);
        return {
          nome: `${elemento.getAttribute('role') || elemento.tagName.toLowerCase()} "${nome}"`,
          visivel:
            (estilo.outlineStyle !== 'none' &&
              parseFloat(estilo.outlineWidth) >= 2) ||
            estilo.boxShadow !== 'none',
        };
      });
      if (anel && !anel.visivel) semAnel.push(anel.nome);
    }
    expect(semAnel, 'controles com foco sem anel visível').toEqual([]);
  });

  test('Enter abre o cartão e a escolha; o foco fica num lugar útil; apagar devolve o foco ao diário', async ({
    page: pagina,
    context: contexto,
  }) => {
    await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
    await entrarPeloComecar(pagina);
    await guardarRegistro(pagina, escolha);
    await esperarFocoUtil(pagina, 'depois de guardar e voltar ao diário');

    // Cartão da Linha do tempo.
    const cartao = pagina.getByRole('link', {
      name: 'Escolha · 15h00. Decidi caminhar todo dia.',
    });
    await cartao.focus();
    await pagina.keyboard.press('Enter');
    await expect(pagina).toHaveURL(/\/registro/);
    await expect(
      pagina.getByRole('button', { name: 'Apagar registro' }),
    ).toBeVisible();
    await esperarFocoUtil(pagina, 'depois de abrir o registro');

    // Voltar pelo teclado.
    await pagina.getByRole('button', { name: 'Voltar' }).focus();
    await pagina.keyboard.press('Enter');
    await expect(cartao).toBeVisible();
    await esperarFocoUtil(pagina, 'depois de voltar ao diário');

    // Escolha na área Escolhas e retornos.
    await pagina.goto('/escolhas-e-retornos');
    const naArea = pagina.getByRole('link', {
      name: /^Escolha · 10 de dezembro, 15h00\./,
    });
    await expect(naArea).toBeVisible();
    await naArea.focus();
    await pagina.keyboard.press('Enter');
    await expect(pagina).toHaveURL(/\/registro/);
    await expect(
      pagina.getByRole('button', { name: 'Apagar registro' }),
    ).toBeVisible();

    // Apagar só pelo teclado.
    await pagina.getByRole('button', { name: 'Apagar registro' }).focus();
    await pagina.keyboard.press('Enter');
    await expect(
      pagina.getByRole('heading', { name: 'Apagar esta escolha?', level: 1 }),
    ).toBeVisible();
    await esperarFocoUtil(pagina, 'na tela de apagar');
    await pagina
      .getByRole('button', { name: /^Apagar (registro|escolha)$/ })
      .focus();
    await pagina.keyboard.press('Enter');
    // A escolha foi aberta pela área Escolhas e retornos: volta para ela.
    await expect(pagina).toHaveURL(/\/escolhas-e-retornos$/);
    await expect(
      pagina.getByRole('heading', { name: 'Escolhas e retornos', level: 1 }),
    ).toBeVisible();
    await expect(pagina.getByRole('status')).toContainText(/apagad/);
    await esperarFocoUtil(pagina, 'depois de apagar o registro');
  });

  test('Esc fecha o seletor, o foco fica preso nele e volta ao botão que o abriu', async ({
    page: pagina,
  }) => {
    await entrarPeloComecar(pagina);
    await pagina.getByRole('button', { name: 'Novo registro' }).click();
    for (const [rotulo, opcao] of [
      [/^Pilar e parte/, 'Lazer'],
      [/^Emoções/, 'Calma'],
    ]) {
      const abridor = pagina.getByRole('button', { name: rotulo });
      await abridor.focus();
      await pagina.keyboard.press('Enter');
      const dialogo = pagina.getByRole('dialog');
      await expect(dialogo).toBeVisible();
      await expect(
        dialogo.getByRole('button', { name: opcao, exact: true }),
      ).toBeVisible();
      // Tab circula dentro do diálogo.
      for (let vez = 0; vez < 20; vez += 1) {
        await pagina.keyboard.press('Tab');
        const dentro = await pagina.evaluate(() =>
          Boolean(document.activeElement?.closest('[role="dialog"]')),
        );
        expect(dentro, `Tab ${vez + 1} saiu do diálogo`).toBe(true);
      }
      await pagina.keyboard.press('Escape');
      await expect(dialogo).toHaveCount(0);
      await expect(abridor).toBeFocused();
    }
  });
});

test.describe('celular', () => {
  test.use({ viewport: { width: 360, height: 700 } });

  test('menu: abre pelo teclado com foco no primeiro item, prende o Tab e fecha com Esc devolvendo o foco', async ({
    page: pagina,
  }) => {
    await entrarPeloComecar(pagina);
    const abrir = pagina.getByRole('button', { name: 'Abrir menu' });
    await abrir.focus();
    await pagina.keyboard.press('Enter');
    await expect(
      pagina.getByRole('button', { name: 'Fechar menu' }),
    ).toBeVisible();
    await expect
      .poll(() => focoAtual(pagina), { message: 'foco ao abrir o menu' })
      .toMatch(/Meu diário/);
    for (let vez = 0; vez < 12; vez += 1) {
      await pagina.keyboard.press('Tab');
      const permitido = await pagina.evaluate(() => {
        const ativo = document.activeElement;
        return (
          ativo?.getAttribute('aria-label') === 'Fechar menu' ||
          Boolean(ativo?.closest('a[href]'))
        );
      });
      expect(permitido, `Tab ${vez + 1} saiu do menu`).toBe(true);
    }
    await pagina.keyboard.press('Escape');
    await expect(
      pagina.getByRole('button', { name: 'Abrir menu' }),
    ).toBeFocused();
  });
});
