/* eslint-disable no-console -- script de linha de comando */
// Verificação em navegador real da onda da bateria (F0-07). Os testes em jsdom
// só leem estilos; este confere, nos três tamanhos e nos dois temas:
//   1. o transform da onda muda com o tempo e para com "reduzir movimento";
//   2. a emenda do loop: a onda em t=0 e em t=fim do ciclo é a mesma imagem;
//   3. (compacta, Eli 02/12) a oscilação vertical (scaleY) se move e para com
//      "reduzir movimento", e o fundo e as bordas seguem cheios na escala
//      mínima e na máxima;
//   4. as colunas de pixels das duas bordas do interior ficam com a cor do
//      líquido em t=0, no meio e no fim do ciclo, com devicePixelRatio 1 e
//      2,0000000298023224 (o do Chrome do Windows em que a piscada apareceu:
//      a coluna da borda ficava branca na virada do ciclo). A comparação é
//      exata: no raster por software o defeito aparece só como 1 a 2 níveis
//      de cor a mais na coluna da borda, não como branco.
//
// LIMITE: a 3 reproduziu o defeito no raster por software do Chromium e
// falha sem a camada de 4 ondas; a 2 só prova a geometria da emenda. Nenhuma
// substitui olhar a tela no Chrome com GPU (Paint flashing e Layer borders).
//
// Fora do CI por enquanto: o projeto não tem Playwright como dependência nem
// job de e2e. Como rodar:
//   1. cd app && npx expo start --web   (catálogo só existe em desenvolvimento)
//   2. npm i --no-save playwright       (na raiz; não entra no package.json)
//   3. npx playwright install chromium  (ou CHROMIUM_PATH=/caminho/do/chrome)
//   4. node app/e2e/bateria.e2e.mjs     (URL=http://localhost:8081/catalogo)
import { chromium } from 'playwright';

const url = process.env.URL ?? 'http://localhost:8081/catalogo';
const executablePath = process.env.CHROMIUM_PATH || undefined;
const temas = ['light', 'dark'];

// Transform de cada onda, na ordem do documento.
const ler = (pagina) =>
  pagina.evaluate(() =>
    [...document.querySelectorAll('[data-testid="onda"]')].map((onda) => ({
      transform: getComputedStyle(onda).transform,
      oscilacao: (() => {
        const o = onda.closest('[data-testid="oscilacao"]');
        return o ? getComputedStyle(o).transform : null;
      })(),
      largura: Math.round(onda.getBoundingClientRect().width),
    })),
  );

async function abrir(navegador, { reduzir, tema, dpr = 1 }) {
  const contexto = await navegador.newContext({
    reducedMotion: reduzir ? 'reduce' : 'no-preference',
    colorScheme: tema,
    deviceScaleFactor: dpr,
    viewport: { width: 700, height: 800 },
  });
  const pagina = await contexto.newPage();
  await pagina.goto(url);
  await pagina.waitForSelector('[data-testid="onda"]');
  await pagina.waitForTimeout(300);
  return { contexto, pagina };
}

async function medirMovimento(navegador, opcoes) {
  const { contexto, pagina } = await abrir(navegador, opcoes);
  const antes = await ler(pagina);
  await pagina.waitForTimeout(500);
  const depois = await ler(pagina);
  await contexto.close();
  return { antes, depois };
}

// Diferença entre a imagem do interior em t=0 e a 0,001 ms do fim do ciclo.
async function medirEmenda(navegador, tema) {
  const { contexto, pagina } = await abrir(navegador, {
    reduzir: false,
    tema,
  });
  const total = await pagina.evaluate(
    () => document.querySelectorAll('[data-testid="onda"]').length,
  );
  const resultados = [];
  for (let i = 0; i < total; i++) {
    const caixa = await pagina.evaluate(
      ([i, osc]) => {
        const onda = document.querySelectorAll('[data-testid="onda"]')[i];
        // O interior é o ancestral que recorta (na compacta há a camada da
        // oscilação entre a onda e ele).
        let p = onda.parentElement;
        while (getComputedStyle(p).overflow !== 'hidden') p = p.parentElement;
        p.scrollIntoView({ block: 'center' });
        onda.getAnimations()[0].pause();
        // Fixa a oscilação (só a compacta): 0 = escala mínima, 1 = máxima.
        const o = onda.closest('[data-testid="oscilacao"]');
        if (o) {
          const a = o.getAnimations()[0];
          a.pause();
          a.currentTime = osc * (a.effect.getTiming().duration - 0.001);
        }
        const r = p.getBoundingClientRect();
        // Só o interior, sem a borda do contorno.
        return {
          x: r.x + p.clientLeft,
          y: r.y + p.clientTop,
          width: p.clientWidth,
          height: p.clientHeight,
        };
      },
      [i, 0],
    );
    const tirar = async (t) => {
      await pagina.evaluate(
        ([i, t]) => {
          const a = document
            .querySelectorAll('[data-testid="onda"]')
            [i].getAnimations()[0];
          a.currentTime = t < 0 ? a.effect.getTiming().duration + t : t;
        },
        [i, t],
      );
      return (await pagina.screenshot({ clip: caixa })).toString('base64');
    };
    const inicio = await tirar(0);
    const fim = await tirar(-0.001);
    const diferenca = await pagina.evaluate(
      async ([a, b]) => {
        const ler = async (s) => {
          const img = new Image();
          img.src = 'data:image/png;base64,' + s;
          await img.decode();
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          const x = c.getContext('2d');
          x.drawImage(img, 0, 0);
          return x.getImageData(0, 0, img.width, img.height).data;
        };
        const d1 = await ler(a);
        const d2 = await ler(b);
        let pixels = 0;
        for (let k = 0; k < d1.length; k += 4) {
          const m = Math.max(
            Math.abs(d1[k] - d2[k]),
            Math.abs(d1[k + 1] - d2[k + 1]),
            Math.abs(d1[k + 2] - d2[k + 2]),
          );
          if (m > 64) pixels++;
        }
        return pixels;
      },
      [inicio, fim],
    );
    resultados.push({ i, largura: Math.round(caixa.width), diferenca });
  }
  await contexto.close();
  return resultados;
}

// Colunas das bordas esquerda e direita do interior, nas linhas de líquido.
async function medirBordas(navegador, tema, dpr) {
  const { contexto, pagina } = await abrir(navegador, {
    reduzir: false,
    tema,
    dpr,
  });
  const total = await pagina.evaluate(
    () => document.querySelectorAll('[data-testid="onda"]').length,
  );
  const falhas = [];
  for (const osc of [0, 1])
    for (let i = 0; i < total; i++) {
      const caixa = await pagina.evaluate(
        ([i, osc]) => {
          const onda = document.querySelectorAll('[data-testid="onda"]')[i];
          // O interior é o ancestral que recorta (na compacta há a camada da
          // oscilação entre a onda e ele).
          let p = onda.parentElement;
          while (getComputedStyle(p).overflow !== 'hidden') p = p.parentElement;
          p.scrollIntoView({ block: 'center' });
          onda.getAnimations()[0].pause();
          // Fixa a oscilação (só a compacta): 0 = escala mínima, 1 = máxima.
          const o = onda.closest('[data-testid="oscilacao"]');
          if (o) {
            const a = o.getAnimations()[0];
            a.pause();
            a.currentTime = osc * (a.effect.getTiming().duration - 0.001);
          }
          const r = p.getBoundingClientRect();
          // Só o interior, sem a borda do contorno.
          return {
            x: r.x + p.clientLeft,
            y: r.y + p.clientTop,
            width: p.clientWidth,
            height: p.clientHeight,
          };
        },
        [i, osc],
      );
      const medidas = {};
      for (const t of [0, 0.5, -0.001]) {
        await pagina.evaluate(
          ([i, t]) => {
            const a = document
              .querySelectorAll('[data-testid="onda"]')
              [i].getAnimations()[0];
            const d = a.effect.getTiming().duration;
            a.currentTime = t === 0.5 ? d / 2 : t < 0 ? d + t : t;
          },
          [i, t],
        );
        const png = (await pagina.screenshot({ clip: caixa })).toString(
          'base64',
        );
        const ruins = await pagina.evaluate(async (s) => {
          const img = new Image();
          img.src = 'data:image/png;base64,' + s;
          await img.decode();
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          const x = c.getContext('2d');
          x.drawImage(img, 0, 0);
          const W = img.width;
          const H = img.height;
          const d = x.getImageData(0, 0, W, H).data;
          const cor = (a, y) => [0, 1, 2].map((k) => d[(y * W + a) * 4 + k]);
          // Linhas de líquido: onde o centro tem a cor da base. Fora dos cantos
          // arredondados de baixo (15% da altura) e abaixo da crista.
          const base = cor(W >> 1, H - 3);
          const igual = (p, q, tol = 40) =>
            p.every((v, k) => Math.abs(v - q[k]) <= tol);
          let linhas = 0;
          let ruinsEsq = 0;
          let ruinsDir = 0;
          for (let y = Math.floor(H * 0.5); y < H - Math.ceil(H * 0.15); y++) {
            if (!igual(cor(W >> 1, y), base)) continue;
            linhas++;
            if (!igual(cor(0, y), base, 0)) ruinsEsq++;
            if (!igual(cor(W - 1, y), base, 0)) ruinsDir++;
          }
          // Fundo: a linha logo acima dos cantos arredondados é só líquido.
          const yFundo = H - Math.ceil(H * 0.15) - 1;
          let ruinsFundo = 0;
          for (let xx = 1; xx < W - 1; xx++)
            if (!igual(cor(xx, yFundo), base)) ruinsFundo++;
          return { linhas, ruinsEsq, ruinsDir, ruinsFundo };
        }, png);
        medidas[t] = ruins;
      }
      // A linha de base é o meio do ciclo: o recorte já deixa a coluna da borda
      // um pouco mais clara. Na virada (t=0 e t=fim) não pode ser pior.
      const meio = medidas[0.5];
      for (const t of [0, -0.001]) {
        const m = medidas[t];
        if (m.linhas < 3) continue; // líquido baixo: quase só crista
        const pior = (lado) => m[lado] - meio[lado] > 3;
        if (pior('ruinsEsq') || pior('ruinsDir'))
          falhas.push(
            `${tema} dpr ${dpr} osc ${osc}: onda ${i} (${Math.round(caixa.width)}px) t=${t}: borda sem líquido na virada, esq ${m.ruinsEsq} (meio ${meio.ruinsEsq}), dir ${m.ruinsDir} (meio ${meio.ruinsDir}) de ${m.linhas} linhas`,
          );
        if (m.linhas >= 3 && m.ruinsFundo > 0)
          falhas.push(
            `${tema} dpr ${dpr} osc ${osc}: onda ${i} t=${t}: ${m.ruinsFundo} pixels sem líquido na linha do fundo`,
          );
      }
    }
  await contexto.close();
  return falhas;
}

const navegador = await chromium.launch({ executablePath });
const falhas = [];
try {
  for (const tema of temas) {
    const solto = await medirMovimento(navegador, { reduzir: false, tema });
    const parado = await medirMovimento(navegador, { reduzir: true, tema });

    // Grande, médio e compacto: três larguras diferentes entre as ondas.
    const larguras = new Set(solto.antes.map((onda) => onda.largura));
    if (larguras.size < 3)
      falhas.push(`${tema}: só ${larguras.size} tamanhos de onda`);

    solto.antes.forEach((onda, i) => {
      if (onda.transform === solto.depois[i].transform)
        falhas.push(
          `${tema}: onda ${i} (${onda.largura}px) parada: ${onda.transform}`,
        );
    });
    solto.antes.forEach((onda, i) => {
      if (onda.oscilacao && onda.oscilacao === solto.depois[i].oscilacao)
        falhas.push(`${tema}: oscilação ${i} parada: ${onda.oscilacao}`);
    });
    const comOscilacao = solto.antes.filter((o) => o.oscilacao).length;
    if (comOscilacao === 0) falhas.push(`${tema}: nenhuma onda oscila`);
    if (comOscilacao === solto.antes.length)
      falhas.push(`${tema}: todas as ondas oscilam, só a compacta deve`);
    parado.antes.forEach((onda, i) => {
      if (onda.oscilacao !== parado.depois[i].oscilacao)
        falhas.push(`${tema}: oscilação ${i} se moveu com reduzir movimento`);
      if (onda.transform !== parado.depois[i].transform)
        falhas.push(`${tema}: onda ${i} se moveu com reduzir movimento`);
    });

    // Tolerância: alguns pixels de antialias da crista por causa dos
    // 0,001 ms que faltam; uma emenda errada muda centenas de pixels.
    for (const e of await medirEmenda(navegador, tema)) {
      if (e.diferenca > 30)
        falhas.push(
          `${tema}: emenda da onda ${e.i} (${e.largura}px): ${e.diferenca} pixels diferentes`,
        );
    }
    for (const dpr of [1, 2.0000000298023224])
      falhas.push(...(await medirBordas(navegador, tema, dpr)));
    console.log(
      `${tema}: ${solto.antes.length} ondas, ${larguras.size} tamanhos`,
    );
  }
} finally {
  await navegador.close();
}

if (falhas.length > 0) {
  console.error(falhas.join('\n'));
  process.exit(1);
}
console.log(
  'ok: move, para com reduzir movimento e emenda sem salto, nos três tamanhos e nos dois temas',
);
