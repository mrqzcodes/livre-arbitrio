// VF-25 (#321): o aviso de apagado em pop-up, no Chromium real e no build de
// produção. À vista em qualquer posição da lista, sem cobrir a barra nem "Novo
// registro", sem mexer na rolagem nem no foco. Os tempos e a pausa, com o relógio
// parado, estão em src/telas/diario/testes/aviso-de-apagado.web.test.tsx.
import { criarAuditor, prepararAxe } from './apoio-acessibilidade.mjs';
import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fusoDosTestes,
  guardarRegistro,
  importarFicticios,
} from './passos.mjs';

test.use(fusoDosTestes);

const instante = new Date('2026-12-16T12:00:00-03:00');
const popUpDe = (pagina) => pagina.getByTestId('aviso-de-apagado');
// No celular, "Novo registro" está na barra, nas duas áreas. No computador, só em
// Meu diário.
const areas = [
  {
    rota: '/meu-diario',
    lista: 'lista-do-diario',
    titulo: 'Meu diário',
    novoRegistroNoComputador: 1,
  },
  {
    rota: '/escolhas-e-retornos',
    lista: 'lista-de-escolhas',
    titulo: 'Escolhas e retornos',
    novoRegistroNoComputador: 0,
  },
];

// O falso positivo do axe já aceito pelo Eli nos links dos registros (#270 e #280; o
// porquê está em acessibilidade.spec.mjs). O aviso não tem exceção.
const excecoes = [
  {
    regra: 'label-content-name-mismatch',
    alvo: /<a [^>]*aria-label="(Vivência|Escolha|Retorno)/,
    telas: 'todas',
    larguras: [320, 390, 1280],
    issue: '#270 e #280',
    defeito: 'O nome do link é o conteúdo com a pontuação do sistema.',
  },
];

// O temporizador nasce quando o aviso chega: repete o salto até ele agir.
const esperarSumir = (pagina) =>
  expect(async () => {
    await pagina.clock.fastForward(6000);
    await expect(popUpDe(pagina)).toHaveCount(0, { timeout: 500 });
  }).toPass();

async function confirmarOApagar(pagina, nome) {
  await expect(pagina).toHaveURL(/\/registro\/apagar/);
  await pagina.getByRole('button', { name: nome }).click();
}

const seCruzam = (primeira, segunda) =>
  primeira.x < segunda.x + segunda.width &&
  segunda.x < primeira.x + primeira.width &&
  primeira.y < segunda.y + segunda.height &&
  segunda.y < primeira.y + primeira.height;

for (const [largura, altura] of [
  [320, 640],
  [390, 844],
  [1280, 800],
])
  for (const tema of ['light', 'dark'])
    test(`${largura} px, ${tema}: no meio da lista, o aviso aparece à vista, não cobre nem desloca nada, e some`, async ({
      page: pagina,
      context: contexto,
    }) => {
      test.setTimeout(90_000);
      await pagina.setViewportSize({ width: largura, height: altura });
      await pagina.emulateMedia({ colorScheme: tema });
      await prepararAxe(contexto);
      await pagina.clock.install({ time: instante });
      await entrarPeloComecar(pagina);
      await importarFicticios(pagina, 60);
      const auditor = criarAuditor({
        pagina,
        configuracao: `${tema} ${largura} px`,
        largura,
        excecoes,
      });
      for (const { rota, lista, titulo, novoRegistroNoComputador } of areas) {
        await pagina.goto(rota);
        const rolador = pagina.getByTestId(lista);
        const links = rolador.locator('a[href^="/registro?"]');
        await expect(links.first()).toBeVisible();
        // A região do aviso já existe, vazia, antes de haver o que anunciar.
        const regiao = pagina.getByRole('status');
        await expect(regiao).toHaveCount(1);
        await expect(regiao).toHaveText('');
        await regiao.evaluate((elemento) => {
          window.__regiao = elemento;
        });

        const rolagem = () =>
          rolador.evaluate((elemento) => Math.round(elemento.scrollTop));
        const desenho = () =>
          rolador.evaluate((elemento) => ({
            posicao: Math.round(elemento.scrollTop),
            altura: elemento.scrollHeight,
            registros: [
              ...elemento.querySelectorAll('a[href^="/registro?"]'),
            ].map((link) => link.getAttribute('href')),
          }));
        // Só segue quando a lista já estava lá e nada muda depois que o relógio do app
        // passa do fim da rolagem, quando a posição é guardada.
        await expect(async () => {
          const desenhada = await desenho();
          if (desenhada.posicao !== 900)
            await rolador.evaluate((elemento) => {
              elemento.scrollTop = 900;
            });
          expect(desenhada.posicao).toBe(900);
          await pagina.clock.runFor(200);
          expect(await desenho()).toEqual(desenhada);
        }).toPass({ intervals: [100] });
        // O clique sai daqui, e não do Playwright, que pode rolar a lista até o link.
        const antes = await rolador.evaluate((elemento) => {
          const { top: alto } = elemento.getBoundingClientRect();
          const posicao = Math.round(elemento.scrollTop);
          [...elemento.querySelectorAll('a[href^="/registro?"]')]
            .find((link) => link.getBoundingClientRect().top > alto + 8)
            .click();
          return posicao;
        });
        expect(antes).toBeGreaterThan(0);
        await pagina.getByRole('button', { name: 'Apagar registro' }).click();
        await confirmarOApagar(pagina, /^Apagar (registro|escolha|retorno)/);

        const popUp = popUpDe(pagina);
        await expect(popUp).toHaveText(
          /^(Registro|Escolha|Retorno|Escolha e retorno) apagad[oa]s?\.$/,
        );
        // Com o mouse em cima, o tempo não corre: dá para conferir com calma.
        await popUp.hover();
        await pagina.clock.fastForward(60_000);
        await expect(popUp).toBeInViewport({ ratio: 1 });
        expect(
          await regiao.evaluate((elemento) => elemento === window.__regiao),
          'a mesma região, uma só na página',
        ).toBe(true);
        const caixa = await popUp.boundingBox();
        const novoRegistro = pagina.getByRole('button', {
          name: 'Novo registro',
        });
        const quantos = largura < 960 ? 1 : novoRegistroNoComputador;
        await expect(novoRegistro).toHaveCount(quantos);
        if (quantos > 0)
          expect(seCruzam(caixa, await novoRegistro.boundingBox())).toBe(false);
        if (largura < 960) {
          const barra = await pagina
            .getByTestId('barra-inferior')
            .boundingBox();
          expect(caixa.y + caixa.height).toBeLessThanOrEqual(barra.y);
        } else {
          const menu = pagina.getByRole('navigation', { name: 'Menu' });
          expect(seCruzam(caixa, await menu.boundingBox())).toBe(false);
        }
        const tituloDaTela = pagina.getByRole('heading', {
          name: titulo,
          level: 1,
        });
        await expect(tituloDaTela).toBeFocused();
        expect(await rolagem()).toBe(antes);
        await auditor.auditar(`${titulo} com o aviso`);

        await pagina.mouse.move(largura - 1, 1);
        await esperarSumir(pagina);
        await expect(regiao).toHaveText('');
        await expect(tituloDaTela).toBeFocused();
        expect(await rolagem()).toBe(antes);
      }
      auditor.concluir();
    });

test('com "reduzir movimento", aparece e some sem deslocamento; sem ele, sobe', async ({
  page: pagina,
}) => {
  await pagina.setViewportSize({ width: 390, height: 844 });
  await entrarPeloComecar(pagina);
  await pagina.evaluate(() => {
    window.__passos = [];
    const cadaQuadro = () => {
      const popUp = document.querySelector('[data-testid="aviso-de-apagado"]');
      if (popUp) {
        const { transform, opacity } = getComputedStyle(popUp);
        window.__passos.push(`${transform} ${opacity}`);
      }
      requestAnimationFrame(cadaQuadro);
    };
    requestAnimationFrame(cadaQuadro);
  });
  for (const reducedMotion of ['reduce', 'no-preference']) {
    await pagina.emulateMedia({ reducedMotion });
    await guardarRegistro(pagina, {
      texto: 'Caminhei no intervalo.',
      pilar: 'Lazer',
      parte: 'Descanso',
      emocao: 'Calma',
    });
    await pagina.getByRole('link', { name: /Caminhei no intervalo/ }).click();
    await pagina.getByRole('button', { name: 'Apagar registro' }).click();
    await pagina.evaluate(() => {
      window.__passos.length = 0;
    });
    await confirmarOApagar(pagina, 'Apagar registro');
    await expect(popUpDe(pagina)).toBeVisible();
    // O tempo de verdade: 6 s na tela.
    await expect(popUpDe(pagina)).toHaveCount(0, { timeout: 15_000 });
    const passos = await pagina.evaluate(() => [...new Set(window.__passos)]);
    if (reducedMotion === 'reduce') expect(passos).toEqual(['none 1']);
    else expect(passos.some((passo) => /^matrix/.test(passo))).toBe(true);
  }
});

test('o aviso não recebe o foco pelo Tab nem pelo clique; a folha do registro sobe por cima dele', async ({
  page: pagina,
}) => {
  await pagina.setViewportSize({ width: 390, height: 844 });
  await pagina.clock.install({ time: instante });
  await entrarPeloComecar(pagina);
  await guardarRegistro(pagina, {
    texto: 'Decidi caminhar todo dia.',
    pilar: 'Lazer',
    parte: 'Descanso',
    emocao: 'Calma',
    prazo: '7 dias',
  });
  await pagina.getByRole('link', { name: 'Escolhas' }).click();
  const daEscolha = pagina.getByRole('link', { name: /Decidi caminhar/ });
  await daEscolha.click();

  // O pedido: na escolha aberta, que não tem barra, o aviso fica embaixo da janela.
  await pagina.getByRole('link', { name: 'Apagar pedido de retorno' }).click();
  await confirmarOApagar(pagina, 'Apagar pedido');
  const popUp = popUpDe(pagina);
  await expect(popUp).toHaveText('Pedido de retorno apagado.');
  await expect(popUp).toBeInViewport({ ratio: 1 });
  await expect(
    pagina.getByRole('heading', { name: 'Escolha', level: 1 }),
  ).toBeFocused();
  await esperarSumir(pagina);

  // A escolha: a área fica vazia, e nada se foca entre o título e a barra.
  await pagina.getByRole('button', { name: 'Apagar registro' }).click();
  await confirmarOApagar(pagina, 'Apagar escolha');
  await expect(popUp).toHaveText('Escolha apagada.');
  await expect(
    pagina.getByRole('heading', { name: 'Escolhas e retornos', level: 1 }),
  ).toBeFocused();
  await pagina.keyboard.press('Tab');
  await expect(pagina.getByRole('link', { name: 'Diário' })).toBeFocused();
  await popUp.click();
  expect(
    await pagina
      .getByRole('status')
      .evaluate((elemento) => elemento.contains(document.activeElement)),
  ).toBe(false);

  await pagina.getByRole('button', { name: 'Novo registro' }).click();
  const folha = pagina.getByTestId('folha');
  await expect(folha.getByRole('textbox')).toBeFocused();
  await folha.getByRole('button', { name: 'Continuar' }).click();
  await expect(folha.getByRole('button', { name: 'Lazer' })).toBeVisible();
  await esperarSumir(pagina);
});
