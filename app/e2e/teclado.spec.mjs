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

async function esperarFocoUtil(pagina, tela) {
  await expect.soft
    .poll(() => focoAtual(pagina), {
      message: `${tela}: o foco não pode ficar no body`,
    })
    .not.toBe('nada (body)');
}

// Anéis desenhados no elemento com foco e na caixa em volta dele (no campo de
// texto, o anel do app fica na caixa). Olha o estilo, não a largura: o anel do
// navegador é "auto" e aparece até com largura zero.
const aneisDoFoco = (pagina) =>
  pagina.evaluate(() => {
    const elemento = document.activeElement;
    return [elemento, elemento.parentElement]
      .map((alvo) => getComputedStyle(alvo))
      .filter((estilo) => estilo.outlineStyle !== 'none')
      .map((estilo) => `${estilo.outlineStyle} ${estilo.outlineWidth}`);
  });
const soOAnelDoApp = ['solid 2px'];

// Percorre a tela com Tab e confere: ordem do documento, nome em cada
// controle, todos os controles alcançados, foco visível e um anel só. Foco
// visível = o estilo do elemento focado (no campo de texto, o da caixa dele)
// difere do dele mesmo sem foco.
async function percorrerComTab(pagina, tela, { menuPrimeiro = false } = {}) {
  const total = await pagina.evaluate(() => {
    // O Tab recomeça do topo: a tela pode abrir com foco num campo.
    document.body.setAttribute('tabindex', '-1');
    document.body.focus();
    document.body.removeAttribute('tabindex');
    window.__focados = [];
    document.addEventListener('focusin', (evento) =>
      window.__focados.push(evento.target),
    );
    return document.querySelectorAll(
      'a[href], button, input:not([type=hidden]), textarea, [role=button], [role=link], [role=checkbox], [role=radio], [role=switch]',
    ).length;
  });
  const semAnel = [];
  const semAnelUnico = [];
  let verificados = 0;
  for (let vez = 0; vez < Math.min(total + 3, 80); vez += 1) {
    await pagina.keyboard.press('Tab');
    const aneis = await aneisDoFoco(pagina);
    const anel = await pagina.evaluate(async () => {
      const elemento = document.activeElement;
      if (!elemento || elemento === document.body) return null;
      const comOAnel = elemento.matches('input, textarea')
        ? elemento.parentElement
        : elemento;
      const fotografar = () => {
        const estilo = getComputedStyle(comOAnel);
        return [
          estilo.outlineStyle,
          estilo.outlineWidth,
          estilo.outlineColor,
          estilo.outlineOffset,
          estilo.boxShadow,
        ].join('|');
      };
      const quadros = () =>
        new Promise((resolver) =>
          requestAnimationFrame(() => requestAnimationFrame(resolver)),
        );
      const comFoco = fotografar();
      elemento.blur();
      await quadros();
      const semFoco = fotografar();
      elemento.focus();
      await quadros();
      const nome =
        elemento.getAttribute('aria-label') ||
        (elemento.innerText || '').trim().slice(0, 40);
      return {
        nome: `${elemento.getAttribute('role') || elemento.tagName.toLowerCase()} "${nome}"`,
        visivel: comFoco !== semFoco,
      };
    });
    if (!anel) continue;
    verificados += 1;
    if (!anel.visivel) semAnel.push(anel.nome);
    if (aneis.length !== 1)
      semAnelUnico.push(`${anel.nome}: ${aneis.join(', ') || 'nenhum'}`);
  }
  expect
    .soft(verificados, `${tela}: controles com foco verificado`)
    .toBeGreaterThan(5);
  expect.soft(semAnel, `${tela}: foco sem anel visível`).toEqual([]);
  expect.soft(semAnelUnico, `${tela}: foco sem um anel só`).toEqual([]);

  const relatorio = await pagina.evaluate(() => {
    const focados = [...new Set(window.__focados)].filter(
      (elemento) => elemento !== document.body,
    );
    const nomeDe = (elemento) => {
      const rotulado = elemento
        .getAttribute('aria-labelledby')
        ?.split(' ')
        .map((id) => document.getElementById(id)?.textContent ?? '')
        .join(' ');
      const dosRotulos = [...(elemento.labels ?? [])]
        .map((rotulo) => rotulo.textContent)
        .join(' ');
      return (
        elemento.getAttribute('aria-label') ||
        rotulado ||
        elemento.innerText ||
        dosRotulos ||
        elemento.getAttribute('placeholder') ||
        ''
      ).trim();
    };
    const descrever = (elemento) =>
      `${elemento.getAttribute('role') || elemento.tagName.toLowerCase()} "${nomeDe(elemento).slice(0, 40)}"`;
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
    return {
      primeiro: focados[0] ? descrever(focados[0]) : '',
      foraDeOrdem,
      semNome: focados.filter((elemento) => !nomeDe(elemento)).map(descrever),
      naoAlcancados: alcancaveis
        .filter((elemento) => !focados.includes(elemento))
        .map(descrever),
    };
  });
  expect
    .soft(relatorio.foraDeOrdem, `${tela}: saltos fora da ordem do documento`)
    .toEqual([]);
  expect.soft(relatorio.semNome, `${tela}: controles sem nome`).toEqual([]);
  expect
    .soft(relatorio.naoAlcancados, `${tela}: controles que o Tab não alcançou`)
    .toEqual([]);
  // No computador, o menu lateral vem antes do conteúdo.
  if (menuPrimeiro) expect.soft(relatorio.primeiro).toMatch(/Meu diário/);
}

test.describe('computador', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('Tab segue a ordem, alcança todos os controles e mostra o foco em Meu diário, Novo registro e Apagar o diário', async ({
    page: pagina,
    context: contexto,
  }) => {
    test.setTimeout(120_000);
    await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
    await entrarPeloComecar(pagina);
    await guardarRegistro(pagina, escolha);
    await pagina.goto('/meu-diario');
    await expect(
      pagina.getByRole('link', { name: /^Escolha · / }).first(),
    ).toBeVisible();
    await percorrerComTab(pagina, 'Meu diário', { menuPrimeiro: true });

    await pagina.goto('/novo-registro');
    await expect(
      pagina.getByRole('button', { name: 'Continuar' }),
    ).toBeVisible();
    await percorrerComTab(pagina, 'Novo registro, Escrever');
    await pagina.getByRole('button', { name: 'Continuar' }).click();
    await pagina.getByRole('button', { name: 'Fé', exact: true }).click();
    await expect(
      pagina.getByRole('heading', { name: 'Partes de Fé' }),
    ).toBeVisible();
    await percorrerComTab(pagina, 'Novo registro, Marcar');

    await pagina.goto('/privacidade-e-dados/apagar');
    await expect(
      pagina.getByRole('textbox', { name: 'Para confirmar, digite APAGAR' }),
    ).toBeVisible();
    await percorrerComTab(pagina, 'Apagar o diário');
  });

  test('Enter abre o registro ao lado, sem mover o foco, e a escolha em tela própria; o foco fica num lugar útil; apagar devolve o foco à área', async ({
    page: pagina,
    context: contexto,
  }) => {
    await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
    await entrarPeloComecar(pagina);
    await guardarRegistro(pagina, escolha);
    await esperarFocoUtil(pagina, 'depois de guardar e voltar ao diário');

    // Registro na Lista: abre ao lado, e o foco continua nele.
    const cartao = pagina.getByRole('link', {
      name: 'Escolha · 15h00. Decidi caminhar todo dia.',
    });
    // Enquanto a folha desce, o registro ainda está invisível e não recebe o foco.
    await expect(cartao).toBeVisible();
    await expect(
      pagina.locator('[data-testid="registro-que-chega"][inert]'),
    ).toHaveCount(0);
    await pagina.getByRole('radio', { name: 'Lista' }).focus();
    await pagina.keyboard.press('Tab');
    await expect(cartao).toBeFocused();
    await pagina.keyboard.press('Enter');
    await expect(pagina).toHaveURL(/\/registro/);
    await expect(
      pagina.getByRole('button', { name: 'Apagar registro' }),
    ).toBeVisible();
    await expect(cartao).toBeFocused();
    expect(await aneisDoFoco(pagina), 'registro na lista').toEqual(
      soOAnelDoApp,
    );
    await pagina.goBack();
    await expect(pagina).toHaveURL(/\/meu-diario$/);
    await expect(cartao).toBeFocused();

    // Escolha na área Escolhas e retornos.
    await pagina.goto('/escolhas-e-retornos');
    const naArea = pagina.getByRole('link', {
      name: 'Escolha · 10 de dezembro, 15h00. Decidi caminhar todo dia. Retorno em 17 de dezembro.',
      exact: true,
    });
    await expect(naArea).toBeVisible();
    const abrirPelaArea = async () => {
      await naArea.focus();
      await pagina.keyboard.press('Enter');
      await expect(pagina).toHaveURL(/\/registro/);
      await expect(
        pagina.getByRole('button', { name: 'Apagar registro' }),
      ).toBeVisible();
    };
    await abrirPelaArea();
    await esperarFocoUtil(pagina, 'depois de abrir o registro');
    expect(await aneisDoFoco(pagina), 'título do registro').toEqual([]);

    // Voltar pelo teclado.
    await pagina.getByRole('button', { name: 'Voltar' }).focus();
    await pagina.keyboard.press('Enter');
    await expect(naArea).toBeVisible();
    await esperarFocoUtil(pagina, 'depois de voltar à área');
    await abrirPelaArea();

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

  test('campo de texto com um anel só e títulos focados por código sem anel, também em alto contraste', async ({
    page: pagina,
  }) => {
    const tituloSemAnel = async (nome) => {
      await expect(pagina.getByRole('heading', { name: nome })).toBeFocused();
      expect(await aneisDoFoco(pagina), nome).toEqual([]);
    };
    const ativar = async (papel, nome) => {
      await pagina.getByRole(papel, { name: nome }).focus();
      await pagina.keyboard.press('Enter');
    };
    await pagina.goto('/');
    await tituloSemAnel('Boas-vindas ao Livre Arbítrio');
    await ativar('button', 'Começar');
    await ativar('button', 'Novo registro');
    // A folha abre com o cursor na anotação, sem anel; quem chega pelo Tab o vê.
    const campo = pagina.getByRole('textbox');
    await expect(campo).toBeFocused();
    expect(await aneisDoFoco(pagina), 'anotação ao abrir').toEqual([]);
    for (const forcedColors of ['none', 'active']) {
      await pagina.emulateMedia({ forcedColors });
      await pagina.keyboard.press('Tab');
      await pagina.keyboard.press('Shift+Tab');
      await expect(campo).toBeFocused();
      await expect
        .poll(() => aneisDoFoco(pagina), {
          message: `campo de texto, cores forçadas: ${forcedColors}`,
        })
        .toEqual(soOAnelDoApp);
    }
    await pagina.emulateMedia({ forcedColors: 'none' });
    await ativar('button', 'Continuar');
    await tituloSemAnel('Pilar e parte');
    await pagina.goto('/privacidade-e-dados');
    await tituloSemAnel('Privacidade e dados');
    await ativar('link', 'Modo vitrine');
    await tituloSemAnel('Modo vitrine');
  });
});

test('depois de "Começar", o foco vai ao título de Meu diário', async ({
  page: pagina,
}) => {
  await pagina.goto('/');
  await pagina.getByRole('button', { name: 'Começar' }).focus();
  await pagina.keyboard.press('Enter');
  await expect(pagina).toHaveURL(/\/meu-diario$/);
  await expect(
    pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
  ).toBeFocused();
});

test.describe('celular', () => {
  test.use({ viewport: { width: 360, height: 700 } });

  test('barra inferior: o Tab passa pelos cinco controles na ordem, e a área nova recebe o foco no título', async ({
    page: pagina,
  }) => {
    await entrarPeloComecar(pagina);
    const barra = pagina.getByRole('navigation', { name: 'Áreas' });
    const diario = barra.getByRole('link', { name: 'Diário' });
    await diario.focus();
    // Focado por código não conta como teclado: sai e volta pelo Tab.
    await pagina.keyboard.press('Tab');
    await pagina.keyboard.press('Shift+Tab');
    await expect(diario).toBeFocused();
    await expect(diario).toHaveCSS('outline-style', 'solid');
    const evolucao = barra.getByRole('link', { name: 'Evolução' });
    for (const controle of [
      evolucao,
      barra.getByRole('button', { name: 'Novo registro' }),
      barra.getByRole('link', { name: 'Escolhas' }),
      barra.getByRole('link', { name: 'Mais' }),
    ]) {
      await pagina.keyboard.press('Tab');
      await expect(controle).toBeFocused();
      await expect(controle).toHaveCSS('outline-style', 'solid');
    }
    for (let vez = 0; vez < 3; vez += 1)
      await pagina.keyboard.press('Shift+Tab');
    await expect(evolucao).toBeFocused();
    await pagina.keyboard.press('Enter');
    await expect(pagina).toHaveURL(/\/evolucao$/);
    await expect(
      pagina.getByRole('heading', { name: 'Evolução', level: 1 }),
    ).toBeFocused();
    await expect(evolucao).toHaveAttribute('aria-current', 'page');
  });

  test('folha do registro: o foco entra na anotação, não sai dela, acompanha os passos e volta ao botão que a abriu', async ({
    page: pagina,
  }) => {
    await entrarPeloComecar(pagina);
    const abridor = pagina
      .getByRole('navigation', { name: 'Áreas' })
      .getByRole('button', { name: 'Novo registro' });
    await abridor.focus();
    await pagina.keyboard.press('Enter');
    const folha = pagina.getByRole('dialog', { name: 'Novo registro' });
    await expect(folha.getByRole('textbox')).toBeFocused();
    // Nada atrás dela recebe o Tab: ele só passa pela folha e pelo navegador.
    for (let vez = 0; vez < 10; vez += 1) {
      await pagina.keyboard.press('Tab');
      expect(
        await pagina.evaluate(
          () =>
            document.activeElement === document.body ||
            Boolean(document.activeElement?.closest('[role="dialog"]')),
        ),
        `Tab ${vez + 1} saiu da folha`,
      ).toBe(true);
    }
    await folha.getByRole('button', { name: 'Continuar' }).focus();
    await pagina.keyboard.press('Enter');
    const grupo = folha.getByRole('heading', { name: 'Pilar e parte' });
    await expect(grupo).toBeFocused();
    // Esc volta um passo; no primeiro, fecha a folha.
    await pagina.keyboard.press('Escape');
    await expect(folha.getByRole('textbox')).toBeFocused();
    await pagina.keyboard.press('Escape');
    await expect(pagina.getByTestId('folha')).toHaveCount(0);
    await expect(pagina).toHaveURL(/\/meu-diario$/);
    await expect(abridor).toBeFocused();
  });

  test('registro mínimo só pelo teclado, com as partes logo depois da linha do pilar aberto', async ({
    page: pagina,
  }) => {
    await entrarPeloComecar(pagina);
    await pagina.getByRole('button', { name: 'Novo registro' }).focus();
    await pagina.keyboard.press('Enter');
    await expect(pagina.getByRole('textbox')).toBeFocused();
    const irAte = async (papel, nome) => {
      const alvo = pagina.getByRole(papel, { name: nome });
      for (let vez = 0; vez < 60; vez += 1) {
        if (await alvo.evaluate((no) => no === document.activeElement)) return;
        await pagina.keyboard.press('Tab');
      }
      throw new Error(`o Tab não chegou a ${nome}`);
    };
    await irAte('button', 'Continuar');
    await pagina.keyboard.press('Enter');
    await expect(
      pagina.getByRole('heading', { name: 'Pilar e parte' }),
    ).toBeFocused();
    await irAte('button', 'Lazer');
    await pagina.keyboard.press('Enter');
    await expect(pagina.getByRole('button', { name: 'Lazer' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await irAte('checkbox', /^Descanso/);
    await pagina.keyboard.press('Space');
    await irAte('button', 'Calma');
    await pagina.keyboard.press('Enter');
    await irAte('button', 'Revisar registro');
    await pagina.keyboard.press('Enter');
    await expect(
      pagina.getByRole('heading', { name: 'Revisar registro', level: 1 }),
    ).toBeFocused();
    await irAte('button', 'Guardar para sempre');
    await pagina.keyboard.press('Enter');
    await expect(
      pagina.getByRole('heading', { name: 'Registro guardado', level: 1 }),
    ).toBeFocused();
  });
});
