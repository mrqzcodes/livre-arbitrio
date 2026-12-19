// Prova da Reanimated (RD-01) no build de produção, com a CSP do vercel.json.
// Roda com `npm run prova-de-movimento` em app/: faz um build à parte, em
// app/prova/dist, com o catálogo dentro. O build publicado (app/dist) não leva
// nada disso. Fora do CI, como o bateria.e2e.mjs.
// O apoio reprova qualquer erro ou aviso do console, o que inclui hidratação.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  cspDeVercelJson,
  cspDoDist,
  erroDeCatalogo,
} from '../../scripts/verificar-dist.mjs';
import { expect, test } from './apoio.mjs';
import { entrarPeloComecar } from './passos.mjs';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..', '..');

async function abrirCatalogo(pagina) {
  await pagina.addInitScript(() => {
    window.violacoesDaCsp = [];
    document.addEventListener('securitypolicyviolation', (evento) =>
      window.violacoesDaCsp.push(
        `${evento.violatedDirective} ${evento.sourceFile}`,
      ),
    );
  });
  await entrarPeloComecar(pagina);
  await pagina.goto('/catalogo');
  // O catálogo repete a seção nos dois temas: a prova usa a primeira.
  const secao = pagina.getByTestId('movimento').first();
  await secao.scrollIntoViewIfNeeded();
  return secao;
}

// Lê, a cada quadro, o que está na tela para os elementos pedidos.
async function gravar(secao, ids) {
  await secao.evaluate((elementoDaSecao, idsPedidos) => {
    window.quadros = [];
    const ler = () => {
      const quadro = {
        larguraQueSobra:
          document.documentElement.scrollWidth - window.innerWidth,
      };
      for (const id of idsPedidos) {
        quadro[id] = [
          ...elementoDaSecao.querySelectorAll(`[data-testid="${id}"]`),
        ].map((elemento) => {
          const estilo = getComputedStyle(elemento);
          const matriz = new DOMMatrix(estilo.transform);
          return {
            esquerda: matriz.e,
            topo: matriz.f,
            escala: matriz.a,
            opacidade: Number(estilo.opacity),
            largura: elemento.offsetWidth,
            rolagem: elemento.scrollLeft,
            texto: elemento.textContent,
            nome: elemento.getAttribute('aria-label'),
            escondido: elemento.getAttribute('aria-hidden') === 'true',
            inerte: elemento.inert,
          };
        });
      }
      window.quadros.push(quadro);
      window.leitura = requestAnimationFrame(ler);
    };
    cancelAnimationFrame(window.leitura);
    ler();
  }, ids);
}

const quadrosGravados = (pagina) =>
  pagina.evaluate(() => {
    cancelAnimationFrame(window.leitura);
    return window.quadros;
  });

const estaEntre = (numero, menor, maior) =>
  numero > menor + 0.01 && numero < maior - 0.01;

const escalaDe = (elemento) =>
  elemento.evaluate(
    (elementoDaPagina) =>
      Math.round(
        new DOMMatrix(getComputedStyle(elementoDaPagina).transform).a * 1000,
      ) / 1000,
  );

test.afterEach(async ({ page: pagina }) => {
  expect(
    await pagina.evaluate(() => window.violacoesDaCsp ?? []),
    'violações da CSP',
  ).toEqual([]);
});

test('o HTML da prova não tem atributo style e cabe na CSP publicada', async () => {
  const pastaDaProva = join(raiz, process.env.PASTA_DO_SITE);
  const { csp, erros } = cspDoDist(pastaDaProva);
  const publicada = cspDeVercelJson(
    JSON.parse(readFileSync(join(raiz, 'vercel.json'), 'utf8')),
  ).value;
  expect(erros).toEqual([]);
  expect(csp).toBe(publicada);
  expect(publicada).not.toContain('unsafe');
  // Controle: o verificador do build publicado reconhece o catálogo num build
  // de verdade.
  expect(erroDeCatalogo(pastaDaProva)).toBeTruthy();
});

for (const largura of [320, 1280]) {
  test.describe(`com movimento, ${largura} px`, () => {
    test.use({ viewport: { width: largura, height: 800 } });

    test('pressão encolhe a 0,94 e volta', async ({ page: pagina }) => {
      const secao = await abrirCatalogo(pagina);
      const botao = secao.getByTestId('movimento-pressao');
      await gravar(secao, ['movimento-pressao']);
      await botao.hover();
      await pagina.mouse.down();
      await expect.poll(() => escalaDe(botao)).toBe(0.94);
      await pagina.mouse.up();
      await expect.poll(() => escalaDe(botao)).toBe(1);
      const quadros = await quadrosGravados(pagina);
      expect(
        quadros.some((quadro) =>
          estaEntre(quadro['movimento-pressao'][0].escala, 0.94, 1),
        ),
      ).toBe(true);
    });

    test('a vista antiga sai enquanto a nova entra', async ({
      page: pagina,
    }) => {
      const secao = await abrirCatalogo(pagina);
      await gravar(secao, [
        'movimento-vista',
        'movimento-vista-saindo',
        'movimento-quadro-da-vista',
      ]);
      await secao
        .getByRole('button', { name: 'Trocar vista de demonstração' })
        .click();
      await expect(secao.getByTestId('movimento-vista')).toContainText(
        'Calendário',
      );
      await expect(secao.getByTestId('movimento-vista-saindo')).toHaveCount(0);
      const quadros = await quadrosGravados(pagina);

      const juntas = quadros.filter(
        (quadro) => quadro['movimento-vista-saindo'].length === 1,
      );
      expect(juntas.length).toBeGreaterThan(2);
      for (const quadro of juntas) {
        // Só a nova existe para o leitor de tela e para o Tab.
        expect(quadro['movimento-vista']).toHaveLength(1);
        const [nova] = quadro['movimento-vista'];
        const [antiga] = quadro['movimento-vista-saindo'];
        expect(nova.texto).toContain('Calendário');
        expect([nova.escondido, nova.inerte]).toEqual([false, false]);
        expect(antiga.texto).toContain('Lista');
        expect([antiga.escondido, antiga.inerte]).toEqual([true, true]);
      }
      // As duas andam a largura inteira, para o mesmo lado.
      const noMeio = juntas.filter((quadro) => {
        const [nova] = quadro['movimento-vista'];
        const [antiga] = quadro['movimento-vista-saindo'];
        return (
          estaEntre(nova.esquerda, 0, nova.largura) &&
          estaEntre(antiga.esquerda, -antiga.largura, 0)
        );
      });
      expect(noMeio.length).toBeGreaterThan(0);
      for (const quadro of quadros) {
        expect(quadro.larguraQueSobra).toBeLessThanOrEqual(0);
        expect(quadro['movimento-quadro-da-vista'][0].rolagem).toBe(0);
      }
    });

    test('trocar de vista no meio do caminho volta sem salto', async ({
      page: pagina,
    }) => {
      const secao = await abrirCatalogo(pagina);
      const botao = secao.getByRole('button', {
        name: 'Trocar vista de demonstração',
      });
      await botao.dblclick();
      await expect(secao.getByTestId('movimento-vista-saindo')).toHaveCount(0);
      await expect(secao.getByTestId('movimento-vista')).toHaveCount(1);
      await expect(secao.getByTestId('movimento-vista')).toContainText('Lista');
      await expect(secao.getByTestId('movimento-vista')).toHaveCSS(
        'opacity',
        '1',
      );
    });

    test('até 7 itens entram em sequência', async ({ page: pagina }) => {
      const secao = await abrirCatalogo(pagina);
      await gravar(secao, ['movimento-item']);
      await secao
        .getByRole('button', { name: 'Repetir sequência de demonstração' })
        .click();
      await expect
        .poll(() =>
          pagina.evaluate(() => {
            const itens = window.quadros.at(-1)['movimento-item'];
            return (
              window.quadros.some(
                (quadro) => quadro['movimento-item'][6]?.opacidade < 0.1,
              ) && itens.every((item) => item.opacidade === 1)
            );
          }),
        )
        .toBe(true);
      const itens = (await quadrosGravados(pagina)).map(
        (quadro) => quadro['movimento-item'],
      );
      // Em algum quadro o primeiro já vai à frente do sétimo.
      expect(
        itens.some(
          (quadro) =>
            estaEntre(quadro[0].opacidade, 0, 1.02) &&
            quadro[0].opacidade > quadro[6].opacidade &&
            quadro[0].topo < quadro[6].topo,
        ),
      ).toBe(true);
      // Do oitavo em diante, nada se move.
      expect(
        itens.every(
          (quadro) => quadro[7].opacidade === 1 && quadro[7].topo === 0,
        ),
      ).toBe(true);
    });

    test('a barra anda e o número conta junto', async ({ page: pagina }) => {
      const secao = await abrirCatalogo(pagina);
      await gravar(secao, [
        'movimento-valor',
        'movimento-barra',
        'movimento-numero',
      ]);
      await secao
        .getByRole('button', { name: 'Trocar valor de demonstração' })
        .click();
      await expect(secao.getByTestId('movimento-numero')).toHaveText(
        'Leve 25% · Pesado 75%',
      );
      const quadros = await quadrosGravados(pagina);
      const numeros = new Set();
      for (const quadro of quadros) {
        const [barra] = quadro['movimento-barra'];
        const naBarra = 100 + (barra.esquerda / barra.largura) * 100;
        const naTela = Number(/\d+/.exec(quadro['movimento-numero'][0].texto));
        numeros.add(naTela);
        // O React escreve o número no quadro seguinte ao da barra.
        expect(Math.abs(naBarra - naTela)).toBeLessThan(12);
        // O leitor de tela nunca lê um valor do meio.
        expect(['Leve 62% e Pesado 38%', 'Leve 25% e Pesado 75%']).toContain(
          quadro['movimento-valor'][0].nome,
        );
      }
      expect(numeros.size).toBeGreaterThan(4);
    });

    test('a folha sobe, a tela de trás encolhe, e as duas voltam', async ({
      page: pagina,
    }) => {
      const secao = await abrirCatalogo(pagina);
      const folha = secao.getByTestId('movimento-folha');
      const telaDeTras = secao.getByTestId('movimento-tela-de-tras');
      await gravar(secao, ['movimento-folha', 'movimento-tela-de-tras']);
      await secao
        .getByRole('button', { name: 'Abrir folha de demonstração' })
        .click();
      await expect.poll(() => escalaDe(telaDeTras)).toBe(0.9);
      await expect(telaDeTras).toHaveJSProperty('inert', true);
      const quadros = await quadrosGravados(pagina);
      expect(
        quadros.some(
          (quadro) =>
            quadro['movimento-folha'].length === 1 &&
            estaEntre(quadro['movimento-folha'][0].topo, 0, 120) &&
            estaEntre(quadro['movimento-tela-de-tras'][0].escala, 0.9, 1),
        ),
      ).toBe(true);

      await secao
        .getByRole('button', { name: 'Fechar folha de demonstração' })
        .click();
      await expect(folha).toHaveCount(0);
      expect(await escalaDe(telaDeTras)).toBe(1);
      await expect(telaDeTras).toHaveJSProperty('inert', false);
    });

    test('o título acompanha a rolagem', async ({ page: pagina }) => {
      const secao = await abrirCatalogo(pagina);
      const titulo = secao.getByTestId('movimento-titulo-da-rolagem');
      const rolar = (topo) =>
        secao
          .getByTestId('movimento-rolagem')
          .evaluate((areaDeRolagem, destino) => {
            areaDeRolagem.scrollTop = destino;
          }, topo);
      await rolar(40);
      await expect.poll(() => escalaDe(titulo)).toBe(0.85);
      await rolar(200);
      await expect.poll(() => escalaDe(titulo)).toBe(0.7);
      await rolar(0);
      await expect.poll(() => escalaDe(titulo)).toBe(1);
    });

    test('a área de rolagem recebe o foco, mostra o anel e rola pelo teclado', async ({
      page: pagina,
    }) => {
      const secao = await abrirCatalogo(pagina);
      const rolagem = secao.getByTestId('movimento-rolagem');
      // A sequência de Tab até ela começa no botão da folha, logo acima.
      await secao
        .getByRole('button', { name: 'Abrir folha de demonstração' })
        .focus();
      await pagina.keyboard.press('Tab');
      await expect(rolagem).toBeFocused();
      await expect(rolagem).toHaveCSS('outline-style', 'solid');
      await pagina.keyboard.press('End');
      await expect
        .poll(() => escalaDe(secao.getByTestId('movimento-titulo-da-rolagem')))
        .toBe(0.7);
    });

    test('os recursos que criam <style> passam na CSP e se movem', async ({
      page: pagina,
    }) => {
      const secao = await abrirCatalogo(pagina);
      const alternar = secao.getByRole('button', {
        name: 'Alternar recursos de demonstração',
      });
      const ids = [
        'movimento-entering',
        'movimento-transicao-css',
        'movimento-animacao-css',
      ];
      await gravar(secao, ids);
      await alternar.click();
      for (const id of ids) {
        await expect(secao.getByTestId(id)).toHaveCSS('opacity', '1');
      }
      const quadros = await quadrosGravados(pagina);
      for (const id of ids) {
        expect(
          quadros.some((quadro) =>
            estaEntre(quadro[id][0]?.opacidade ?? 0, 0, 1),
          ),
          id,
        ).toBe(true);
      }
      await alternar.click();
      await expect(secao.getByTestId('movimento-entering')).toHaveCount(0);
    });

    test('a onda das baterias segue em CSS puro', async ({ page: pagina }) => {
      await abrirCatalogo(pagina);
      expect(
        await pagina
          .getByTestId('onda')
          .first()
          .evaluate((desenhoDaOnda) =>
            desenhoDaOnda
              .getAnimations()
              .map((animacao) => [
                animacao instanceof CSSAnimation,
                animacao.playState,
              ]),
          ),
      ).toEqual([[true, 'running']]);
    });
  });
}

test.describe('com "reduzir movimento"', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('o estado final aparece na hora', async ({ page: pagina }) => {
    const secao = await abrirCatalogo(pagina);
    await gravar(secao, [
      'movimento-vista-saindo',
      'movimento-vista',
      'movimento-item',
      'movimento-numero',
      'movimento-barra',
      'movimento-folha',
      'movimento-tela-de-tras',
      'movimento-titulo-da-rolagem',
      'movimento-entering',
      'movimento-transicao-css',
      'movimento-animacao-css',
    ]);
    for (const nome of [
      'Trocar vista de demonstração',
      'Repetir sequência de demonstração',
      'Trocar valor de demonstração',
      'Abrir folha de demonstração',
      'Alternar recursos de demonstração',
    ]) {
      await secao.getByRole('button', { name: nome }).click();
    }
    const rolar = (topo) =>
      secao
        .getByTestId('movimento-rolagem')
        .evaluate((areaDeRolagem, destino) => {
          areaDeRolagem.scrollTop = destino;
        }, topo);
    // No meio do trecho, onde com movimento o título teria 0,85, ele não muda.
    await rolar(40);
    await pagina.waitForFunction(() => window.quadros.length > 3);
    expect(
      await escalaDe(secao.getByTestId('movimento-titulo-da-rolagem')),
    ).toBe(1);
    await rolar(200);
    await expect(secao.getByTestId('movimento-numero')).toHaveText(
      'Leve 25% · Pesado 75%',
    );
    await expect
      .poll(() => escalaDe(secao.getByTestId('movimento-tela-de-tras')))
      .toBe(0.9);
    await expect(secao.getByTestId('movimento-transicao-css')).toHaveCSS(
      'opacity',
      '1',
    );
    await expect
      .poll(() => escalaDe(secao.getByTestId('movimento-titulo-da-rolagem')))
      .toBe(0.7);
    const quadros = await quadrosGravados(pagina);
    const valores = (id, campo) => [
      ...new Set(
        quadros.flatMap((quadro) =>
          quadro[id].map((elemento) =>
            typeof elemento[campo] === 'number'
              ? Math.round(elemento[campo] * 100) / 100
              : elemento[campo],
          ),
        ),
      ),
    ];
    expect(valores('movimento-vista-saindo', 'texto')).toEqual([]);
    expect(valores('movimento-vista', 'esquerda')).toEqual([0]);
    expect(valores('movimento-item', 'opacidade')).toEqual([1]);
    expect(valores('movimento-item', 'topo')).toEqual([0]);
    expect(valores('movimento-numero', 'texto')).toEqual([
      'Leve 62% · Pesado 38%',
      'Leve 25% · Pesado 75%',
    ]);
    expect(valores('movimento-barra', 'esquerda')).toHaveLength(2);
    expect(valores('movimento-folha', 'topo')).toEqual([0]);
    expect(valores('movimento-tela-de-tras', 'escala')).toEqual([1, 0.9]);
    // Sem tamanhos do meio: só o inicial e o final.
    expect(valores('movimento-titulo-da-rolagem', 'escala')).toEqual([1, 0.7]);
    expect(valores('movimento-entering', 'opacidade')).toEqual([1]);
    expect(valores('movimento-transicao-css', 'opacidade')).toEqual([0.5, 1]);
    expect(valores('movimento-animacao-css', 'opacidade')).toEqual([1]);
  });
});

// Conferência visual: a folha aberta, a barra no valor novo e a vista trocada.
// Saem em capturas/, na raiz (fora do git), com o nome no formato do
// scripts/capturas.mjs.
for (const largura of [320, 1280]) {
  test.describe(`capturas, ${largura} px`, () => {
    test.use({ viewport: { width: largura, height: 1700 } });

    for (const [ordem, tema] of ['claro', 'escuro'].entries()) {
      test(`seção no tema ${tema}`, async ({ page: pagina }) => {
        await abrirCatalogo(pagina);
        const secao = pagina.getByTestId('movimento').nth(ordem);
        for (const nome of [
          'Trocar vista de demonstração',
          'Trocar valor de demonstração',
          'Abrir folha de demonstração',
        ]) {
          await secao.getByRole('button', { name: nome }).click();
        }
        await expect(secao.getByTestId('movimento-numero')).toHaveText(
          'Leve 25% · Pesado 75%',
        );
        await expect(secao.getByTestId('movimento-vista-saindo')).toHaveCount(
          0,
        );
        await expect
          .poll(() => escalaDe(secao.getByTestId('movimento-tela-de-tras')))
          .toBe(0.9);
        await secao.screenshot({
          path: join(raiz, 'capturas', `movimento-${largura}-${tema}.png`),
        });
      });
    }
  });
}
