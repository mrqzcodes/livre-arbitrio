// RD-07: Registro guardado e a volta ao diário, no Chromium real e no build de
// produção, com o relógio simulado. Segue a tabela de movimento do LEIAME do
// redesenho: o visto se desenha em 750 ms e a barra de peso se abre em 1 s; na volta,
// o registro novo abre espaço em 650 ms e só depois o nível e o percentual vão ao
// valor novo em 1,4 s. A marca do registro novo dura 1,6 s (issue #283).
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
  entrarPeloComecar,
  fusoDosTestes,
  guardarRegistro,
  guardarSemVoltar,
  importarFicticios,
  preencherRegistro,
  segurarALeituraDepoisDeGravar,
} from './passos.mjs';

test.use({ ...fusoDosTestes, viewport: { width: 390, height: 844 } });

const instante = '2026-12-16T12:00:00-03:00';
const leve = {
  texto: 'Caminhei no intervalo.',
  pilar: 'Lazer',
  parte: 'Descanso',
  emocao: 'Calma',
};
const pesado = { ...leve, texto: 'Discuti com um colega.', emocao: 'Raiva' };
const botao = (pagina, nome) =>
  pagina.getByRole('button', { name: nome, exact: true });
// Folha descendo, espaço, nível, e folga para tudo assentar.
const quadrosDaVolta = Math.ceil((360 + 650 + 1400) / quadro) + 20;

// O diário em cada quadro.
const medir = async (pagina) => ({
  baterias: await medirBaterias(pagina),
  ...(await pagina.evaluate(() => {
    const achar = (nome) => document.querySelector(`[data-testid="${nome}"]`);
    const lista = achar('lista-do-diario');
    const links = [...lista.querySelectorAll('a[href^="/registro?"]')];
    // Altura dentro da lista: a tela ainda cresce atrás da folha que desce.
    const naLista = (elemento) => {
      let soma = 0;
      for (let atual = elemento; atual !== lista; atual = atual.offsetParent)
        soma += atual.offsetTop;
      return soma;
    };
    const antigo = links.find((link) => link.textContent.includes('Caminhei'));
    const espaco = achar('registro-que-chega');
    const marca = achar('marca-do-novo');
    return {
      espaco: espaco && {
        altura: espaco.offsetHeight,
        cheia: espaco.firstElementChild.offsetHeight,
        opacidade: Number(getComputedStyle(espaco).opacity),
        corte: getComputedStyle(espaco).overflowY,
      },
      marca: marca && Number(getComputedStyle(marca).opacity),
      titulos: [...lista.querySelectorAll('[role="heading"], h2')]
        .filter((titulo) => /^(Hoje|Ontem)/.test(titulo.textContent))
        .map(naLista),
      // O registro que já estava na lista.
      antigo: antigo && naLista(antigo),
      quantos: links.length,
      rolagem: lista.scrollTop,
    };
  })),
});

const registrosNaLista = (pagina) =>
  pagina.getByTestId('lista-do-diario').locator('a[href^="/registro?"]');

// Com o relógio parado a página só anda com ele: avança quadro a quadro até a condição.
const avancarAte = (pagina, conferir) =>
  expect(async () => {
    await pagina.clock.runFor(quadro);
    await conferir();
  }).toPass({ intervals: [20] });
// O diário com tantos registros. Atrás da folha as baterias já estavam na página: só
// elas não dizem que a volta começou.
const esperarODiario = (pagina, quantos) =>
  avancarAte(pagina, async () => {
    expect(await registrosNaLista(pagina).count()).toBe(quantos);
    expect(await medirBaterias(pagina)).toHaveLength(2);
  });
const gravar = (pagina, vezes = quadrosDaVolta) =>
  gravarQuadros(pagina, () => medir(pagina), vezes);

async function comUmRegistro(pagina) {
  await pagina.clock.install({ time: new Date(instante) });
  await entrarPeloComecar(pagina);
  await guardarRegistro(pagina, leve);
  await assentar(pagina, 1);
}

// O diário com esses registros, já parado. O relógio só salta depois de eles estarem
// na página: antes disso, o movimento começaria depois do salto.
async function assentar(pagina, quantos) {
  await expect(registrosNaLista(pagina)).toHaveCount(quantos);
  await expect(pagina.getByTestId('folha')).toHaveCount(0);
  await pagina.clock.runFor(6000);
}

const escritos = (doQuadro) => doQuadro.baterias.map(({ escrito }) => escrito);
const lidos = (doQuadro) => doQuadro.baterias.map(({ lido }) => lido);
const niveis = (doQuadro) => doQuadro.baterias.map(({ nivel }) => nivel);

function conferirParado(quadros, percentuais) {
  for (const doQuadro of quadros) {
    expect(escritos(doQuadro)).toEqual(percentuais);
    niveis(doQuadro).forEach((nivel, ordem) =>
      expect(nivel).toBeCloseTo(Number.parseInt(percentuais[ordem], 10), 1),
    );
    expect(doQuadro.espaco).toBeNull();
    expect(doQuadro.marca).toBeNull();
  }
}

// Nível e número juntos, na curva da tabela. Devolve o começo, em ms.
function conferirNivel(quadros, de, para) {
  const [antes] = de;
  const [depois] = para;
  const progresso = ({ baterias: [primeira] }) =>
    (primeira.nivel - antes) / (depois - antes);
  const amostras = quadros.map((doQuadro) => ({
    tempo: doQuadro.tempo,
    progresso: progresso(doQuadro),
  }));
  const nivelEm = { duracao: 1400, curva: curvas.nivel };
  const comeco = amostras
    .map(({ tempo }) => tempo)
    .find((tempo) =>
      seguemACurva(amostras, {
        ...nivelEm,
        comecoMinimo: tempo - quadro,
        comecoMaximo: tempo,
      }),
    );
  expect(comeco, 'nível em 1,4 s, na curva').toBeDefined();
  for (const doQuadro of quadros)
    doQuadro.baterias.forEach(({ escrito, nivel }, ordem) => {
      expect(
        Math.abs(Number.parseInt(escrito, 10) - nivel),
        'o número acompanha o nível',
      ).toBeLessThanOrEqual(3);
      expect(nivel).toBeGreaterThan(Math.min(de[ordem], para[ordem]) - 0.5);
      expect(nivel).toBeLessThan(Math.max(de[ordem], para[ordem]) + 0.5);
    });
  // O lado de "100%" é maior: a bateria vizinha desliza até o lugar, sem saltar.
  const posicoes = quadros.map(({ baterias: [, segunda] }) => segunda.esquerda);
  expect(posicoes.at(-1)).not.toBe(posicoes[0]);
  posicoes.slice(1).forEach((esquerda, ordem) => {
    expect(Math.abs(esquerda - posicoes[ordem])).toBeLessThanOrEqual(2);
  });
  expect(escritos(quadros.at(-1))).toEqual(
    para.map((percentual) => `${percentual}%`),
  );
  return comeco;
}

test('Registro guardado: o visto se desenha em 750 ms e a barra se abre em 1 s, com os textos já no fim', async ({
  page: pagina,
}) => {
  test.setTimeout(60_000);
  await pagina.clock.install({ time: new Date(instante) });
  await entrarPeloComecar(pagina);
  await preencherRegistro(pagina, leve);
  await pausarORelogio(pagina);
  await botao(pagina, 'Guardar para sempre').click();
  await avancarAte(pagina, async () =>
    expect(await pagina.getByTestId('visto').count()).toBe(1),
  );
  const quadros = await gravarQuadros(
    pagina,
    () =>
      pagina.evaluate(() => {
        const achar = (nome) =>
          document.querySelector(`[data-testid="${nome}"]`);
        const traco = getComputedStyle(achar('visto').querySelector('path'));
        const cobertura = achar('cobertura-da-barra');
        return {
          visto:
            1 -
            Number.parseFloat(traco.strokeDashoffset) /
              Number.parseFloat(traco.strokeDasharray),
          barra:
            new DOMMatrix(getComputedStyle(cobertura).transform).e /
            cobertura.offsetWidth,
          textos: cobertura.parentElement.nextElementSibling.textContent,
        };
      }),
    90,
  );
  expect(quadros[0].visto).toBeCloseTo(0, 2);
  expect(quadros[0].barra).toBeCloseTo(0, 2);
  expect(
    andaNaCurva(quadros, ({ visto }) => visto, {
      duracao: 750,
      curva: curvas.saida,
    }),
    'o visto',
  ).toBe(true);
  expect(
    seguemACurva(
      quadros.map(({ tempo, barra }) => ({ tempo, progresso: barra })),
      {
        duracao: 1000,
        curva: curvas.nivel,
        comecoMinimo: 200,
        comecoMaximo: 300,
      },
    ),
    'a barra de peso',
  ).toBe(true);
  for (const { textos } of quadros) expect(textos).toBe('Leve 100%Pesado 0%');
  expect(quadros.at(-1).visto).toBe(1);
  expect(quadros.at(-1).barra).toBe(1);
});

for (const { nome, saida, porOnde } of [
  {
    nome: 'por "Voltar ao diário"',
    saida: (pagina) => botao(pagina, 'Voltar ao diário').click(),
  },
  // O diário de trás é o mesmo, e não outro.
  { nome: 'pelo voltar do navegador', saida: (pagina) => pagina.goBack() },
  {
    nome: 'guardando em Escolhas',
    porOnde: 'Escolhas',
    saida: (pagina) => botao(pagina, 'Voltar ao diário').click(),
  },
])
  test(`volta ao diário ${nome}: o espaço se abre, depois o nível e o número vão ao valor novo`, async ({
    page: pagina,
  }) => {
    test.setTimeout(90_000);
    await comUmRegistro(pagina);
    if (porOnde) {
      await pagina.getByRole('link', { name: porOnde, exact: true }).click();
      await expect(
        pagina.getByRole('heading', { name: 'Escolhas e retornos' }),
      ).toBeVisible();
    }
    await guardarSemVoltar(pagina, pesado);
    await pagina.clock.runFor(2000);
    await pausarORelogio(pagina);
    await saida(pagina);
    await esperarODiario(pagina, 2);
    const quadros = await gravar(pagina);
    const [primeiro] = quadros;

    // Começo: o diário como a pessoa o deixou. O leitor de tela já tem o fim.
    expect(escritos(primeiro)).toEqual(['100%', '0%']);
    expect(primeiro.espaco.altura).toBe(0);
    for (const doQuadro of quadros)
      expect(lidos(doQuadro)).toEqual(['Leve 50%', 'Pesado 50%']);

    // O espaço: 650 ms, com o título do dia parado e o registro antigo descendo só
    // o que ele abre.
    const abertura = ({ espaco: { altura, cheia } }) => altura / cheia;
    const noEspaco = { duracao: 650, curva: curvas.folha };
    expect(andaNaCurva(quadros, abertura, noEspaco), 'o espaço').toBe(true);
    for (const { espaco, titulos, antigo } of quadros) {
      expect(espaco.opacidade).toBeCloseTo(espaco.altura / espaco.cheia, 1);
      expect(titulos).toEqual(primeiro.titulos);
      expect(antigo).toBeCloseTo(primeiro.antigo + espaco.altura, 0);
    }
    expect(titulosDe(quadros)).toEqual([1]);
    // Aberto, o espaço deixa de cortar; a altura em px inteiros chega antes.
    const abriu = quadros.find(
      ({ espaco }) => espaco.corte === 'visible',
    ).tempo;

    // Depois dele, o nível.
    const comeco = conferirNivel(quadros, [100, 0], [50, 50]);
    expect(comeco).toBeGreaterThanOrEqual(abriu - 2 * quadro);
    expect(comeco).toBeLessThanOrEqual(abriu + 3 * quadro);

    // A marca: inteira enquanto o espaço abre, e some; 1,6 s ao todo.
    for (const { tempo, marca } of quadros)
      if (tempo <= abriu) expect(marca).toBe(1);
    expect(
      andaNaCurva(quadros, ({ marca }) => 1 - marca, {
        duracao: 880,
        curva: curvas.cor,
      }),
      'a marca some',
    ).toBe(true);
    const comecouAAbrir = abriu - 650;
    const sumiu = quadros.find(({ marca }) => marca === 0).tempo;
    expect(Math.abs(sumiu - comecouAAbrir - 1600)).toBeLessThanOrEqual(
      4 * quadro,
    );
    await expect(pagina.getByTestId('folha')).toHaveCount(0);
    expect(quadros.at(-1).quantos).toBe(2);
  });
const titulosDe = (quadros) => [
  ...new Set(quadros.map(({ titulos }) => titulos.length)),
];

test('o primeiro registro: do traço ao valor, com o título do dia chegando junto', async ({
  page: pagina,
}) => {
  test.setTimeout(60_000);
  await pagina.clock.install({ time: new Date(instante) });
  await entrarPeloComecar(pagina);
  await expect(
    pagina.getByText('Nenhum registro guardado ainda.'),
  ).toBeVisible();
  await guardarSemVoltar(pagina, leve);
  await pagina.clock.runFor(2000);
  await pausarORelogio(pagina);
  await botao(pagina, 'Voltar ao diário').click();
  await esperarODiario(pagina, 1);
  const quadros = await gravar(pagina);
  expect(escritos(quadros[0])).toEqual(['—', '—']);
  expect(quadros[0].espaco.altura).toBe(0);
  // O título fica dentro do espaço que se abre.
  expect(
    await pagina
      .getByTestId('registro-que-chega')
      .getByRole('heading', { name: /^Hoje/ })
      .count(),
  ).toBe(1);
  const semTraco = quadros.filter((doQuadro) => escritos(doQuadro)[0] !== '—');
  const contados = semTraco.map((doQuadro) =>
    Number.parseInt(escritos(doQuadro)[0], 10),
  );
  expect(contados[0]).toBeLessThanOrEqual(3);
  expect([...contados].sort((menor, maior) => menor - maior)).toEqual(contados);
  expect(escritos(quadros.at(-1))).toEqual(['100%', '0%']);
  expect(niveis(quadros.at(-1))[0]).toBeCloseTo(100, 1);
  for (const doQuadro of quadros)
    expect(lidos(doQuadro)).toEqual(['Leve 100%', 'Pesado 0%']);
});

// Do diário ao registro, e apagar.
async function apagar(pagina, texto, restam) {
  await pagina.getByRole('link', { name: new RegExp(texto) }).click();
  await botao(pagina, 'Apagar registro').click();
  await expect(
    pagina.getByRole('heading', { name: 'Apagar este registro?', level: 1 }),
  ).toBeVisible();
  await pausarORelogio(pagina);
  await botao(pagina, 'Apagar registro').click();
  await esperarODiario(pagina, restam);
}

test('ao apagar, o nível e o número assentam; o último deixa a bateria sem registros', async ({
  page: pagina,
}) => {
  test.setTimeout(90_000);
  await comUmRegistro(pagina);
  await guardarRegistro(pagina, pesado);
  await assentar(pagina, 2);
  await apagar(pagina, 'Discuti com um colega', 1);
  const quadros = await gravar(pagina, 110);
  for (const doQuadro of quadros) {
    expect(lidos(doQuadro)).toEqual(['Leve 100%', 'Pesado 0%']);
    expect(doQuadro.espaco).toBeNull();
    expect(doQuadro.marca).toBeNull();
    expect(doQuadro.quantos).toBe(1);
  }
  expect(conferirNivel(quadros, [50, 50], [100, 0])).toBeLessThanOrEqual(
    2 * quadro,
  );

  // O último: o traço na hora, e o líquido desce até a bateria vazia.
  await pagina.clock.resume();
  await apagar(pagina, 'Caminhei no intervalo', 0);
  const doUltimo = await gravar(pagina, 110);
  for (const doQuadro of doUltimo) {
    expect(lidos(doQuadro)).toEqual([
      'Leve: sem registros',
      'Pesado: sem registros',
    ]);
    expect(escritos(doQuadro)).toEqual(['—', '—']);
  }
  expect(niveis(doUltimo[0])[0]).toBeGreaterThan(95);
  expect(niveis(doUltimo.at(-1))[0]).toBeLessThanOrEqual(0);
  await expect(pagina.getByTestId('enchimento').first()).toHaveCSS(
    'opacity',
    '0',
  );
});

test('sem guardar nem apagar, a volta não move nada, nem depois de sair no meio da contagem', async ({
  page: pagina,
}) => {
  test.setTimeout(90_000);
  await comUmRegistro(pagina);
  await guardarSemVoltar(pagina, pesado);
  await pagina.clock.runFor(2000);
  await pausarORelogio(pagina);
  await botao(pagina, 'Voltar ao diário').click();
  await esperarODiario(pagina, 2);
  await pagina.clock.runFor(360 + 650 + 700);
  const { nivel: noMeio } = (await medir(pagina)).baterias[0];
  expect(noMeio).toBeGreaterThan(50);
  expect(noMeio).toBeLessThan(100);
  await pagina.getByRole('link', { name: 'Evolução' }).click();
  await avancarAte(pagina, async () =>
    expect(await pagina.getByTestId('lista-do-diario').count()).toBe(0),
  );
  await pagina.getByRole('link', { name: 'Diário', exact: true }).click();
  await esperarODiario(pagina, 2);
  conferirParado(await gravar(pagina), ['50%', '50%']);

  // Abrir a folha e fechar sem guardar.
  await botao(pagina, 'Novo registro').click();
  await expect(pagina.getByTestId('folha')).toHaveCount(1);
  await pagina.clock.runFor(1000);
  await botao(pagina, 'Fechar').click();
  conferirParado(await gravar(pagina), ['50%', '50%']);
});

test('com a lista rolada, o que a pessoa lê não sai do lugar', async ({
  page: pagina,
}) => {
  test.setTimeout(90_000);
  // Sem a ancoragem da rolagem do Chromium, que esconderia o salto: nem todo
  // navegador a tem.
  await pagina.addInitScript(() => {
    const folha = new CSSStyleSheet();
    folha.replaceSync('* { overflow-anchor: none }');
    document.adoptedStyleSheets = [folha];
  });
  await pagina.clock.install({ time: new Date(instante) });
  await entrarPeloComecar(pagina);
  await importarFicticios(pagina);
  await pagina.goto('/meu-diario');
  await expect(pagina.getByTestId('registro-que-sobe').first()).toBeVisible();
  const rolador = pagina.getByTestId('lista-do-diario');
  await expect(async () => {
    await rolador.evaluate((elemento) => {
      elemento.scrollTop = 3000;
    });
    expect(
      await rolador.evaluate((elemento) => elemento.scrollTop),
    ).toBeCloseTo(3000, -1);
  }).toPass({ intervals: [100] });
  await pagina.clock.runFor(3000);
  await guardarSemVoltar(pagina, pesado);
  await pagina.clock.runFor(2000);
  await pausarORelogio(pagina);
  // Onde está o primeiro registro à vista, em cada quadro da página, desde o primeiro
  // em que o registro novo existe.
  await pagina.evaluate(() => {
    window.posicoesVistas = [];
    const anotar = () => {
      requestAnimationFrame(anotar);
      const lista = document
        .querySelector('a[aria-label*="Discuti com um colega"]')
        ?.closest('[data-testid="lista-do-diario"]');
      if (!lista) return;
      const {
        top: alto,
        bottom: baixo,
        width: largura,
      } = lista.getBoundingClientRect();
      // A tela ainda cresce atrás da folha que desce.
      const escala = largura / lista.offsetWidth;
      const primeiro = [
        ...lista.querySelectorAll('a[href^="/registro?"]'),
      ].find((link) => {
        const { top, bottom } = link.getBoundingClientRect();
        return top > alto && bottom < baixo;
      });
      window.posicoesVistas.push({
        endereco: primeiro.getAttribute('href'),
        altura: Math.round(
          (primeiro.getBoundingClientRect().top - alto) / escala,
        ),
      });
    };
    requestAnimationFrame(anotar);
  });
  await botao(pagina, 'Voltar ao diário').click();
  const posicoes = () => pagina.evaluate(() => window.posicoesVistas);
  await avancarAte(pagina, async () =>
    expect((await posicoes()).length).toBeGreaterThan(80),
  );
  const [primeira, ...outras] = await posicoes();
  outras.forEach((posicao) => expect(posicao).toEqual(primeira));
  expect(
    await rolador.evaluate((elemento) => elemento.scrollTop),
  ).toBeGreaterThan(2000);
});

test('a linha que sai da página ao rolar, e volta, não chega de novo', async ({
  page: pagina,
}) => {
  test.setTimeout(90_000);
  await pagina.clock.install({ time: new Date(instante) });
  await entrarPeloComecar(pagina);
  await importarFicticios(pagina);
  // A FlatList nunca tira da página as 12 primeiras linhas. Com o relógio do aparelho
  // atrasado, o registro novo entra depois delas.
  await pagina.clock.setSystemTime(new Date('2026-10-01T12:00:00-03:00'));
  await pagina.goto('/meu-diario');
  const rolador = pagina.getByTestId('lista-do-diario');
  const novo = rolador.getByRole('link', { name: /Discuti com um colega/ });
  const rolarAte = (alvo) =>
    expect(async () => {
      await rolador.evaluate((elemento, posicao) => {
        elemento.scrollTop = posicao;
      }, alvo);
      await pagina.clock.runFor(200);
      expect(
        await rolador.evaluate((elemento) => elemento.scrollTop),
      ).toBeCloseTo(alvo, -1);
    }).toPass({ intervals: [100] });
  await expect(pagina.getByTestId('registro-que-sobe').first()).toBeVisible();
  // Perto do lugar dele: só quem está entre as linhas desenhadas chega.
  await rolarAte(3000);
  await guardarSemVoltar(pagina, pesado);
  await pagina.clock.runFor(2000);
  await botao(pagina, 'Voltar ao diário').click();
  // Desta vez ele chega.
  await expect(pagina.getByTestId('registro-que-chega')).toHaveCount(1);
  await pagina.clock.runFor(3000);
  const lugarDele = await novo.evaluate((link) => {
    const lista = link.closest('[data-testid="lista-do-diario"]');
    const distancia =
      link.getBoundingClientRect().top - lista.getBoundingClientRect().top;
    return Math.round(lista.scrollTop + distancia);
  });
  await rolarAte(lugarDele + 8 * 844);
  await expect(novo).toHaveCount(0);
  await rolarAte(lugarDele);
  await expect(novo).toHaveCount(1);
  await expect(pagina.getByTestId('registro-que-chega')).toHaveCount(0);
  await expect(pagina.getByTestId('marca-do-novo')).toHaveCount(0);
});

// BUG-03: num aparelho lento, a pessoa volta antes de o banco responder.
test('a leitura que chega depois da volta traz o registro com o movimento, e depois o nível', async ({
  page: pagina,
}) => {
  test.setTimeout(90_000);
  await comUmRegistro(pagina);
  const soltarALeitura = await segurarALeituraDepoisDeGravar(pagina);
  await guardarSemVoltar(pagina, pesado);
  await pagina.clock.runFor(2000);
  await pausarORelogio(pagina);
  await botao(pagina, 'Voltar ao diário').click();
  // O diário já está à vista, ainda como a pessoa o deixou.
  await avancarAte(pagina, async () =>
    expect(await pagina.getByTestId('folha').count()).toBe(0),
  );
  expect(await registrosNaLista(pagina).count()).toBe(1);
  expect(escritos(await medir(pagina))).toEqual(['100%', '0%']);
  await soltarALeitura();
  await esperarODiario(pagina, 2);
  // O primeiro da lista: o anterior chegou da mesma forma.
  const novo = pagina.getByTestId('registro-que-chega').first();
  const quadros = await gravarQuadros(
    pagina,
    async () => {
      const doQuadro = await medir(pagina);
      // Invisível, fora do Tab e do leitor de tela; ao aparecer, já não (VF-23). O
      // relógio está parado: a espera é só pelo desenho deste quadro.
      const conferir = expect(novo);
      await (
        doQuadro.espaco.opacidade > 0 ? conferir.not : conferir
      ).toHaveAttribute('inert');
      return doQuadro;
    },
    quadrosDaVolta,
  );
  expect(escritos(quadros[0])).toEqual(['100%', '0%']);
  expect(quadros[0].espaco.altura).toBe(0);
  expect(
    andaNaCurva(quadros, ({ espaco: { altura, cheia } }) => altura / cheia, {
      duracao: 650,
      curva: curvas.folha,
    }),
    'o espaço',
  ).toBe(true);
  const abriu = quadros.find(({ espaco }) => espaco.corte === 'visible').tempo;
  const comeco = conferirNivel(quadros, [100, 0], [50, 50]);
  expect(comeco).toBeGreaterThanOrEqual(abriu - 2 * quadro);
});

// BUG-03: com o título do dia junto, o registro começa embaixo do que já abriu. Com
// `overflow: hidden`, o foco rolava o conteúdo até ele, e tudo voltava no fim.
test('o Tab que chega ao registro novo enquanto o espaço abre não rola o conteúdo dele', async ({
  page: pagina,
}) => {
  test.setTimeout(60_000);
  await pagina.clock.install({ time: new Date(instante) });
  await entrarPeloComecar(pagina);
  await guardarSemVoltar(pagina, leve);
  await pagina.clock.runFor(2000);
  await pausarORelogio(pagina);
  await botao(pagina, 'Voltar ao diário').click();
  await esperarODiario(pagina, 1);
  const espaco = pagina.getByTestId('registro-que-chega');
  await avancarAte(pagina, async () =>
    expect(await espaco.getAttribute('inert')).toBeNull(),
  );
  await pagina.getByRole('radio', { name: 'Lista' }).focus();
  await pagina.keyboard.press('Tab');
  await expect(espaco.getByRole('link')).toBeFocused();
  const quadros = await gravarQuadros(
    pagina,
    () =>
      espaco.evaluate((elemento) => ({
        altura: elemento.offsetHeight,
        cheia: elemento.firstElementChild.offsetHeight,
        rolado: elemento.scrollTop,
      })),
    Math.ceil(650 / quadro) + 5,
  );
  // O foco chegou com o espaço ainda abrindo.
  expect(quadros[0].altura).toBeLessThan(quadros[0].cheia / 2);
  expect(quadros.at(-1).altura).toBe(quadros.at(-1).cheia);
  expect(Math.max(...quadros.map(({ rolado }) => rolado))).toBe(0);
});

test('registro apagado em outra aba sai na hora de trás da folha aberta', async ({
  page: abaDaFolha,
  context: contexto,
}) => {
  await entrarPeloComecar(abaDaFolha);
  await guardarRegistro(abaDaFolha, pesado);
  // Em qualquer lugar da página: texto, nome para o leitor de tela ou atributo.
  const naPagina = () =>
    abaDaFolha.evaluate(() =>
      document.documentElement.outerHTML.includes('Discuti com um colega'),
    );
  await expect.poll(naPagina).toBe(true);
  await botao(abaDaFolha, 'Novo registro').click();
  await expect(abaDaFolha.getByTestId('folha')).toHaveCount(1);
  expect(await naPagina()).toBe(true);

  const abaQueApaga = await contexto.newPage();
  await abaQueApaga.goto('/meu-diario');
  await abaQueApaga
    .getByRole('link', { name: /Discuti com um colega/ })
    .click();
  await botao(abaQueApaga, 'Apagar registro').click();
  await expect(
    abaQueApaga.getByRole('heading', { name: 'Apagar este registro?' }),
  ).toBeVisible();
  await botao(abaQueApaga, 'Apagar registro').click();
  await expect(abaQueApaga.getByRole('status')).toContainText(
    'Registro apagado.',
  );

  // Sem fechar a folha nem voltar a esta aba.
  await expect.poll(naPagina).toBe(false);
  await expect(abaDaFolha.getByTestId('folha')).toHaveCount(1);
});

test.describe('com "reduzir movimento"', () => {
  test('o estado final aparece na hora, ao guardar e ao apagar', async ({
    page: pagina,
  }) => {
    test.setTimeout(90_000);
    await pagina.emulateMedia({ reducedMotion: 'reduce' });
    await comUmRegistro(pagina);
    await preencherRegistro(pagina, pesado);
    await pausarORelogio(pagina);
    await botao(pagina, 'Guardar para sempre').click();
    await expect(pagina.getByTestId('visto')).toHaveCount(1);
    await expect(pagina.getByTestId('visto').locator('path')).toHaveCSS(
      'stroke-dashoffset',
      '0px',
    );
    expect(
      await pagina
        .getByTestId('cobertura-da-barra')
        .evaluate(
          (cobertura) =>
            cobertura.getBoundingClientRect().left >=
            cobertura.parentElement.getBoundingClientRect().right,
        ),
    ).toBe(true);
    await botao(pagina, 'Voltar ao diário').click();
    await esperarODiario(pagina, 2);
    conferirParado(await gravar(pagina, 40), ['50%', '50%']);
    await pagina.clock.resume();
    await apagar(pagina, 'Discuti com um colega', 1);
    conferirParado(await gravar(pagina, 40), ['100%', '0%']);
  });

  test('ligado no meio da volta, tudo vai ao fim', async ({ page: pagina }) => {
    test.setTimeout(60_000);
    await comUmRegistro(pagina);
    await guardarSemVoltar(pagina, pesado);
    await pagina.clock.runFor(2000);
    await pausarORelogio(pagina);
    await botao(pagina, 'Voltar ao diário').click();
    await esperarODiario(pagina, 2);
    await pagina.clock.runFor(500);
    expect(escritos(await medir(pagina))).toEqual(['100%', '0%']);
    await pagina.emulateMedia({ reducedMotion: 'reduce' });
    await expect(async () => {
      await pagina.clock.runFor(quadro);
      const agora = await medir(pagina);
      expect(escritos(agora)).toEqual(['50%', '50%']);
      expect(agora.espaco.altura).toBe(agora.espaco.cheia);
      expect(agora.marca).toBe(0);
    }).toPass({ intervals: [20], timeout: 2000 });
  });
});
