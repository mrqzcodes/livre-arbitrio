// RD-05: Evolução no Chromium real e no build de produção, com 200 registros. O
// movimento é medido quadro a quadro, com o relógio simulado, contra a tabela de
// movimento do LEIAME do redesenho.
import {
  curvas,
  gravarQuadros,
  pausarORelogio,
  quadro,
  seguemACurva,
} from './apoio-movimento.mjs';
import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
  importarFicticios,
} from './passos.mjs';

test.use({ ...fusoDosTestes, viewport: { width: 390, height: 844 } });

const instante = '2026-12-16T12:00:00-03:00';

// O que está na tela em cada quadro. As barras vão na ordem da tela: a do período
// anterior, se houver, e a do atual.
const medir = (pagina) =>
  pagina.evaluate(() => {
    const todos = (nome) => [
      ...document.querySelectorAll(`[data-testid="${nome}"]`),
    ];
    const numerosDe = (elemento, escondido) =>
      [...elemento.querySelectorAll('[dir="auto"]')]
        .filter(
          (texto) => Boolean(texto.closest('[aria-hidden]')) === escondido,
        )
        .flatMap((texto) => texto.textContent.match(/\d+/g) ?? [])
        .map(Number);
    const destaque = document.querySelector('h3');
    const estatisticas = document.querySelector('[role="region"]');
    return {
      barras: todos('barra-do-periodo').map((barra) => ({
        divisa:
          (100 * barra.firstElementChild.getBoundingClientRect().width) /
          barra.getBoundingClientRect().width,
        contados: numerosDe(barra.nextElementSibling, true),
        lidos: numerosDe(barra.nextElementSibling, false),
      })),
      destaque: {
        contado: numerosDe(destaque, true),
        lido: numerosDe(destaque, false),
      },
      contagens: {
        contadas: numerosDe(estatisticas, true),
        lidas: numerosDe(estatisticas, false),
      },
      opacidades: todos('texto-que-muda').map((texto) =>
        Number(getComputedStyle(texto).opacity),
      ),
    };
  });

async function abrirQuadroAQuadro(pagina) {
  await pagina.clock.install({ time: new Date(instante) });
  await entrarPeloComecar(pagina);
  await importarFicticios(pagina);
  await pausarORelogio(pagina);
  await pagina.goto('/evolucao');
  await esperarABarra(pagina);
}

const esperarABarra = (pagina) =>
  expect(async () => {
    await pagina.clock.runFor(quadro);
    expect(await pagina.getByTestId('barra-do-periodo').count()).toBe(1);
  }).toPass({ intervals: [20] });

const trocarPara = (pagina, nome) =>
  pagina.getByRole('radio', { name: nome }).click();

// Troca "reduzir movimento" no sistema e só volta depois de o app saber: quem
// ouve por último é este teste.
async function preferirMovimento(pagina, preferencia) {
  await pagina.evaluate(() => {
    window.__trocaOuvida = new Promise((avisar) =>
      window
        .matchMedia('(prefers-reduced-motion: reduce)')
        .addEventListener('change', avisar, { once: true }),
    ).then(() => true);
  });
  await pagina.emulateMedia({ reducedMotion: preferencia });
  await pagina.evaluate(() => window.__trocaOuvida);
}

const atual = ({ barras }) => barras.at(-1);
const anterior = ({ barras }) => barras.at(-2);

// A divisa sai de `partida` e chega ao valor lido em 1,1 s, na curva da tabela.
// O começo é procurado nos primeiros quadros: a curva sai devagar demais para o
// último quadro parado dizer quando foi.
function conferirAndar(quadros, barra, partida) {
  const [chegada] = barra(quadros.at(-1)).lidos;
  expect(chegada).not.toBe(partida);
  expect(barra(quadros[0]).divisa).toBeCloseTo(partida, 0);
  expect(barra(quadros.at(-1)).divisa).toBeCloseTo(chegada, 1);
  expect(
    seguemACurva(
      quadros.map((doQuadro) => ({
        tempo: doQuadro.tempo,
        progresso: (barra(doQuadro).divisa - partida) / (chegada - partida),
      })),
      {
        duracao: 1100,
        curva: curvas.valor,
        comecoMinimo: -2 * quadro,
        comecoMaximo: 2 * quadro,
      },
    ),
    `de ${partida} a ${chegada} em 1,1 s`,
  ).toBe(true);
}

// Em todo quadro: os percentuais somam 100 e acompanham a divisa, o destaque diz
// o mesmo que a barra atual, e o leitor de tela só recebe os valores finais.
function conferirSempre(quadros) {
  const fim = quadros.at(-1);
  for (const doQuadro of quadros) {
    for (const [ordem, barra] of doQuadro.barras.entries()) {
      const [leve, pesado] = barra.contados;
      expect(leve + pesado).toBe(100);
      // O texto chega até um quadro depois da barra.
      expect(Math.abs(leve - barra.divisa)).toBeLessThan(4);
      expect(barra.lidos).toEqual(fim.barras[ordem].lidos);
    }
    expect(doQuadro.destaque.contado).toEqual([atual(doQuadro).contados[0]]);
    expect(doQuadro.destaque.lido).toEqual([atual(fim).lidos[0]]);
    expect(doQuadro.contagens.lidas).toEqual(fim.contagens.lidas);
  }
  for (const { contados, lidos } of fim.barras) expect(contados).toEqual(lidos);
  expect(fim.contagens.contadas).toEqual(fim.contagens.lidas);
}

const cresce = (valores) =>
  valores.every((valor, ordem) => ordem === 0 || valor >= valores[ordem - 1]);

test('ao abrir e ao trocar o período: barra e números em 1,1 s, textos com fade de 200 ms', async ({
  page: pagina,
}) => {
  test.setTimeout(120_000);
  await abrirQuadroAQuadro(pagina);
  const aoAbrir = await gravarQuadros(pagina, () => medir(pagina), 80);
  conferirAndar(aoAbrir, atual, 50);
  conferirSempre(aoAbrir);
  // O que nasce com a tela não entra com fade.
  for (const { opacidades } of aoAbrir)
    expect(new Set(opacidades)).toEqual(new Set([1]));

  const [leveDaSemana] = atual(aoAbrir.at(-1)).lidos;
  const { lidas: contagensDaSemana } = aoAbrir.at(-1).contagens;
  await trocarPara(pagina, 'Mês');
  await expect(pagina.getByTestId('barra-do-periodo')).toHaveCount(2);
  const aoTrocar = await gravarQuadros(pagina, () => medir(pagina), 80);
  // A do mês anterior aparece pela primeira vez: parte do meio.
  conferirAndar(aoTrocar, atual, leveDaSemana);
  conferirAndar(aoTrocar, anterior, 50);
  conferirSempre(aoTrocar);
  await expect(
    pagina.getByRole('heading', { name: /^\d+% Leve neste mês$/, level: 3 }),
  ).toHaveCount(1);
  expect(aoTrocar[0].contagens.contadas).toEqual(contagensDaSemana);
  const registros = aoTrocar.map(({ contagens }) => contagens.contadas[0]);
  expect(cresce(registros)).toBe(true);
  expect(new Set(registros).size).toBeGreaterThan(2);

  const presenca = ({ opacidades }) => Math.min(...opacidades);
  expect(
    seguemACurva(
      aoTrocar.map((doQuadro) => ({
        tempo: doQuadro.tempo,
        progresso: presenca(doQuadro),
      })),
      {
        duracao: 200,
        curva: curvas.cor,
        comecoMinimo: -2 * quadro,
        comecoMaximo: 2 * quadro,
      },
    ),
    'fade em 200 ms',
  ).toBe(true);

  // De novo no meio do caminho: a barra segue de onde está, direto ao novo valor.
  const [leveDoMes] = atual(aoTrocar.at(-1)).lidos;
  await trocarPara(pagina, 'Semana');
  const interrompida = await gravarQuadros(pagina, () => medir(pagina), 34);
  const noMeio = atual(interrompida.at(-1)).divisa;
  expect(noMeio).toBeGreaterThan(leveDoMes + 5);
  expect(noMeio).toBeLessThan(leveDaSemana - 5);
  await trocarPara(pagina, 'Mês');
  const deVolta = await gravarQuadros(pagina, () => medir(pagina), 80);
  conferirAndar(deVolta, atual, noMeio);
  conferirSempre(deVolta);
});

test('a cada entrada na área, tudo parte de novo do meio', async ({
  page: pagina,
}) => {
  await abrirQuadroAQuadro(pagina);
  await pagina.clock.runFor(1300);
  await pagina.getByRole('link', { name: 'Escolhas' }).click();
  await expect(async () => {
    await pagina.clock.runFor(quadro);
    expect(await pagina.getByTestId('barra-do-periodo').count()).toBe(0);
  }).toPass({ intervals: [20] });
  await pagina.getByRole('link', { name: 'Evolução' }).click();
  await esperarABarra(pagina);
  const quadros = await gravarQuadros(pagina, () => medir(pagina), 80);
  conferirAndar(quadros, atual, 50);
  conferirSempre(quadros);
});

test('ligar e desligar "reduzir movimento" com a tela aberta: a barra fica com os percentuais e volta a andar', async ({
  page: pagina,
}) => {
  await abrirQuadroAQuadro(pagina);
  await pagina.clock.runFor(1300);
  await trocarPara(pagina, 'Mês');
  await expect(pagina.getByTestId('barra-do-periodo')).toHaveCount(2);
  await pagina.clock.runFor(34 * quadro);
  const [leveDoMes] = atual(await medir(pagina)).lidos;
  // Ligado no meio do caminho: a barra vai ao fim na hora.
  expect(
    Math.abs(atual(await medir(pagina)).divisa - leveDoMes),
  ).toBeGreaterThan(5);
  const conferirParada = (quadros) => {
    conferirSempre(quadros);
    for (const { barras } of quadros)
      for (const { divisa, contados, lidos } of barras) {
        expect(divisa).toBeCloseTo(lidos[0], 1);
        expect(contados).toEqual(lidos);
      }
  };
  for (const preferencia of ['reduce', 'no-preference']) {
    await preferirMovimento(pagina, preferencia);
    await pagina.clock.runFor(quadro);
    conferirParada(await gravarQuadros(pagina, () => medir(pagina), 20));
  }
  await trocarPara(pagina, 'Semana');
  const quadros = await gravarQuadros(pagina, () => medir(pagina), 80);
  conferirAndar(quadros, atual, leveDoMes);
  conferirSempre(quadros);
});

// VF-24: a tela não pode ser remontada quando o menu troca de lugar.
test('girar um tablet que cruza 960 px: o período fica, e nada se move de novo', async ({
  page: pagina,
}) => {
  await pagina.setViewportSize({ width: 768, height: 1024 });
  await abrirQuadroAQuadro(pagina);
  await trocarPara(pagina, 'Mês');
  await expect(pagina.getByTestId('barra-do-periodo')).toHaveCount(2);
  await pagina.clock.runFor(1300);
  const antes = await medir(pagina);
  for (const janela of [
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
  ]) {
    await pagina.setViewportSize(janela);
    const quadros = await gravarQuadros(pagina, () => medir(pagina), 20);
    await expect(pagina.getByRole('navigation', { name: 'Menu' })).toHaveCount(
      janela.width < 960 ? 0 : 1,
    );
    conferirSempre(quadros);
    for (const { destaque, contagens, opacidades, barras } of quadros) {
      expect({ destaque, contagens, opacidades }).toEqual({
        destaque: antes.destaque,
        contagens: antes.contagens,
        opacidades: antes.opacidades,
      });
      for (const { divisa, contados, lidos } of barras) {
        expect(divisa).toBeCloseTo(lidos[0], 0);
        expect(contados).toEqual(lidos);
      }
    }
    await expect(pagina.getByRole('radio', { name: 'Mês' })).toBeChecked();
  }
});

test.describe('com "reduzir movimento"', () => {
  test.use({ reducedMotion: 'reduce' });

  test('o estado final aparece na hora, sem deslocar, contar nem esmaecer', async ({
    page: pagina,
  }) => {
    const parado = async () => {
      const quadros = await gravarQuadros(pagina, () => medir(pagina), 20);
      conferirSempre(quadros);
      for (const doQuadro of quadros) {
        expect({ ...doQuadro, tempo: 0 }).toEqual(quadros[0]);
        for (const { divisa, lidos } of doQuadro.barras)
          expect(divisa).toBeCloseTo(lidos[0], 1);
        expect(new Set(doQuadro.opacidades)).toEqual(new Set([1]));
      }
    };
    await abrirQuadroAQuadro(pagina);
    await parado();
    await trocarPara(pagina, 'Mês');
    await expect(pagina.getByTestId('barra-do-periodo')).toHaveCount(2);
    await parado();
  });
});

test('estatísticas: palavra inteira em qualquer largura, linha inteira no celular e quatro iguais em 1280 px', async ({
  page: pagina,
  context: contexto,
}) => {
  await fixarDataEHora(contexto, instante);
  await entrarPeloComecar(pagina);
  await guardarRegistro(pagina, {
    texto: 'Almoço em família.',
    pilar: 'Relacionamento',
    parte: 'Família',
    emocao: 'Insatisfação',
  });
  await pagina.goto('/evolucao');
  for (const largura of [320, 390, 768, 960, 1024, 1280]) {
    await pagina.setViewportSize({ width: largura, height: 800 });
    // A faixa é só do computador: com ela na tela, a troca de layout acabou.
    await expect(pagina.getByTestId('faixa-das-baterias')).toHaveCount(
      largura < 960 ? 0 : 1,
    );
    for (const palavra of ['Relacionamento', 'Insatisfação']) {
      const texto = pagina.getByText(palavra, { exact: true });
      await expect(texto).toBeVisible();
      const linhas = await texto.evaluate((elemento) => {
        const trecho = document.createRange();
        trecho.selectNodeContents(elemento);
        return trecho.getClientRects().length;
      });
      expect(linhas, `${palavra} em ${largura} px`).toBe(1);
    }
    const regiao = pagina.getByRole('region', { name: 'Estatísticas' });
    const { cartoes, daRegiao } = await regiao.evaluate((elemento) => ({
      daRegiao: Math.round(elemento.getBoundingClientRect().width),
      cartoes: [
        'Registros',
        'Escolhas',
        'Emoção mais presente',
        'Pilar mais presente',
      ].map((rotulo) => {
        const texto = [...elemento.querySelectorAll('[dir="auto"]')].find(
          (candidato) => candidato.textContent === rotulo,
        );
        const { top, width } =
          texto.parentElement.parentElement.getBoundingClientRect();
        return { topo: Math.round(top), largura: Math.round(width) };
      }),
    }));
    const [registros, escolhas, emocao, pilar] = cartoes;
    // As duas contagens dividem sempre a mesma linha.
    expect(escolhas).toEqual(registros);
    if (largura < 400) {
      expect([emocao.largura, pilar.largura]).toEqual([daRegiao, daRegiao]);
    }
    if (largura === 1280)
      expect(cartoes, 'quatro iguais').toEqual(Array(4).fill(registros));
  }
});
