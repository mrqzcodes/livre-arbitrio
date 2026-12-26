// RD-09 (#285): a lista de Meu diário e o registro lado a lado a partir de
// 1.200 px, e o registro em tela própria abaixo disso, no Chromium real e no build de
// produção. O movimento é medido quadro a quadro, com o relógio simulado.
import { expect, test } from './apoio.mjs';
import {
  andaNaCurva,
  andarAte,
  curvas,
  gravarQuadros,
  pausarORelogio,
} from './apoio-movimento.mjs';
import {
  entrarPeloComecar,
  fusoDosTestes,
  guardarRegistro,
  importarFicticios,
} from './passos.mjs';

test.use(fusoDosTestes);

const altura = 800;
const listaDe = (pagina) => pagina.getByTestId('lista-do-diario');
const colunaDe = (pagina) => pagina.getByTestId('registro-ao-lado');
const linhasDe = (pagina) => listaDe(pagina).locator('a[href^="/registro?"]');
const atualDe = (pagina) => listaDe(pagina).locator('a[aria-current="true"]');
const titulo = (pagina, nome, nivel = 1) =>
  pagina.getByRole('heading', { name: nome, level: nivel, exact: true });
const botao = (pagina, nome) =>
  pagina.getByRole('button', { name: nome, exact: true });
const mudarALargura = (pagina, largura) =>
  pagina.setViewportSize({ width: largura, height: altura });

// 200 registros fictícios, com a lista à vista.
async function abrirODiario(pagina, largura) {
  await mudarALargura(pagina, largura);
  await entrarPeloComecar(pagina);
  await importarFicticios(pagina);
  await pagina.goto('/meu-diario');
  await expect(linhasDe(pagina).first()).toBeVisible();
}
const enderecoDe = (linha) => linha.getAttribute('href');
const caminhoDa = (pagina) => {
  const { pathname, search } = new URL(pagina.url());
  return pathname + search;
};
// O registro que está ao lado é o da linha marcada, e é o do endereço.
async function conferirAoLado(pagina, endereco) {
  await expect(colunaDe(pagina)).toBeVisible();
  await expect(atualDe(pagina)).toHaveCount(1);
  await expect(atualDe(pagina)).toHaveAttribute('href', endereco);
}
const rolagemDe = (elemento) => elemento.evaluate((dentro) => dentro.scrollTop);
// A lista cresce conforme desenha: chega lá em mais de uma rolagem.
const rolarAte = (elemento, posicao) =>
  expect(async () => {
    await elemento.evaluate((dentro, destino) => {
      dentro.scrollTop = destino;
    }, posicao);
    expect(await rolagemDe(elemento)).toBe(posicao);
  }).toPass({ intervals: [100] });
// Da tela de confirmação, que tem o próprio "Apagar".
async function confirmarOApagar(pagina) {
  await expect(pagina).toHaveURL(/\/registro\/apagar\?/);
  await expect(botao(pagina, 'Cancelar')).toBeVisible();
  await pagina
    .getByRole('button', { name: /^Apagar (registro|escolha|retorno)$/ })
    .click();
}
// Uma das linhas inteiras à vista na lista, que as desenha depois da rolagem.
const linhaAVista = async (pagina, ordem = 0) => {
  let enderecos;
  await expect(async () => {
    enderecos = await listaDe(pagina).evaluate((lista) => {
      const { top: topo, bottom: fim } = lista.getBoundingClientRect();
      return [...lista.querySelectorAll('a[href^="/registro?"]')]
        .filter((linha) => {
          const caixa = linha.getBoundingClientRect();
          return caixa.top >= topo && caixa.bottom <= fim;
        })
        .map((linha) => linha.getAttribute('href'));
    });
    expect(enderecos.length).toBeGreaterThan(2);
  }).toPass({ intervals: [50] });
  return listaDe(pagina).locator(`a[href="${enderecos[ordem]}"]`);
};

for (const tema of ['light', 'dark'])
  test(`tema ${tema}: menu, lista e registro em três colunas a partir de 1.200 px, e só na Lista`, async ({
    page: pagina,
  }) => {
    await pagina.emulateMedia({ colorScheme: tema });
    await abrirODiario(pagina, 1199);
    await expect(colunaDe(pagina)).toHaveCount(0);
    await expect(atualDe(pagina)).toHaveCount(0);

    for (const largura of [1200, 1280]) {
      await mudarALargura(pagina, largura);
      const primeiro = await enderecoDe(linhasDe(pagina).first());
      await conferirAoLado(pagina, primeiro);
      const menu = await pagina
        .getByRole('navigation', { name: 'Menu' })
        .boundingBox();
      const lista = await listaDe(pagina).boundingBox();
      const coluna = await colunaDe(pagina).boundingBox();
      expect(menu.x + menu.width).toBeLessThanOrEqual(lista.x);
      expect(lista.x + lista.width).toBeLessThanOrEqual(coluna.x);
      expect(coluna.x + coluna.width).toBe(largura);
      expect(coluna.y).toBe(lista.y);
      expect(coluna.height).toBe(lista.height);
      expect(coluna.width).toBeGreaterThanOrEqual(380);
    }

    await pagina.getByRole('radio', { name: 'Calendário' }).click();
    await expect(pagina).toHaveURL(/\/meu-diario\/calendario$/);
    await expect(colunaDe(pagina)).toHaveCount(0);
  });

test('escolher vários, com a lista rolada: ela não sai do lugar nem perde o foco, e o voltar e o avançar passam por todos', async ({
  page: pagina,
}) => {
  await abrirODiario(pagina, 1280);
  const primeiro = await enderecoDe(linhasDe(pagina).first());
  const tituloDaPagina = await pagina.title();
  await rolarAte(listaDe(pagina), 1500);
  await linhaAVista(pagina);
  const posicao = await rolagemDe(listaDe(pagina));
  // As mesmas linhas até o fim: a lista não é refeita.
  await listaDe(pagina).evaluate((lista) => {
    window.__lista = lista;
    window.__topo = document.querySelector('[data-testid="baterias-do-topo"]');
  });

  const visitados = [];
  for (const ordem of [0, 2, 1]) {
    const linha = await linhaAVista(pagina, ordem);
    const endereco = await enderecoDe(linha);
    await linha.click();
    await conferirAoLado(pagina, endereco);
    await expect(pagina).toHaveURL(endereco);
    expect([...new URL(pagina.url()).searchParams.keys()]).toEqual([
      'id',
      'origem',
    ]);
    await expect(linha).toBeFocused();
    expect(await rolagemDe(listaDe(pagina))).toBe(posicao);
    visitados.push(endereco);
  }
  // Escolher de novo o que já está aberto não é outro passo, nem com o voltar logo depois.
  await atualDe(pagina).click();
  await pagina.goBack();
  await conferirAoLado(pagina, visitados[1]);
  await pagina.goBack();
  await conferirAoLado(pagina, visitados[0]);
  await pagina.goBack();
  await expect(pagina).toHaveURL(/\/meu-diario$/);
  await conferirAoLado(pagina, primeiro);
  await pagina.goForward();
  await conferirAoLado(pagina, visitados[0]);
  await pagina.goForward();
  await conferirAoLado(pagina, visitados[1]);
  expect(await rolagemDe(listaDe(pagina))).toBe(posicao);
  expect(await pagina.title()).toBe(tituloDaPagina);
  expect(
    await listaDe(pagina).evaluate(
      (lista) =>
        lista === window.__lista &&
        window.__topo ===
          document.querySelector('[data-testid="baterias-do-topo"]'),
    ),
  ).toBe(true);
});

// Com a página ocupada, o toque e o "voltar" chegam juntos: o navegador já mudou de passo
// quando o roteador gravaria o endereço (BUG-02). Com outro registro, o caso é um limite
// aceito na #317.
test('tocar no registro já aberto e voltar na mesma hora: o endereço é o do registro ao lado, e o histórico continua certo', async ({
  page: pagina,
}) => {
  await abrirODiario(pagina, 1280);
  const enderecos = [];
  for (const ordem of [1, 2]) {
    enderecos.push(await enderecoDe(linhasDe(pagina).nth(ordem)));
    await linhasDe(pagina).nth(ordem).click();
    await expect(pagina).toHaveURL(enderecos.at(-1));
  }
  await atualDe(pagina).evaluate((linha) => {
    history.back();
    const liberaEm = performance.now() + 50;
    while (performance.now() < liberaEm);
    linha.click();
  });
  await conferirAoLado(pagina, enderecos[0]);
  await expect(pagina).toHaveURL(enderecos[0]);

  await pagina.goForward();
  await conferirAoLado(pagina, enderecos[1]);
  await expect(pagina).toHaveURL(enderecos[1]);
  await pagina.goBack();
  await pagina.goBack();
  await expect(pagina).toHaveURL(/\/meu-diario$/);
});

test('o registro já aberto não regrava o histórico, e com Ctrl abre em outra aba', async ({
  page: pagina,
}) => {
  await abrirODiario(pagina, 1280);
  await linhasDe(pagina).nth(1).click();
  await expect(pagina).toHaveURL(/\/registro\?id=/);
  const endereco = caminhoDa(pagina);
  await pagina.evaluate(() => {
    window.__gravacoes = 0;
    for (const metodo of ['pushState', 'replaceState']) {
      const original = history[metodo].bind(history);
      history[metodo] = (...dados) => {
        window.__gravacoes += 1;
        original(...dados);
      };
    }
  });
  const gravacoes = () => pagina.evaluate(() => window.__gravacoes);
  await atualDe(pagina).click();
  await expect(atualDe(pagina)).toBeFocused();
  await atualDe(pagina).press('Enter');
  expect(await gravacoes()).toBe(0);
  await conferirAoLado(pagina, endereco);

  const outraAba = pagina.context().waitForEvent('page');
  await atualDe(pagina).click({ modifiers: ['ControlOrMeta'] });
  await expect(await outraAba).toHaveURL(endereco);
  expect(await gravacoes()).toBe(0);
  // Outro registro grava: a contagem funciona.
  await linhasDe(pagina).nth(2).click();
  await expect.poll(gravacoes).toBe(1);
});

test('a coluna rola sozinha, e outro registro nela começa do alto', async ({
  page: pagina,
}) => {
  await mudarALargura(pagina, 1280);
  await entrarPeloComecar(pagina);
  for (const texto of ['Caminhei no intervalo. ', 'Li um capítulo. '])
    await guardarRegistro(pagina, {
      texto: texto.repeat(200),
      pilar: 'Lazer',
      parte: 'Descanso',
      emocao: 'Calma',
    });
  await expect(linhasDe(pagina)).toHaveCount(2);
  await rolarAte(colunaDe(pagina), 500);
  expect(await rolagemDe(listaDe(pagina))).toBe(0);
  const segunda = linhasDe(pagina).nth(1);
  await segunda.click();
  await conferirAoLado(pagina, await enderecoDe(segunda));
  await expect(colunaDe(pagina)).toContainText('Caminhei no intervalo.');
  expect(await rolagemDe(colunaDe(pagina))).toBe(0);
});

test('o endereço de um registro longe do começo abre direto, e o teclado chega nele', async ({
  page: pagina,
}) => {
  await abrirODiario(pagina, 1280);
  await rolarAte(listaDe(pagina), 9000);
  const endereco = await enderecoDe(await linhaAVista(pagina, 1));

  await pagina.goto(endereco);
  await expect(colunaDe(pagina)).toBeVisible();
  await expect(titulo(pagina, 'Meu diário')).toBeVisible();
  await expect(linhasDe(pagina).first()).toBeVisible();
  // Está fora das linhas desenhadas: a lista fica no começo, sem marca.
  await expect(atualDe(pagina)).toHaveCount(0);
  expect(await rolagemDe(listaDe(pagina))).toBe(0);
  expect(caminhoDa(pagina)).toBe(endereco);

  await pagina.getByRole('radio', { name: 'Lista' }).focus();
  await pagina.keyboard.press('Tab');
  await expect(colunaDe(pagina).locator(':focus')).toHaveCount(1);
});

test('o Tab vai da linha marcada ao registro e volta à linha seguinte; Enter escolhe sem mover o foco', async ({
  page: pagina,
}) => {
  await abrirODiario(pagina, 1280);
  const segunda = linhasDe(pagina).nth(1);
  const terceira = linhasDe(pagina).nth(2);
  await segunda.focus();
  await pagina.keyboard.press('Enter');
  await conferirAoLado(pagina, await enderecoDe(segunda));
  await expect(segunda).toBeFocused();

  const focado = colunaDe(pagina).locator(':focus');
  await pagina.keyboard.press('Tab');
  await expect(focado).toHaveCount(1);
  for (
    let vez = 0;
    vez < 6 && !(await focado.textContent()).includes('Apagar registro');
    vez += 1
  )
    await pagina.keyboard.press('Tab');
  await expect(botao(pagina, 'Apagar registro')).toBeFocused();
  await pagina.keyboard.press('Tab');
  await expect(terceira).toBeFocused();
  await pagina.keyboard.press('Shift+Tab');
  await expect(botao(pagina, 'Apagar registro')).toBeFocused();
});

for (const largura of [390, 1280])
  test(`${largura} px: segurar Tab, mais rápido do que a lista desenha, passa por cada registro sem sair dela, e na volta também`, async ({
    page: pagina,
    context: contexto,
  }) => {
    await abrirODiario(pagina, largura);
    // A primeira linha está marcada: no computador, o Tab dela vai ao registro.
    await linhasDe(pagina).nth(1).focus();
    await pagina.evaluate(() => {
      window.__passos = [];
      document.addEventListener('focusin', ({ target: alvo }) =>
        window.__passos.push(
          alvo.closest('[data-testid="lista-do-diario"]')
            ? alvo.getAttribute('href')
            : null,
        ),
      );
    });
    const teclado = await contexto.newCDPSession(pagina);
    const toques = 80;
    const comShift = 8;
    const segurar = async (modificadores = 0) => {
      // Sem esperar um toque terminar para mandar o seguinte.
      await Promise.all(
        Array.from({ length: toques }, () =>
          teclado.send('Input.dispatchKeyEvent', {
            type: 'rawKeyDown',
            key: 'Tab',
            code: 'Tab',
            windowsVirtualKeyCode: 9,
            modifiers: modificadores,
            autoRepeat: true,
          }),
        ),
      );
      return pagina.evaluate(() => window.__passos.splice(0));
    };
    const ida = await segurar();
    expect(ida).not.toContain(null);
    expect(new Set(ida).size).toBe(toques);
    const volta = await segurar(comShift);
    expect(volta.slice(0, -1)).toEqual(ida.slice(0, -1).reverse());
    // Só o que está perto da tela e do foco fica desenhado.
    await expect.poll(() => linhasDe(pagina).count()).toBeLessThan(100);
  });

test.describe('o registro ao lado troca com o foco dentro dele', () => {
  const doRegistro = (pagina) => pagina.locator('#titulo-do-registro-ao-lado');
  const cartaoDe = (pagina) =>
    colunaDe(pagina).locator('a[href^="/registro?"]');

  test('cartão ligado, voltar e avançar: o foco vai ao título do registro; de fora da coluna, não sai do lugar', async ({
    page: pagina,
  }) => {
    await abrirODiario(pagina, 1280);
    // O primeiro da lista é um retorno, com o cartão da escolha dele.
    const retorno = await enderecoDe(linhasDe(pagina).first());
    await linhasDe(pagina).first().click();
    await expect(pagina).toHaveURL(retorno);
    await expect(titulo(pagina, 'Retorno', 2)).toBeVisible();

    const escolha = await enderecoDe(cartaoDe(pagina));
    await cartaoDe(pagina).focus();
    await pagina.keyboard.press('Enter');
    await expect(pagina).toHaveURL(escolha);
    await expect(titulo(pagina, 'Escolha', 2)).toBeVisible();
    await expect(doRegistro(pagina)).toBeFocused();

    await pagina.keyboard.press('Shift+Tab');
    await expect(atualDe(pagina)).toBeFocused();

    await cartaoDe(pagina).focus();
    await pagina.goBack();
    await expect(titulo(pagina, 'Retorno', 2)).toBeVisible();
    await expect(doRegistro(pagina)).toBeFocused();
    // O próprio título também sai com o registro.
    await pagina.goForward();
    await expect(titulo(pagina, 'Escolha', 2)).toBeVisible();
    await expect(doRegistro(pagina)).toBeFocused();

    await botao(pagina, 'Novo registro').focus();
    await pagina.goBack();
    await expect(titulo(pagina, 'Retorno', 2)).toBeVisible();
    await expect(botao(pagina, 'Novo registro')).toBeFocused();
  });

  test('o primeiro, apagado em outra aba: o foco vai ao título do que toma o lugar', async ({
    page: pagina,
    context: contexto,
  }) => {
    await abrirODiario(pagina, 1280);
    const primeira = await enderecoDe(linhasDe(pagina).first());
    const segunda = await enderecoDe(linhasDe(pagina).nth(1));
    await conferirAoLado(pagina, primeira);
    await botao(pagina, 'Apagar registro').focus();

    const outraAba = await contexto.newPage();
    await outraAba.goto(primeira.replace('/registro?', '/registro/apagar?'));
    await confirmarOApagar(outraAba);
    await conferirAoLado(pagina, segunda);
    await expect(doRegistro(pagina)).toBeFocused();
  });
});

for (const largura of [390, 1080, 1280])
  test(`${largura} px: endereço que não existe e registro apagado em outra aba levam à lista, sem o texto na página`, async ({
    page: pagina,
    context: contexto,
  }) => {
    const anotacao = 'Decidi caminhar todo dia.';
    await mudarALargura(pagina, largura);
    await entrarPeloComecar(pagina);
    for (const texto of [anotacao, 'Li um capítulo.'])
      await guardarRegistro(pagina, {
        texto,
        pilar: 'Lazer',
        parte: 'Descanso',
        emocao: 'Calma',
      });
    await pagina.goto(
      '/registro?id=0192f3a4-7b1c-7d2e-8f3a-5b6c7d8e9f01&origem=/meu-diario',
    );
    await expect(pagina).toHaveURL(/\/meu-diario$/);
    await expect(linhasDe(pagina)).toHaveCount(2);

    await linhasDe(pagina).nth(1).click();
    await expect(pagina).toHaveURL(/\/registro\?id=/);
    await expect(
      titulo(pagina, 'Vivência', largura === 1280 ? 2 : 1),
    ).toBeVisible();

    const outraAba = await contexto.newPage();
    await outraAba.goto(
      pagina.url().replace('/registro?', '/registro/apagar?'),
    );
    await confirmarOApagar(outraAba);
    await expect(outraAba.getByText('Registro apagado.')).toBeVisible();

    await expect(pagina.getByText(anotacao)).toHaveCount(0);
    await expect(pagina).toHaveURL(/\/meu-diario$/);
    await expect(linhasDe(pagina)).toHaveCount(1);
    if (largura === 1280)
      await conferirAoLado(pagina, await enderecoDe(linhasDe(pagina).first()));
  });

test('depois de apagar o que está ao lado, o primeiro da lista toma o lugar', async ({
  page: pagina,
}) => {
  await abrirODiario(pagina, 1280);
  const primeiro = await enderecoDe(linhasDe(pagina).first());
  await linhasDe(pagina).nth(2).click();
  await expect(pagina).toHaveURL(/\/registro\?id=/);
  await botao(pagina, 'Apagar registro').click();
  await confirmarOApagar(pagina);
  await expect(pagina.getByRole('status')).toContainText(/apagad[oa]s?\.$/);
  await expect(pagina).toHaveURL(/\/meu-diario$/);
  await conferirAoLado(pagina, primeiro);
  await expect(titulo(pagina, 'Meu diário')).toBeFocused();
});

for (const largura of [390, 1280])
  test(`${largura} px: apagado em outra aba com a folha do retorno na frente, ela continua aberta e com o foco; ao fechar, vem a lista`, async ({
    page: pagina,
    context: contexto,
  }) => {
    const anotacao = 'Decidi caminhar todo dia.';
    await mudarALargura(pagina, largura);
    await entrarPeloComecar(pagina);
    await guardarRegistro(pagina, {
      texto: anotacao,
      pilar: 'Lazer',
      parte: 'Descanso',
      emocao: 'Calma',
      prazo: '7 dias',
    });
    await linhasDe(pagina).first().click();
    await expect(pagina).toHaveURL(/\/registro\?id=/);
    await expect(
      titulo(pagina, 'Escolha', largura === 1280 ? 2 : 1),
    ).toBeVisible();
    const endereco = caminhoDa(pagina);
    await pagina
      .getByRole('link', { name: 'Responder antes do prazo' })
      .focus();
    await pagina.keyboard.press('Enter');
    const folha = pagina.getByTestId('folha');
    const focado = folha.locator(':focus');
    await expect(folha.getByRole('textbox')).toBeVisible();
    await expect(focado).toHaveCount(1);
    // Só o registro aberto tem esta seção: ele está atrás da folha.
    const doRegistro = pagina.getByText('Peso deste registro');
    await expect(doRegistro).toHaveCount(1);

    const outraAba = await contexto.newPage();
    await outraAba.goto(endereco.replace('/registro?', '/registro/apagar?'));
    await confirmarOApagar(outraAba);
    await expect(outraAba.getByText('Escolha apagada.')).toBeVisible();

    await expect(doRegistro).toHaveCount(0);
    await expect(folha.getByRole('textbox')).toBeVisible();
    await expect(focado).toHaveCount(1);
    await expect(pagina).toHaveURL(/\/registro\/retorno\?/);
    await botao(pagina, 'Fechar').click();
    await expect(pagina).toHaveURL(/\/meu-diario$/);
    await expect(titulo(pagina, 'Meu diário')).toBeVisible();
    await expect(pagina.getByText(anotacao)).toHaveCount(0);
  });

test('responder o retorno e apagar o pedido a partir do registro ao lado: as telas de hoje, e a coluna acompanha', async ({
  page: pagina,
}) => {
  await mudarALargura(pagina, 1280);
  await entrarPeloComecar(pagina);
  for (const texto of ['Decidi caminhar todo dia.', 'Decidi ler à noite.'])
    await guardarRegistro(pagina, {
      texto,
      pilar: 'Lazer',
      parte: 'Descanso',
      emocao: 'Calma',
      prazo: '7 dias',
    });
  const coluna = colunaDe(pagina);
  const responder = coluna.getByRole('link', {
    name: 'Responder antes do prazo',
  });

  // O pedido da primeira, que está ao lado sem ter sido escolhida.
  await coluna.getByRole('link', { name: 'Apagar pedido de retorno' }).click();
  await expect(titulo(pagina, 'Apagar o pedido de retorno?')).toBeVisible();
  await botao(pagina, 'Apagar pedido').click();
  await expect(pagina.getByRole('status')).toHaveText(
    'Pedido de retorno apagado.',
  );
  await expect(coluna.getByText('Decidi ler à noite.')).toBeVisible();
  await expect(responder).toHaveCount(0);
  await expect(titulo(pagina, 'Escolha', 2)).toBeFocused();

  const segunda = linhasDe(pagina).nth(1);
  const endereco = await enderecoDe(segunda);
  await segunda.click();
  await conferirAoLado(pagina, endereco);
  await expect(pagina.getByRole('status')).toHaveText('');
  const folha = pagina.getByTestId('folha');
  await responder.click();
  await expect(folha.getByRole('textbox')).toBeVisible();
  await botao(pagina, 'Fechar').click();
  await expect(folha).toHaveCount(0);
  await conferirAoLado(pagina, endereco);
  await expect(responder).toBeFocused();

  await responder.click();
  await folha.getByRole('textbox').fill('Caminhei quase todos os dias.');
  await botao(pagina, 'Continuar').click();
  await botao(pagina, 'Revisar retorno').click();
  await botao(pagina, 'Guardar para sempre').click();
  await expect(titulo(pagina, 'Retorno guardado')).toBeVisible();
  await botao(pagina, 'Voltar ao diário').click();
  await expect(folha).toHaveCount(0);
  await expect(linhasDe(pagina)).toHaveCount(3);
  await listaDe(pagina).locator(`a[href="${endereco}"]`).click();
  await conferirAoLado(pagina, endereco);
  await expect(titulo(pagina, 'Retorno desta escolha', 3)).toBeVisible();
  await expect(responder).toHaveCount(0);
});

test('mudar a largura com o registro aberto, e com a folha na frente dele: nada desliza, e ele continua aberto', async ({
  page: pagina,
}) => {
  await abrirODiario(pagina, 1280);
  const segunda = linhasDe(pagina).nth(1);
  const endereco = await enderecoDe(segunda);
  await segunda.click();
  await conferirAoLado(pagina, endereco);
  const nome = await colunaDe(pagina).getByRole('heading').first().innerText();
  // Um deslize termina sozinho: guarda se algum começou.
  await pagina.evaluate(() => {
    window.__deslizou = false;
    new MutationObserver(() => {
      if (document.querySelector('[data-testid="tela-saindo"]'))
        window.__deslizou = true;
    }).observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ['data-testid'],
    });
  });

  const emTelaPropria = async () => {
    await expect(botao(pagina, 'Voltar')).toBeVisible();
    await expect(titulo(pagina, nome)).toBeVisible();
    await expect(listaDe(pagina)).toHaveCount(0);
  };
  for (const largura of [1199, 959, 390, 960]) {
    await mudarALargura(pagina, largura);
    await emTelaPropria();
    expect(caminhoDa(pagina)).toBe(endereco);
  }
  // "Voltar" sai da tela com o foco: ele vai ao título do registro, agora ao lado.
  await botao(pagina, 'Voltar').focus();
  await mudarALargura(pagina, 1200);
  await conferirAoLado(pagina, endereco);
  await expect(botao(pagina, 'Voltar')).toHaveCount(0);
  await expect(titulo(pagina, nome, 2)).toBeFocused();

  const folha = titulo(pagina, 'Novo registro');
  await botao(pagina, 'Novo registro').click();
  await expect(folha).toBeVisible();
  for (const largura of [1199, 390, 1280]) {
    await mudarALargura(pagina, largura);
    await expect(folha).toBeVisible();
  }
  await botao(pagina, 'Fechar').click();
  await expect(folha).toHaveCount(0);
  await conferirAoLado(pagina, endereco);
  expect(caminhoDa(pagina)).toBe(endereco);
  expect(await pagina.evaluate(() => window.__deslizou)).toBe(false);
});

test.describe('zoom de 200% em 1280 px', () => {
  // O navegador passa a ter 640 px de largura para o app.
  test.use({ viewport: { width: 640, height: 400 }, deviceScaleFactor: 2 });
  test('é o layout de celular: o registro abre em tela própria, e "Voltar" devolve a lista', async ({
    page: pagina,
  }) => {
    await entrarPeloComecar(pagina);
    await importarFicticios(pagina);
    await pagina.goto('/meu-diario');
    await linhasDe(pagina).first().click();
    await expect(botao(pagina, 'Voltar')).toBeVisible();
    await expect(colunaDe(pagina)).toHaveCount(0);
    await expect(pagina.getByTestId('barra-inferior')).toHaveCount(0);
    await botao(pagina, 'Voltar').click();
    await expect(linhasDe(pagina).first()).toBeVisible();
    await expect(pagina.getByTestId('barra-inferior')).toBeVisible();
  });
});

test.describe('movimento ao lado da lista', () => {
  // As duas partes do registro que entra: o cabeçalho e o resto.
  const medir = async (pagina) => {
    const partes = await pagina
      .getByTestId('registro-que-entra')
      .evaluateAll((elementos) =>
        elementos.map((elemento) => {
          const { transform, opacity } = getComputedStyle(elemento);
          return {
            transform,
            deslocamento: new DOMMatrix(transform).e,
            opacidade: Number(opacity),
          };
        }),
      );
    expect(partes).toHaveLength(2);
    expect(partes[1]).toEqual(partes[0]);
    return partes[0];
  };
  const noLugar = { transform: 'none', opacidade: 1 };

  test('entra com fade e 12 px, em 250 ms; o que abre a coluna já está no lugar', async ({
    page: pagina,
  }) => {
    await pagina.clock.install();
    await abrirODiario(pagina, 1280);
    await pausarORelogio(pagina);
    expect(await medir(pagina)).toMatchObject(noLugar);
    const linha = linhasDe(pagina).nth(1);
    await linha.click();
    await conferirAoLado(pagina, await enderecoDe(linha));
    const quadros = await gravarQuadros(pagina, () => medir(pagina), 25);
    expect(quadros[0]).toMatchObject({ deslocamento: 12, opacidade: 0 });
    for (const progressoDe of [
      ({ opacidade }) => opacidade,
      ({ deslocamento }) => 1 - deslocamento / 12,
    ])
      expect(
        andaNaCurva(quadros, progressoDe, {
          duracao: 250,
          curva: curvas.saida,
        }),
      ).toBe(true);
    expect(quadros.at(-1)).toMatchObject(noLugar);
    await expect(linha).toBeFocused();
  });

  test('com "reduzir movimento", o registro aparece na hora, também se a preferência mudar com o app aberto', async ({
    page: pagina,
  }) => {
    await pagina.clock.install();
    await pagina.emulateMedia({ reducedMotion: 'reduce' });
    await abrirODiario(pagina, 1280);
    await pausarORelogio(pagina);
    const escolher = async (ordem) => {
      const linha = linhasDe(pagina).nth(ordem);
      await linha.click();
      await conferirAoLado(pagina, await enderecoDe(linha));
    };
    await escolher(1);
    for (const doQuadro of await gravarQuadros(pagina, () => medir(pagina), 5))
      expect(doQuadro).toMatchObject(noLugar);

    await pagina.emulateMedia({ reducedMotion: 'no-preference' });
    await escolher(2);
    await pagina.clock.runFor(48);
    const noMeio = await medir(pagina);
    expect(noMeio.deslocamento).toBeGreaterThan(0);
    expect(noMeio.opacidade).toBeLessThan(1);
    await pagina.emulateMedia({ reducedMotion: 'reduce' });
    await andarAte(pagina, async () =>
      expect(await medir(pagina)).toMatchObject(noLugar),
    );
  });
});

test.describe('movimento em tela própria', () => {
  const medir = (pagina) =>
    pagina.evaluate(() => {
      const achar = (id) => document.querySelector(`[data-testid="${id}"]`);
      const ler = (elemento) => {
        if (!elemento) return null;
        const { transform, opacity } = getComputedStyle(elemento);
        return {
          parteDeslocada: new DOMMatrix(transform).e / elemento.offsetWidth,
          opacidade: Number(opacity),
          transform,
          inerte: elemento.inert,
          fim: elemento.getBoundingClientRect().bottom,
        };
      };
      const barra = achar('barra-inferior');
      return {
        entrando: ler(achar('tela-da-area')),
        saindo: ler(achar('tela-saindo')),
        barra: barra && {
          topo: barra.getBoundingClientRect().top,
          inerte: barra.inert,
          marcada: barra.querySelector('[aria-current]')?.textContent,
        },
      };
    });
  // Na primeira visita a troca espera o código da tela chegar: aqui o registro já
  // foi aberto uma vez.
  const preparar = async (pagina, largura) => {
    await abrirODiario(pagina, largura);
    await linhasDe(pagina).first().click();
    await botao(pagina, 'Voltar').click();
    await expect(linhasDe(pagina).first()).toBeVisible();
    await expect(pagina.getByTestId('tela-saindo')).toHaveCount(0);
    await pausarORelogio(pagina);
  };
  const altoDaBarra = altura - 68;

  for (const largura of [390, 1080])
    test(`${largura} px: entra da direita em 460 ms enquanto a lista recua, e volta em 320 ms`, async ({
      page: pagina,
    }) => {
      await pagina.clock.install();
      await preparar(pagina, largura);
      const comBarra = largura === 390;
      const barraParada = comBarra
        ? { topo: altoDaBarra, inerte: true, marcada: 'Diário' }
        : null;

      await linhasDe(pagina).nth(1).click();
      await expect(pagina.getByTestId('tela-saindo')).toHaveCount(1);
      // O movimento espera o registro, e a leitura do banco não segue o relógio
      // simulado: sem ele na tela, parte dos quadros gravados seria de espera.
      await expect(
        pagina.getByTestId('tela-da-area').getByRole('heading', { level: 1 }),
      ).toBeAttached();
      const abrindo = await gravarQuadros(pagina, () => medir(pagina), 40);
      expect(abrindo[0].entrando.parteDeslocada).toBeCloseTo(1, 2);
      expect(
        andaNaCurva(abrindo, ({ entrando }) => 1 - entrando.parteDeslocada, {
          duracao: 460,
          curva: curvas.folha,
        }),
      ).toBe(true);
      for (const { entrando, saindo, barra } of abrindo) {
        if (!saindo) continue;
        expect(saindo.parteDeslocada).toBeCloseTo(
          -0.28 * (1 - entrando.parteDeslocada),
          2,
        );
        expect(saindo.inerte).toBe(true);
        // O registro cobre a barra, que fica parada; a lista acaba onde ela começa.
        expect(entrando.fim).toBe(altura);
        expect(saindo.fim).toBe(comBarra ? altoDaBarra : altura);
        expect(barra).toEqual(barraParada);
      }
      expect(abrindo.at(-1)).toMatchObject({
        saindo: null,
        barra: null,
        entrando: { transform: 'none', opacidade: 1, fim: altura },
      });
      await andarAte(pagina, () =>
        expect(
          pagina.getByRole('main').getByRole('heading', { level: 1 }),
        ).toBeFocused({ timeout: 50 }),
      );

      await botao(pagina, 'Voltar').click();
      await expect(pagina.getByTestId('tela-saindo')).toHaveCount(1);
      const voltando = await gravarQuadros(pagina, () => medir(pagina), 40);
      expect(voltando[0].entrando.parteDeslocada).toBeCloseTo(-0.28, 2);
      expect(
        andaNaCurva(
          voltando,
          ({ entrando }) => 1 + entrando.parteDeslocada / 0.28,
          { duracao: 320, curva: curvas.folha },
        ),
      ).toBe(true);
      for (const { entrando, saindo, barra } of voltando) {
        if (saindo) expect(saindo.fim).toBe(altura);
        expect(entrando.fim).toBe(comBarra ? altoDaBarra : altura);
        expect(barra?.topo).toBe(comBarra ? altoDaBarra : undefined);
      }
      expect(voltando.at(-1)).toMatchObject({
        saindo: null,
        entrando: { transform: 'none', opacidade: 1 },
      });
    });

  test('o cartão ligado abre por cima do registro, e "Voltar" devolve o de antes', async ({
    page: pagina,
  }) => {
    await pagina.clock.install();
    await preparar(pagina, 390);
    const comLigacao = listaDe(pagina)
      .getByRole('link', { name: /^Retorno da escolha de/ })
      .first();
    const endereco = await enderecoDe(comLigacao);
    const saindoDe = pagina.getByTestId('tela-saindo');
    const assentar = async () => {
      await expect(saindoDe).toHaveCount(1);
      await andarAte(pagina, async () =>
        expect(await saindoDe.count()).toBe(0),
      );
    };
    await comLigacao.click();
    await assentar();
    await pagina.getByRole('link', { name: /^Escolha deste retorno/ }).click();
    await expect(saindoDe).toHaveCount(1);
    const { entrando, saindo, barra } = await medir(pagina);
    expect(entrando.parteDeslocada).toBeCloseTo(1, 2);
    expect(saindo.parteDeslocada).toBeCloseTo(0, 2);
    // Entre dois registros não há barra: os dois a cobrem.
    expect(barra).toBeNull();
    await assentar();
    await expect(titulo(pagina, 'Escolha')).toBeVisible();
    await botao(pagina, 'Voltar').click();
    await assentar();
    expect(caminhoDa(pagina)).toBe(endereco);
    await expect(titulo(pagina, 'Retorno')).toBeVisible();
  });

  test('com "reduzir movimento", troca na hora, também se a preferência mudar no meio', async ({
    page: pagina,
  }) => {
    await pagina.clock.install();
    await preparar(pagina, 390);
    await linhasDe(pagina).nth(1).click();
    await expect(pagina.getByTestId('tela-saindo')).toHaveCount(1);
    await pagina.clock.runFor(100);
    expect((await medir(pagina)).entrando.parteDeslocada).toBeGreaterThan(0.05);
    await pagina.emulateMedia({ reducedMotion: 'reduce' });
    const assentado = {
      saindo: null,
      barra: null,
      entrando: { transform: 'none', opacidade: 1 },
    };
    await andarAte(pagina, async () =>
      expect(await medir(pagina)).toMatchObject(assentado),
    );

    // Do clique até a tela nova estar pronta, nenhum quadro no meio do caminho.
    const chegarNaHora = async (conferir) => {
      const vistos = [];
      await andarAte(pagina, async () => {
        const doQuadro = await medir(pagina);
        vistos.push(doQuadro);
        await conferir(doQuadro);
      });
      for (const { saindo, entrando } of vistos) {
        expect(saindo).toBeNull();
        expect(entrando).toMatchObject({ transform: 'none', opacidade: 1 });
      }
    };
    await botao(pagina, 'Voltar').click();
    await chegarNaHora(async ({ barra }) => {
      expect(barra).toMatchObject({ topo: altoDaBarra, inerte: false });
      expect(await linhasDe(pagina).count()).toBeGreaterThan(1);
    });
    await linhasDe(pagina).nth(1).click();
    await chegarNaHora(async (doQuadro) => {
      expect(doQuadro).toMatchObject(assentado);
      expect(await botao(pagina, 'Voltar').count()).toBe(1);
    });
  });
});
