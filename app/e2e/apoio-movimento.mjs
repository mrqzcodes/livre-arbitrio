// Medida do movimento com o relógio simulado do Playwright: o teste avança um
// quadro de cada vez e confere se as amostras seguem a curva e a duração. As
// curvas são as de src/ui/tokens.ts (o arquivo é .mjs e não importa o TS).
import { expect } from './apoio.mjs';

export const curvas = {
  folha: [0.32, 0.72, 0, 1],
  saida: [0.22, 1, 0.36, 1],
  valor: [0.65, 0, 0.35, 1],
  nivel: [0.77, 0, 0.175, 1],
  cor: [0.25, 0.1, 0.25, 1],
};
export const quadro = 16;

// cubic-bezier(x1, y1, x2, y2) do CSS: o progresso no instante `fracao` (0 a 1).
function bezier([x1, y1, x2, y2], fracao) {
  const ponto = (inicio, fim, parte) =>
    3 * inicio * parte * (1 - parte) ** 2 +
    3 * fim * parte ** 2 * (1 - parte) +
    parte ** 3;
  let menor = 0;
  let maior = 1;
  for (let vez = 0; vez < 50; vez += 1) {
    const meio = (menor + maior) / 2;
    if (ponto(x1, x2, meio) < fracao) menor = meio;
    else maior = meio;
  }
  return ponto(y1, y2, (menor + maior) / 2);
}

// Algum começo entre os dois instantes põe todas as amostras na curva? Cada
// amostra é { tempo, progresso }; a tolerância cobre o arredondamento de px.
export function seguemACurva(
  amostras,
  { duracao, curva, comecoMinimo, comecoMaximo },
) {
  for (let comeco = comecoMinimo; comeco <= comecoMaximo; comeco += 1) {
    const cabem = amostras.every(({ tempo, progresso }) => {
      const fracao = Math.min(1, Math.max(0, (tempo - comeco) / duracao));
      return Math.abs(bezier(curva, fracao) - progresso) < 0.03;
    });
    if (cabem) return true;
  }
  return false;
}

// Os quadros em movimento seguem a curva, a partir do último quadro parado?
// `progressoDe` lê de cada quadro { tempo, ... } um valor de 0 a 1.
export function andaNaCurva(quadros, progressoDe, { duracao, curva }) {
  const parado = quadros.findLastIndex(
    (doQuadro) => progressoDe(doQuadro) <= 0.001,
  );
  const amostras = quadros.slice(parado + 1).map((doQuadro) => ({
    tempo: doQuadro.tempo,
    progresso: progressoDe(doQuadro),
  }));
  if (parado < 0 || amostras.length < 10) return false;
  return seguemACurva(amostras, {
    duracao,
    curva,
    comecoMinimo: quadros[parado].tempo - quadro,
    comecoMaximo: quadros[parado].tempo + quadro,
  });
}

// As duas baterias do diário: o que o leitor de tela lê, onde ela começa, o número
// escrito (com o nome embaixo dele) e o nível do líquido, de 0 a 100, pela altura na
// tela.
export const medirBaterias = (pagina) =>
  pagina
    .locator('[data-testid="baterias-do-topo"] [role="img"]')
    .evaluateAll((medidas) =>
      medidas.map((medida) => {
        const caixa = (nome) =>
          medida
            .querySelector(`[data-testid="${nome}"]`)
            ?.getBoundingClientRect();
        const base = caixa('base-do-liquido');
        const liquido = caixa('liquido');
        return {
          lido: medida.getAttribute('aria-label'),
          esquerda: medida.offsetLeft,
          escrito: medida.textContent.replace(/Leve|Pesado/, ''),
          nivel: liquido
            ? (100 * (base.bottom - liquido.top)) / base.height
            : 0,
        };
      }),
    );

// Avança o relógio quadro a quadro e mede em cada um, começando pelo de agora.
export async function gravarQuadros(pagina, medir, vezes) {
  const quadros = [{ tempo: 0, ...(await medir()) }];
  for (let vez = 1; vez <= vezes; vez += 1) {
    await pagina.clock.runFor(quadro);
    quadros.push({ tempo: vez * quadro, ...(await medir()) });
  }
  return quadros;
}

export async function pausarORelogio(pagina) {
  const agora = await pagina.evaluate(() => Date.now());
  await pagina.clock.pauseAt(agora + 1000);
}

// Com o relógio parado, o app só anda quando o teste o anda, e uma navegação ou uma
// tecla pode chegar à tela depois do comando: avança `passo` ms de cada vez até
// `conferir` passar.
export async function andarAte(pagina, conferir, passo = quadro) {
  await expect(async () => {
    await pagina.clock.runFor(passo);
    await conferir();
  }).toPass({ intervals: [20], timeout: 5000 });
}
