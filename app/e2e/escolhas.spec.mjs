// RD-08 (#284): Escolhas e retornos no Chromium real e no build de produção. Só o
// que está perto da tela é desenhado; ao fechar um registro, a lista está onde
// estava; a escolha e o retorno ficam ligados por uma linha.
import { criarAuditor, prepararAxe } from './apoio-acessibilidade.mjs';
import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  importarFicticios,
  rolarEscolhasAte,
} from './passos.mjs';

test.use(fusoDosTestes);

const seletorDoCartao = 'a[href^="/registro?"]';
const secoes = ['Antes do prazo', 'Com retorno'];

async function abrirArea(
  pagina,
  contexto,
  { largura, altura, tema, quantidade },
) {
  await pagina.setViewportSize({ width: largura, height: altura });
  await pagina.emulateMedia({ colorScheme: tema });
  await fixarDataEHora(contexto, '2026-12-16T12:00:00-03:00');
  await entrarPeloComecar(pagina);
  await importarFicticios(pagina, quantidade);
  await pagina.goto('/escolhas-e-retornos');
  await expect(pagina.locator(seletorDoCartao).first()).toBeVisible();
  return pagina.getByTestId('lista-de-escolhas');
}

// A lista cresce conforme desenha: chega lá em mais de uma rolagem.
async function rolarAte(rolador, posicao) {
  await expect(async () => {
    await rolador.evaluate((elemento, alvo) => {
      elemento.scrollTop = alvo;
    }, posicao);
    expect(
      await rolador.evaluate((elemento) => elemento.scrollTop),
    ).toBeCloseTo(posicao, -1);
  }).toPass({ intervals: [100] });
}

test('com 1.000 registros, só os cartões perto da tela existem, do começo ao fim da lista', async ({
  page: pagina,
  context: contexto,
}) => {
  test.setTimeout(120_000);
  const rolador = await abrirArea(pagina, contexto, {
    largura: 390,
    altura: 844,
    tema: 'light',
    quantidade: 1000,
  });
  // O leitor de tela recebe o total da seção, e não o que está desenhado.
  const total = Number(
    await pagina.getByRole('listitem').first().getAttribute('aria-setsize'),
  );
  const contar = () =>
    pagina.evaluate((seletor) => {
      const { top: alto, bottom: baixo } = document
        .querySelector('[data-testid="lista-de-escolhas"]')
        .getBoundingClientRect();
      const cartoes = [...document.querySelectorAll(seletor)];
      return {
        elementos: document.querySelectorAll('*').length,
        cartoes: cartoes.length,
        naTela: cartoes.filter((cartao) => {
          const caixa = cartao.getBoundingClientRect();
          return caixa.bottom > alto && caixa.top < baixo;
        }).length,
      };
    }, seletorDoCartao);
  const conferir = async () => {
    const { elementos, cartoes, naTela } = await contar();
    expect(naTela, 'cartões na tela').toBeGreaterThan(2);
    // Cabem sete janelas: três antes, a da vez e três depois.
    expect(cartoes, 'cartões desenhados').toBeLessThan(90);
    expect(elementos, 'elementos na página').toBeLessThan(2000);
  };
  await conferir();

  const titulosVistos = new Set();
  const lerTitulos = async () => {
    for (const titulo of await pagina
      .getByRole('heading', { level: 2 })
      .allTextContents())
      titulosVistos.add(titulo);
  };
  await lerTitulos();
  let fim = false;
  while (!fim) {
    fim = await rolador.evaluate(async (elemento) => {
      elemento.scrollTop += 2000;
      await new Promise((seguir) => setTimeout(seguir, 150));
      return (
        elemento.scrollTop + elemento.clientHeight >= elemento.scrollHeight - 1
      );
    });
    await lerTitulos();
  }
  await conferir();
  expect([...titulosVistos]).toEqual([
    'Aguardando preenchimento do retorno',
    ...secoes,
  ]);
  expect(total).toBeGreaterThan(20);
  // O último item da lista é o último da seção dele.
  const ultimo = pagina.getByRole('listitem').last();
  expect(await ultimo.getAttribute('aria-posinset')).toBe(
    await ultimo.getAttribute('aria-setsize'),
  );
});

for (const [largura, altura] of [
  [390, 844],
  [1280, 800],
])
  test(`${largura} px: ao voltar de um registro e ao apagá-lo, a lista está onde estava, sem mostrar o alto antes`, async ({
    page: pagina,
    context: contexto,
  }) => {
    test.setTimeout(90_000);
    const rolador = await abrirArea(pagina, contexto, {
      largura,
      altura,
      tema: 'light',
      quantidade: 200,
    });
    await rolarAte(rolador, 3000);
    // A posição é guardada no fim da rolagem, e a janela termina de desenhar.
    await pagina.waitForTimeout(500);
    const naTela = () =>
      rolador.evaluate((elemento, seletor) => {
        const { top: alto } = elemento.getBoundingClientRect();
        const cartao = [...elemento.querySelectorAll(seletor)].find(
          (link) => link.getBoundingClientRect().top > alto + 8,
        );
        return {
          endereco: cartao.getAttribute('href'),
          topoNaTela: Math.round(cartao.getBoundingClientRect().top),
          rolagem: Math.round(elemento.scrollTop),
        };
      }, seletorDoCartao);
    const gravar = () =>
      pagina.evaluate((seletor) => {
        window.__quadros = [];
        const cadaQuadro = () => {
          const elemento = document.querySelector(
            '[data-testid="lista-de-escolhas"]',
          );
          if (elemento?.querySelector(seletor))
            window.__quadros.push(Math.round(elemento.scrollTop));
          requestAnimationFrame(cadaQuadro);
        };
        requestAnimationFrame(cadaQuadro);
      }, seletorDoCartao);
    const conferirPosicao = async (rolagem) => {
      await expect(pagina).toHaveURL(/\/escolhas-e-retornos$/);
      await expect(rolador.getByRole('link').first()).toBeAttached();
      await pagina.waitForTimeout(700);
      expect(
        await pagina.evaluate(() => [...new Set(window.__quadros)]),
        'nenhum quadro em outra posição',
      ).toEqual([rolagem]);
    };

    const antes = await naTela();
    const abrir = async () => {
      await pagina.locator(`a[href="${antes.endereco}"]`).click();
      await expect(
        pagina.getByRole('button', { name: 'Apagar registro' }),
      ).toBeVisible();
      await gravar();
    };
    await abrir();
    await pagina.getByRole('button', { name: 'Voltar' }).click();
    await conferirPosicao(antes.rolagem);
    expect(await naTela()).toEqual(antes);
    // Voltar não guarda o conjunto maior de cartões: a rolagem o solta.
    await rolador.hover();
    await pagina.mouse.wheel(0, 200);
    await expect
      .poll(() => pagina.locator(seletorDoCartao).count())
      .toBeLessThan(90);
    await pagina.mouse.wheel(0, -200);
    await expect.poll(async () => (await naTela()).rolagem).toBe(antes.rolagem);
    await pagina.waitForTimeout(500);

    await abrir();
    await pagina.getByRole('button', { name: 'Apagar registro' }).click();
    await expect(pagina).toHaveURL(/\/registro\/apagar/);
    await pagina
      .getByRole('button', { name: /^Apagar (registro|escolha|retorno)/ })
      .click();
    // Antes do resto: o aviso some sozinho (VF-25).
    await expect(pagina.getByRole('status')).toContainText(/apagad/);
    await conferirPosicao(antes.rolagem);
    await expect(pagina.locator(`a[href="${antes.endereco}"]`)).toHaveCount(0);
  });

test('Tab passa do que estava desenhado ao abrir, sem pular cartão nem perder o foco, e Shift+Tab refaz o caminho', async ({
  page: pagina,
  context: contexto,
}) => {
  test.setTimeout(90_000);
  await abrirArea(pagina, contexto, {
    largura: 390,
    altura: 844,
    tema: 'light',
    quantidade: 200,
  });
  const cartoes = pagina.locator(seletorDoCartao);
  const quantosAPercorrer = (await cartoes.count()) * 3;
  // O cartão com o foco. Nulo no "Responder", que fica fora do link.
  const cartaoFocado = () =>
    pagina.evaluate((seletor) => {
      const cartao = document.activeElement.closest(seletor);
      if (!cartao) return null;
      const lista = document.querySelector('[data-testid="lista-de-escolhas"]');
      const caixaDaLista = lista.getBoundingClientRect();
      const caixaDoCartao = cartao.getBoundingClientRect();
      const item = cartao.closest('[role="listitem"]');
      return {
        endereco: cartao.getAttribute('href'),
        lugar: Number(item.getAttribute('aria-posinset')),
        total: Number(item.getAttribute('aria-setsize')),
        inteiroNaTela:
          caixaDoCartao.top >= caixaDaLista.top - 1 &&
          caixaDoCartao.bottom <= caixaDaLista.bottom + 1,
      };
    }, seletorDoCartao);
  const percorrer = async (tecla) => {
    const vistos = [await cartaoFocado()];
    // Entre dois cartões há no máximo um "Responder".
    for (
      let toque = 0;
      vistos.length < quantosAPercorrer && toque < quantosAPercorrer * 2;
      toque += 1
    ) {
      await pagina.keyboard.press(tecla);
      // Como quem segura a tecla: cerca de 30 toques por segundo.
      await pagina.waitForTimeout(33);
      const cartao = await cartaoFocado();
      if (cartao) vistos.push(cartao);
    }
    return vistos;
  };

  await cartoes.first().focus();
  const naIda = await percorrer('Tab');
  expect(naIda).toHaveLength(quantosAPercorrer);
  for (const [indice, cartao] of naIda.entries()) {
    expect(cartao.inteiroNaTela, `cartão ${indice}`).toBe(true);
    if (indice === 0) continue;
    const anterior = naIda[indice - 1];
    // O retorno fica no mesmo item da escolha; depois da última, outra seção.
    const lugaresPossiveis =
      anterior.lugar === anterior.total
        ? [anterior.lugar, 1]
        : [anterior.lugar, anterior.lugar + 1];
    expect(lugaresPossiveis, `cartão ${indice}`).toContain(cartao.lugar);
    expect(cartao.endereco).not.toBe(anterior.endereco);
  }
  const naVolta = await percorrer('Shift+Tab');
  expect(naVolta.map(({ endereco }) => endereco)).toEqual(
    naIda.map(({ endereco }) => endereco).reverse(),
  );
  for (const [indice, { inteiroNaTela }] of naVolta.entries())
    expect(inteiroNaTela, `volta, cartão ${indice}`).toBe(true);
});

for (const tema of ['light', 'dark'])
  for (const largura of [320, 390, 1280])
    test(`${largura} px, tema ${tema}: a linha vai da escolha ao retorno dela, na coluna dos ícones`, async ({
      page: pagina,
      context: contexto,
    }) => {
      test.setTimeout(60_000);
      await prepararAxe(contexto);
      await abrirArea(pagina, contexto, {
        largura,
        altura: 844,
        tema,
        quantidade: 200,
      });
      const linha = pagina.getByTestId('linha-de-ligacao').first();
      await rolarEscolhasAte(pagina, linha);
      const medida = await linha.evaluate((elemento) => {
        const item = elemento.closest('[role="listitem"]');
        const [escolha, retorno] = [...item.querySelectorAll('a')];
        const icone = escolha.querySelector('svg').getBoundingClientRect();
        const caixa = elemento.getBoundingClientRect();
        return {
          nomes: [escolha.ariaLabel, retorno.ariaLabel],
          deCima: caixa.top - escolha.getBoundingClientRect().bottom,
          deBaixo: retorno.getBoundingClientRect().top - caixa.bottom,
          doIcone: caixa.left + caixa.width / 2 - icone.left - icone.width / 2,
          largura: caixa.width,
          escondida: elemento.closest('[aria-hidden="true"]') !== null,
        };
      });
      expect(medida.nomes[0]).toMatch(/^Escolha · /);
      expect(medida.nomes[1]).toMatch(/^Retorno · /);
      expect(medida.deCima).toBeCloseTo(0, 0);
      expect(medida.deBaixo).toBeCloseTo(0, 0);
      expect(Math.abs(medida.doIcone)).toBeLessThanOrEqual(1);
      expect(medida.largura).toBe(2);
      expect(medida.escondida, 'decorativa').toBe(true);
      // Com a lista no meio: ao abrir, o acessibilidade.spec só vê a primeira
      // seção. A exceção é a mesma de lá, nas mesmas larguras.
      if (largura === 390) return;
      const auditor = criarAuditor({
        pagina,
        configuracao: `${largura} px, ${tema}`,
        largura,
        excecoes: [
          {
            regra: 'label-content-name-mismatch',
            alvo: /<a [^>]*aria-label="(Escolha|Retorno) · [^"]*/,
            telas: ['Escolhas com retorno'],
            larguras: [320, 1280],
            issue: '#270',
            defeito:
              'Falso positivo do cartão da área, aceito pelo Eli e registrado na #270.',
          },
        ],
      });
      await auditor.auditar('Escolhas com retorno');
    });
