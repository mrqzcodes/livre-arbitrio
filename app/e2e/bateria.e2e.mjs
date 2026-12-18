/* eslint-disable no-console -- script de linha de comando */
// Verificação em navegador real da onda da bateria (F0-07, refeita em 02/12).
// Os testes em jsdom leem estilos; este confere no Chromium, nos três tamanhos
// e nos dois temas, que a animação CSS existe e roda de verdade:
//   1. cada onda tem uma animação CSS (getAnimations) de ciclo infinito, com
//      4400 ms no Leve e 5800 ms no Pesado, e ela está "running";
//   2. a bateria com emMovimento={false} (catálogo) fica com a animação
//      "paused", sem ser removida;
//   3. com "reduzir movimento" ligado, nenhuma onda tem animação.
// Não confere a posição da onda. O que continua sendo olhado a olho no
// navegador (Eli): tranco no fim do ciclo, Leve e Pesado sem ondular juntas e,
// na aba Performance do DevTools, nenhum script da bateria a cada quadro.
//
// Fora do CI: roda à mão (o job e2e só roda os *.spec.mjs). O Playwright agora
// é dependência de app; o passo 2 abaixo não é mais necessário. Como rodar:
//   1. cd app && npx expo start --web   (catálogo só existe em desenvolvimento)
//   2. npm i --no-save playwright       (na raiz; não entra no package.json)
//   3. npx playwright install chromium  (ou CHROMIUM_PATH=/caminho/do/chrome)
//   4. node app/e2e/bateria.e2e.mjs     (URL=http://localhost:8081/catalogo)
import { chromium } from 'playwright';

const url = process.env.URL ?? 'http://localhost:8081/catalogo';
const executablePath = process.env.CHROMIUM_PATH || undefined;
const temas = ['light', 'dark'];

async function ler(navegador, { reduzir, tema }) {
  const contexto = await navegador.newContext({
    reducedMotion: reduzir ? 'reduce' : 'no-preference',
    colorScheme: tema,
    viewport: { width: 700, height: 800 },
  });
  const pagina = await contexto.newPage();
  await pagina.goto(url);
  await pagina.waitForSelector('[data-testid="onda"]');
  await pagina.waitForTimeout(500);
  // O servidor de desenvolvimento pode recarregar a página uma vez.
  await pagina.waitForSelector('[data-testid="onda"]');
  const ondas = await pagina.evaluate(() =>
    [...document.querySelectorAll('[data-testid="onda"]')].map((onda) => {
      const animacoes = onda.getAnimations();
      const animacao = animacoes[0];
      return {
        largura: Math.round(onda.getBoundingClientRect().width),
        quantas: animacoes.length,
        estado: animacao ? animacao.playState : null,
        ciclo: animacao ? animacao.effect.getTiming().duration : null,
        repeticoes: animacao ? animacao.effect.getTiming().iterations : null,
        rotulo: onda.closest('[role="img"]')?.getAttribute('aria-label'),
      };
    }),
  );
  await contexto.close();
  return ondas;
}

const navegador = await chromium.launch({ executablePath });
const falhas = [];
try {
  for (const tema of temas) {
    const solto = await ler(navegador, { reduzir: false, tema });
    const parado = await ler(navegador, { reduzir: true, tema });

    const larguras = new Set(solto.map((onda) => onda.largura));
    if (larguras.size < 3)
      falhas.push(`${tema}: só ${larguras.size} tamanhos de onda`);

    // Algumas baterias do catálogo são as do caso emMovimento={false}.
    const pausadas = solto.filter((onda) => onda.estado === 'paused');
    const rodando = solto.filter((onda) => onda.estado === 'running');
    if (pausadas.length === 0)
      falhas.push(`${tema}: nenhuma onda pausada (emMovimento={false})`);
    if (rodando.length === 0) falhas.push(`${tema}: nenhuma onda rodando`);
    if (rodando.length + pausadas.length !== solto.length)
      falhas.push(`${tema}: onda sem animação com o movimento ligado`);

    for (const onda of solto) {
      if (onda.quantas !== 1)
        falhas.push(`${tema}: ${onda.rotulo}: ${onda.quantas} animações`);
      if (onda.repeticoes !== Infinity)
        falhas.push(`${tema}: ${onda.rotulo}: animação não é infinita`);
      const esperado = onda.rotulo?.startsWith('Leve') ? 4400 : 5800;
      if (onda.ciclo !== esperado)
        falhas.push(
          `${tema}: ${onda.rotulo}: ciclo ${onda.ciclo} ms, esperado ${esperado}`,
        );
    }
    for (const onda of parado)
      if (onda.quantas !== 0)
        falhas.push(`${tema}: ${onda.rotulo}: animação com reduzir movimento`);

    console.log(
      `${tema}: ${solto.length} ondas, ${rodando.length} rodando, ${pausadas.length} pausadas`,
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
  'ok: ciclos de 4,4 s e 5,8 s, parada só com emMovimento={false}, tudo parado com reduzir movimento',
);
