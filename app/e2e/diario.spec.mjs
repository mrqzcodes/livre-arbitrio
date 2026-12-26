// RD-04: Meu diário no Chromium real e no build de produção, com 200 registros e
// um retorno pendente. O movimento é medido quadro a quadro, com o relógio
// simulado, contra a tabela de movimento do LEIAME do redesenho; os saltos de
// layout, no carregamento de verdade.
import { registroNaLista } from './apoio-acessibilidade.mjs';
import {
  andaNaCurva,
  curvas,
  gravarQuadros,
  medirBaterias,
  pausarORelogio,
  quadro,
  seguemACurva,
} from './apoio-movimento.mjs';
import { expect, test } from './apoio.mjs';
import {
  baterias,
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
  importarFicticios,
  preencherRegistro,
  segurarALeitura,
} from './passos.mjs';

test.use({ ...fusoDosTestes, viewport: { width: 390, height: 844 } });

const instante = '2026-12-16T12:00:00-03:00';
const lista = '/meu-diario';
const calendario = '/meu-diario/calendario';
const vista = (pagina, nome) => pagina.getByRole('radio', { name: nome });
const pergunta = (pagina) =>
  pagina.getByRole('heading', { name: /^Como foi sua escolha de / });

// O diário na tela, em cada quadro. Progresso de 0 (começo) a 1 (no lugar).
const medir = async (pagina) => ({
  baterias: await medirBaterias(pagina),
  ...(await pagina.evaluate(() => {
    const todos = (nome) => [
      ...document.querySelectorAll(`[data-testid="${nome}"]`),
    ];
    const matriz = (elemento) =>
      new DOMMatrix(getComputedStyle(elemento).transform);
    const camada = (nome) => {
      const [elemento] = todos(nome);
      return elemento
        ? {
            x: matriz(elemento).e / elemento.offsetWidth,
            opacidade: Number(getComputedStyle(elemento).opacity),
            transform: getComputedStyle(elemento).transform,
          }
        : null;
    };
    const [indicador] = todos('indicador-do-trilho');
    const [doDia] = todos('registros-do-dia');
    return {
      registros: todos('registro-que-sobe').map((registro) => ({
        opacidade: Number(getComputedStyle(registro).opacity),
        descida: matriz(registro).f,
        transform: getComputedStyle(registro).transform,
      })),
      entrando: camada('vista'),
      saindo: camada('vista-saindo'),
      indicador: indicador ? matriz(indicador).e / indicador.offsetWidth : null,
      // Só as dos dias: a da legenda não se move.
      marcas: todos('marca-do-dia')
        .filter((marca) => marca.closest('[role="button"]'))
        .map((marca) => matriz(marca).a),
      doDia: doDia ? Number(getComputedStyle(doDia).opacity) : null,
      ondas: todos('onda').map(
        (onda) => getComputedStyle(onda).animationPlayState,
      ),
    };
  })),
});

// Carrega o diário com o relógio parado e avança até os registros existirem.
async function abrirQuadroAQuadro(pagina, rota = lista) {
  await pausarORelogio(pagina);
  await pagina.goto(rota);
  await expect(async () => {
    await pagina.clock.runFor(quadro);
    expect(await pagina.getByTestId('baterias-do-topo').count()).toBe(1);
    expect((await medir(pagina)).baterias).toHaveLength(2);
  }).toPass({ intervals: [20] });
}

async function prepararComORelogio(pagina) {
  await pagina.clock.install({ time: new Date(instante) });
  await entrarPeloComecar(pagina);
  await importarFicticios(pagina);
}

// Último quadro em que o valor ainda não saiu do começo.
const inicio = (quadros, progressoDe) =>
  quadros[quadros.findLastIndex((doQuadro) => progressoDe(doQuadro) <= 0.001)]
    .tempo;

test.describe('movimento', () => {
  test('ao abrir: nível e percentual em 1,4 s, registros em sequência uma vez, onda por 5 s', async ({
    page: pagina,
  }) => {
    test.setTimeout(120_000);
    await prepararComORelogio(pagina);
    await abrirQuadroAQuadro(pagina);
    const quadros = await gravarQuadros(pagina, () => medir(pagina), 100);
    const fim = quadros.at(-1);

    // Baterias: o nível na curva da tabela, e o número junto com ele.
    fim.baterias.forEach(({ escrito, lido, nivel }, qual) => {
      expect(lido).toMatch(new RegExp(` ${escrito}$`));
      const valor = Number.parseInt(escrito, 10);
      expect(nivel).toBeCloseTo(valor, 1);
      const cheio = ({ baterias: doQuadro }) => doQuadro[qual].nivel / valor;
      expect(cheio(quadros[0])).toBeLessThan(0.01);
      expect(
        // A curva começa tão devagar que o último quadro parado não diz quando
        // ela começou: procura o começo nos primeiros quadros.
        seguemACurva(
          quadros.map((doQuadro) => ({
            tempo: doQuadro.tempo,
            progresso: cheio(doQuadro),
          })),
          {
            duracao: 1400,
            curva: curvas.nivel,
            comecoMinimo: -2 * quadro,
            comecoMaximo: 2 * quadro,
          },
        ),
        `${lido}: nível em 1,4 s`,
      ).toBe(true);
      for (const doQuadro of quadros) {
        expect(
          Math.abs(
            Number.parseInt(doQuadro.baterias[qual].escrito, 10) -
              doQuadro.baterias[qual].nivel,
          ),
          'o número acompanha o nível',
        ).toBeLessThanOrEqual(3);
        // O leitor de tela nunca recebe a contagem.
        expect(doQuadro.baterias[qual].lido).toBe(lido);
      }
    });

    // Registros da primeira tela: 520 ms cada, 60 ms entre eles.
    expect(fim.registros).toHaveLength(7);
    const presenca = (ordem) => (doQuadro) =>
      doQuadro.registros[ordem].opacidade;
    fim.registros.forEach(({ transform }, ordem) => {
      expect(transform, 'parado, sem transform').toBe('none');
      expect(
        andaNaCurva(quadros, presenca(ordem), {
          duracao: 520,
          curva: curvas.saida,
        }),
        `registro ${ordem + 1}: 520 ms`,
      ).toBe(true);
      const espera =
        inicio(quadros, presenca(ordem)) - inicio(quadros, presenca(0));
      // A espera e a entrada começam cada uma num quadro: até dois de folga, que
      // não se somam de um registro para o outro.
      expect(Math.abs(espera - ordem * 60)).toBeLessThanOrEqual(2 * quadro);
      for (const { registros } of quadros)
        expect(registros[ordem].descida).toBeCloseTo(
          36 * (1 - registros[ordem].opacidade),
          0,
        );
    });

    // A onda anda e, passados os 5 s, para (V5).
    const andam = async () => [...new Set((await medir(pagina)).ondas)];
    expect(quadros[0].ondas.filter((onda) => onda === 'running')).toHaveLength(
      2,
    );
    await pagina.clock.runFor(5000 - 100 * quadro - 200);
    expect(await andam()).toContain('running');
    await pagina.clock.runFor(400);
    expect(await andam()).toEqual(['paused']);

    // Rolar não anima linha nenhuma, nem as primeiras quando voltam.
    const rolador = pagina.getByTestId('lista-do-diario');
    const rolarPara = async (posicao) => {
      await rolador.evaluate((elemento, topo) => {
        elemento.scrollTop = topo;
      }, posicao);
      const daRolagem = await gravarQuadros(pagina, () => medir(pagina), 20);
      for (const { registros } of daRolagem)
        for (const { opacidade, transform } of registros)
          expect([opacidade, transform]).toEqual([1, 'none']);
      return daRolagem.at(-1).registros.length;
    };
    for (const posicao of [600, 3000, 8000, 12000]) await rolarPara(posicao);
    expect(await rolarPara(0)).toBe(7);
  });

  for (const { de, para, sentido } of [
    { de: 'Lista', para: 'Calendário', sentido: 1 },
    { de: 'Calendário', para: 'Lista', sentido: -1 },
  ])
    test(`de ${de} para ${para}: largura inteira em 420 ms, junto com o indicador`, async ({
      page: pagina,
    }) => {
      await prepararComORelogio(pagina);
      await abrirQuadroAQuadro(pagina, sentido === 1 ? lista : calendario);
      await pagina.clock.runFor(2000);
      await vista(pagina, para).click();
      await expect(pagina.getByTestId('vista-saindo')).toHaveCount(1);
      const quadros = await gravarQuadros(pagina, () => medir(pagina), 40);

      // Começo: a nova inteira fora, do lado escolhido; a antiga no lugar.
      expect(quadros[0].entrando.x).toBeCloseTo(sentido, 2);
      expect(quadros[0].saindo.x).toBeCloseTo(0, 2);
      for (const { entrando, saindo } of quadros.filter(
        ({ saindo: daVez }) => daVez,
      )) {
        expect(entrando.x - saindo.x).toBeCloseTo(sentido, 1);
        expect(entrando.opacidade).toBeCloseTo(
          1 - 0.7 * Math.abs(entrando.x),
          1,
        );
      }
      const naVista = { duracao: 420, curva: curvas.folha };
      const daNova = ({ entrando }) => 1 - Math.abs(entrando.x);
      const doIndicador = ({ indicador }) =>
        sentido === 1 ? indicador : 1 - indicador;
      expect(andaNaCurva(quadros, daNova, naVista), 'a vista').toBe(true);
      expect(andaNaCurva(quadros, doIndicador, naVista), 'o indicador').toBe(
        true,
      );
      expect(
        Math.abs(inicio(quadros, daNova) - inicio(quadros, doIndicador)),
        'começam juntos',
      ).toBeLessThanOrEqual(quadro);
      const fim = quadros.at(-1);
      expect(fim.saindo).toBeNull();
      expect(fim.entrando.transform).toBe('none');
      expect(fim.entrando.opacidade).toBe(1);
    });

  test('no Calendário: marcas abertas em sequência e registros do dia em 220 ms', async ({
    page: pagina,
  }) => {
    await prepararComORelogio(pagina);
    await abrirQuadroAQuadro(pagina);
    await pagina.clock.runFor(2000);
    await vista(pagina, 'Calendário').click();
    await expect(pagina.getByTestId('pagina-do-calendario')).toBeVisible();
    const quadros = await gravarQuadros(pagina, () => medir(pagina), 90);
    const marca = (ordem) => (doQuadro) => doQuadro.marcas[ordem];
    expect(quadros[0].marcas.length).toBeGreaterThan(2);
    quadros[0].marcas.forEach((aberta, ordem) => {
      expect(aberta).toBe(0);
      expect(quadros.at(-1).marcas[ordem]).toBe(1);
      expect(
        andaNaCurva(quadros, marca(ordem), {
          duracao: 500,
          curva: curvas.folha,
        }),
        `marca ${ordem + 1}`,
      ).toBe(true);
      // 28 ms entre uma e a próxima, como no protótipo.
      const espera = inicio(quadros, marca(ordem)) - inicio(quadros, marca(0));
      expect(Math.abs(espera - ordem * 28)).toBeLessThanOrEqual(quadro);
    });

    await pagina
      .getByRole('button', { name: /^\d+ de dezembro: Leve \d+%/ })
      .first()
      .click();
    await expect(pagina.getByTestId('registros-do-dia')).toHaveCount(1);
    const doDia = await gravarQuadros(pagina, () => medir(pagina), 25);
    expect(
      andaNaCurva(doDia, ({ doDia: opacidade }) => opacidade, {
        duracao: 220,
        curva: curvas.cor,
      }),
      'registros do dia em 220 ms',
    ).toBe(true);
    expect(doDia.at(-1).doDia).toBe(1);
  });
});

test.describe('com "reduzir movimento"', () => {
  test.use({ reducedMotion: 'reduce' });

  test('o estado final aparece na hora, sem deslocar nem contar', async ({
    page: pagina,
  }) => {
    await prepararComORelogio(pagina);
    await abrirQuadroAQuadro(pagina);
    const aoAbrir = await gravarQuadros(pagina, () => medir(pagina), 20);
    const nomes = aoAbrir[0].baterias.map(({ lido }) => lido);
    for (const { baterias: doQuadro, registros } of aoAbrir) {
      doQuadro.forEach(({ escrito, lido, nivel }, qual) => {
        expect([lido, escrito]).toEqual([
          nomes[qual],
          nomes[qual].split(' ')[1],
        ]);
        expect(nivel).toBeCloseTo(Number.parseInt(escrito, 10), 1);
      });
      for (const { opacidade, transform } of registros)
        expect([opacidade, transform]).toEqual([1, 'none']);
    }
    await vista(pagina, 'Calendário').click();
    await expect(pagina.getByTestId('pagina-do-calendario')).toBeVisible();
    for (const { saindo, entrando, marcas, indicador } of await gravarQuadros(
      pagina,
      () => medir(pagina),
      20,
    )) {
      expect(saindo).toBeNull();
      expect(entrando.transform).toBe('none');
      expect([0, 1]).toContain(indicador);
      expect(new Set(marcas)).toEqual(new Set([1]));
    }
    await pagina
      .getByRole('button', { name: /^\d+ de dezembro: Leve \d+%/ })
      .first()
      .click();
    await expect(pagina.getByTestId('registros-do-dia')).toHaveCount(1);
    await expect(pagina.getByTestId('registros-do-dia')).toHaveCSS(
      'opacity',
      '1',
    );
  });
});

test('as setas do teclado trocam Lista e Calendário, com o foco na escolhida', async ({
  page: pagina,
  context: contexto,
}) => {
  await fixarDataEHora(contexto, instante);
  await entrarPeloComecar(pagina);
  await vista(pagina, 'Lista').focus();
  await pagina.keyboard.press('ArrowRight');
  await expect(pagina).toHaveURL(new RegExp(`${calendario}$`));
  await expect(vista(pagina, 'Calendário')).toBeFocused();
  await expect(vista(pagina, 'Calendário')).toBeChecked();
  await expect(pagina.getByTestId('pagina-do-calendario')).toBeVisible();
  await pagina.keyboard.press('ArrowLeft');
  await expect(pagina).toHaveURL(new RegExp(`${lista}$`));
  await expect(vista(pagina, 'Lista')).toBeFocused();
  await expect(pagina.getByTestId('pagina-do-calendario')).toHaveCount(0);
});

test('o anel de foco aparece inteiro no primeiro registro e na seta do mês', async ({
  page: pagina,
  context: contexto,
}) => {
  // Sem a subida dos registros: a medida é a do lugar final.
  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await fixarDataEHora(contexto, instante);
  await entrarPeloComecar(pagina);
  await importarFicticios(pagina);
  for (const [rota, nome, alvo] of [
    [lista, 'Lista', registroNaLista(pagina)],
    [
      calendario,
      'Calendário',
      pagina.getByRole('button', { name: 'Mês anterior' }),
    ],
  ]) {
    await pagina.goto(rota);
    await expect(alvo).toBeVisible();
    await vista(pagina, nome).focus();
    await pagina.keyboard.press('Tab');
    await expect(alvo).toBeFocused();
    await expect(alvo).toHaveCSS('outline-style', 'solid');
    const folga = await alvo.evaluate((elemento) => {
      const estilo = getComputedStyle(elemento);
      const palco = document.querySelector(
        '[data-testid="vista"]',
      ).parentElement;
      return (
        elemento.getBoundingClientRect().top -
        Number.parseFloat(estilo.outlineOffset) -
        Number.parseFloat(estilo.outlineWidth) -
        palco.getBoundingClientRect().top
      );
    });
    // O palco do deslize corta o que passa dele.
    expect(folga, rota).toBeGreaterThanOrEqual(0);
  }
});

for (const [largura, altura] of [
  [320, 700],
  [390, 844],
  [1280, 800],
])
  test.describe(`${largura} px, com 200 registros e um retorno pendente`, () => {
    test.use({ viewport: { width: largura, height: altura } });

    test('sem salto de layout, com o primeiro registro na primeira tela e as baterias no título ao rolar', async ({
      page: pagina,
      context: contexto,
    }) => {
      await fixarDataEHora(contexto, instante);
      await pagina.addInitScript(() => {
        window.__saltos = 0;
        new PerformanceObserver((saltos) => {
          for (const salto of saltos.getEntries())
            if (!salto.hadRecentInput) window.__saltos += salto.value;
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await entrarPeloComecar(pagina);
      await importarFicticios(pagina);
      // O pedido depende das marcas: com a leitura delas atrasada, quem não
      // esperasse por ele mostraria a lista antes e a empurraria depois.
      const soltar = await segurarALeitura(pagina, 'pedido_retorno');

      for (const rota of [calendario, lista]) {
        await pagina.goto(rota);
        await expect(
          pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
        ).toBeVisible();
        await pagina.waitForTimeout(700);
        await soltar();
        await expect(baterias(pagina).leve).toHaveAccessibleName(/^Leve \d+%$/);
        await expect(pergunta(pagina)).toBeVisible();
        // A apresentação inteira cabe aqui: 1,4 s de nível e folga.
        await pagina.waitForTimeout(2000);
        // O critério é 0,1, mas o pedido que chega depois soma só 0,03 a 0,1,
        // conforme a tela; hoje não há salto nenhum.
        expect(
          await pagina.evaluate(() => window.__saltos),
          `CLS em ${rota}`,
        ).toBeLessThan(0.01);
      }

      // O primeiro registro inteiro, acima da barra do celular.
      const primeiro = await registroNaLista(pagina).boundingBox();
      const barra = pagina.getByRole('navigation', { name: 'Áreas' });
      const fimDaTela = largura < 960 ? (await barra.boundingBox()).y : altura;
      expect(primeiro.y + primeiro.height).toBeLessThanOrEqual(fimDaTela);

      // As baterias grandes saem com a rolagem, e as pequenas entram no título,
      // que fica.
      const noTitulo = pagina.getByTestId('baterias-no-titulo');
      await expect(noTitulo).toHaveCSS('opacity', '0');
      await pagina.mouse.move(largura / 2, altura / 2);
      await pagina.mouse.wheel(0, 600);
      await expect(noTitulo).toHaveCSS('opacity', '1');
      await expect(noTitulo).toBeInViewport();
      await expect(
        pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
      ).toBeInViewport();
      await expect(pagina.getByTestId('baterias-do-topo')).not.toBeInViewport();
      await pagina.mouse.wheel(0, -2000);
      await expect(noTitulo).toHaveCSS('opacity', '0');
    });
  });

// D-03: "Voltar" e "Apagar registro" devolvem a lista à mesma posição. Em 1280 px, com
// o registro ao lado (RD-09), quem volta é o navegador, e a lista nem sai da tela.
for (const [largura, altura] of [
  [390, 844],
  [1080, 800],
  [1280, 800],
])
  test(`${largura} px: ao voltar de um registro e ao apagá-lo, a lista está onde estava, sem salto`, async ({
    page: pagina,
    context: contexto,
  }) => {
    test.setTimeout(60_000);
    await pagina.setViewportSize({ width: largura, height: altura });
    await fixarDataEHora(contexto, instante);
    await entrarPeloComecar(pagina);
    await importarFicticios(pagina);
    await pagina.goto(lista);
    await expect(registroNaLista(pagina)).toBeVisible();
    const rolador = pagina.getByTestId('lista-do-diario');
    // A lista cresce conforme desenha: a pessoa chega lá em mais de uma rolagem.
    await expect(async () => {
      await rolador.evaluate((elemento) => {
        elemento.scrollTop = 6000;
      });
      expect(
        await rolador.evaluate((elemento) => elemento.scrollTop),
      ).toBeCloseTo(6000, -1);
    }).toPass({ intervals: [100] });
    // A posição é guardada no fim da rolagem, e a janela termina de desenhar.
    await pagina.waitForTimeout(500);

    // Primeira vivência inteira na tela, abaixo do cabeçalho.
    const naTela = () =>
      rolador.evaluate((elemento) => {
        const { top: alto } = elemento.getBoundingClientRect();
        const link = [
          ...elemento.querySelectorAll('a[href^="/registro?"]'),
        ].find(
          (registro) =>
            registro.getBoundingClientRect().top > alto + 8 &&
            registro.ariaLabel.startsWith('Vivência'),
        );
        return {
          endereco: link.getAttribute('href'),
          y: link.getBoundingClientRect().top,
          rolagem: elemento.scrollTop,
        };
      });
    // Rolagem da lista em cada quadro pintado com registros, e saltos de layout.
    const gravar = () =>
      pagina.evaluate(() => {
        window.__quadros = [];
        window.__saltos = 0;
        const cadaQuadro = () => {
          const elemento = document.querySelector(
            '[data-testid="lista-do-diario"]',
          );
          if (elemento?.querySelector('a[href^="/registro?"]'))
            window.__quadros.push(Math.round(elemento.scrollTop));
          requestAnimationFrame(cadaQuadro);
        };
        requestAnimationFrame(cadaQuadro);
        new PerformanceObserver((saltos) => {
          for (const salto of saltos.getEntries())
            if (!salto.hadRecentInput) window.__saltos += salto.value;
        }).observe({ type: 'layout-shift' });
      });
    const conferirPosicao = async (esperada) => {
      await expect(
        pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
      ).toBeVisible();
      await expect(rolador.getByRole('link').first()).toBeAttached();
      // As linhas de fora da janela já deram lugar ao espaço vazio.
      await pagina.waitForTimeout(700);
      const { quadros, saltos } = await pagina.evaluate(() => ({
        quadros: [...new Set(window.__quadros)],
        saltos: window.__saltos,
      }));
      expect(quadros, 'nenhum quadro em outra posição').toEqual([esperada]);
      expect(saltos).toBeLessThan(0.1);
    };

    const aoLado = largura >= 1200;
    const antes = await naTela();
    const abrir = async () => {
      await pagina.locator(`a[href="${antes.endereco}"]`).click();
      await expect(
        pagina.getByRole('heading', {
          name: 'Vivência',
          level: aoLado ? 2 : 1,
        }),
      ).toBeVisible();
      // Em tela própria, a lista sai depois de recuar.
      await expect(pagina.getByTestId('tela-saindo')).toHaveCount(0);
      await gravar();
    };
    await abrir();
    if (aoLado) await pagina.goBack();
    else await pagina.getByRole('button', { name: 'Voltar' }).click();
    await conferirPosicao(Math.round(antes.rolagem));
    expect((await naTela()).endereco).toBe(antes.endereco);
    expect((await naTela()).y).toBeCloseTo(antes.y, 0);

    // Continua podendo rolar, com as linhas da vez na tela.
    await rolador.hover();
    await pagina.mouse.wheel(0, -300);
    await expect
      .poll(() => rolador.evaluate((elemento) => elemento.scrollTop))
      .toBeCloseTo(antes.rolagem - 300, 0);
    await pagina.mouse.wheel(0, 300);
    await expect
      .poll(() => rolador.evaluate((elemento) => elemento.scrollTop))
      .toBeCloseTo(antes.rolagem, 0);
    await pagina.waitForTimeout(500);

    await abrir();
    await pagina.getByRole('button', { name: 'Apagar registro' }).click();
    await expect(
      pagina.getByRole('heading', { name: 'Apagar este registro?', level: 1 }),
    ).toBeVisible();
    await pagina.getByRole('button', { name: 'Apagar registro' }).click();
    await conferirPosicao(Math.round(antes.rolagem));
    await expect(pagina.locator(`a[href="${antes.endereco}"]`)).toHaveCount(0);
  });

test('guardar pela folha: a onda espera a pessoa voltar ao diário', async ({
  page: pagina,
}) => {
  await pagina.clock.install({ time: new Date(instante) });
  await entrarPeloComecar(pagina);
  const registro = { pilar: 'Lazer', parte: 'Descanso', emocao: 'Calma' };
  await guardarRegistro(pagina, registro);
  const ondasDoTopo = async () => [
    ...new Set(
      await pagina
        .getByTestId('baterias-do-topo')
        .getByTestId('onda')
        .evaluateAll((ondas) =>
          ondas.map((onda) => getComputedStyle(onda).animationPlayState),
        ),
    ),
  ];
  // O temporizador dos 5 s nasce logo depois de a onda andar: avançar o relógio
  // antes disso não a pararia. Repete até ele agir.
  const andaEPara = async () => {
    await expect.poll(ondasDoTopo).toEqual(['running']);
    await expect(async () => {
      await pagina.clock.fastForward(6000);
      expect(await ondasDoTopo()).toEqual(['paused']);
    }).toPass();
  };
  await andaEPara();

  await preencherRegistro(pagina, registro);
  await pagina.getByRole('button', { name: 'Guardar para sempre' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Registro guardado', level: 1 }),
  ).toBeVisible();
  // A pessoa fica mais de 5 s em "Registro guardado": atrás, a onda não anda.
  expect(await ondasDoTopo()).toEqual(['paused']);
  await pagina.clock.fastForward(6000);
  expect(await ondasDoTopo()).toEqual(['paused']);
  await pagina.getByRole('button', { name: 'Voltar ao diário' }).click();
  await andaEPara();
});

test.describe('em 320 px', () => {
  test.use({ viewport: { width: 320, height: 1600 } });

  // VF-24: a linha de apoio do registro quebrava entre o número e o lado.
  test('"100%" e o lado ficam na mesma linha, na Lista e no dia do Calendário', async ({
    page: pagina,
    context: contexto,
  }) => {
    await fixarDataEHora(contexto, instante);
    await entrarPeloComecar(pagina);
    await importarFicticios(pagina);
    // De cada registro de um lado só: o lado e quantas linhas a frase ocupa.
    const medirLados = () =>
      pagina.locator('a [dir="auto"]').evaluateAll((textos) =>
        textos.flatMap(({ firstChild: letras }) => {
          const frase = /100%\s(Leve|Pesado)$/.exec(letras?.data ?? '');
          if (!frase) return [];
          const trecho = document.createRange();
          trecho.setStart(letras, frase.index);
          trecho.setEnd(letras, letras.length);
          const topos = [...trecho.getClientRects()].map(({ top }) => top);
          return [{ lado: frase[1], linhas: new Set(topos).size }];
        }),
      );
    const conferir = (vistos) =>
      expect(vistos.filter(({ linhas }) => linhas !== 1)).toEqual([]);

    await pagina.goto(lista);
    await expect(registroNaLista(pagina)).toBeVisible();
    const daLista = [];
    await expect(async () => {
      daLista.push(...(await medirLados()));
      await pagina.getByTestId('lista-do-diario').evaluate((elemento) => {
        elemento.scrollTop += 900;
      });
      expect(new Set(daLista.map(({ lado }) => lado)).size).toBe(2);
      expect(daLista.length).toBeGreaterThan(30);
    }).toPass({ intervals: [100], timeout: 20_000 });
    conferir(daLista);

    await pagina.goto(calendario);
    await pagina
      .getByRole('button', { name: /: Leve \d+%/ })
      .last()
      .click();
    await expect(
      pagina.getByRole('heading', { name: 'Peso do dia' }),
    ).toBeVisible();
    const doDia = await medirLados();
    expect(doDia.length).toBeGreaterThan(0);
    conferir(doDia);
  });
});

test.describe('no computador', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('o texto do registro na lista não é cortado no meio de uma palavra', async ({
    page: pagina,
    context: contexto,
  }) => {
    await fixarDataEHora(contexto, instante);
    await entrarPeloComecar(pagina);
    // Passa das duas linhas da coluna; as palavras compridas fazem um corte por
    // contagem de letras cair dentro de uma delas.
    const inteiro = 'Conversamos demoradamente sobre responsabilidades. '
      .repeat(8)
      .trim();
    await guardarRegistro(pagina, {
      texto: inteiro,
      pilar: 'Lazer',
      parte: 'Descanso',
      emocao: 'Calma',
    });
    const texto = registroNaLista(pagina).getByText(/^Conversamos/);
    const { visivel, cabe } = await texto.evaluate((elemento) => ({
      visivel: elemento.textContent,
      // Quem corta é o app, entre palavras: ao navegador não sobra o que cortar.
      cabe:
        elemento.scrollHeight <= elemento.clientHeight + 1 &&
        elemento.scrollWidth <= elemento.clientWidth + 1,
    }));
    expect(visivel).toMatch(/…$/);
    expect(inteiro.startsWith(`${visivel.slice(0, -1)} `)).toBe(true);
    expect(cabe, 'cabe nas duas linhas').toBe(true);
  });
});
