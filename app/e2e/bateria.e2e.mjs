/* eslint-disable no-console -- script de linha de comando */
// Verificação em navegador real da onda da bateria (F0-07). Os testes em jsdom
// só leem estilos; este confere que o transform da onda de fato muda com o
// tempo e que fica parado com "reduzir movimento".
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

// Transform de cada onda, na ordem do documento.
const ler = (pagina) =>
  pagina.evaluate(() =>
    [...document.querySelectorAll('[data-testid="onda"]')].map((onda) => ({
      transform: getComputedStyle(onda).transform,
      largura: Math.round(onda.getBoundingClientRect().width),
      animacoes: onda.getAnimations().length,
    })),
  );

async function medir(navegador, reduzir) {
  const contexto = await navegador.newContext({
    reducedMotion: reduzir ? 'reduce' : 'no-preference',
  });
  const pagina = await contexto.newPage();
  await pagina.goto(url);
  await pagina.waitForSelector('[data-testid="onda"]');
  await pagina.waitForTimeout(300);
  const antes = await ler(pagina);
  await pagina.waitForTimeout(500);
  const depois = await ler(pagina);
  await contexto.close();
  return { antes, depois };
}

const navegador = await chromium.launch({ executablePath });
const falhas = [];
try {
  const solto = await medir(navegador, false);
  const parado = await medir(navegador, true);

  // Grande, médio e compacto: três larguras diferentes entre as ondas.
  const larguras = new Set(solto.antes.map((onda) => onda.largura));
  if (larguras.size < 3) falhas.push(`só ${larguras.size} tamanhos de onda`);

  solto.antes.forEach((onda, i) => {
    const agora = solto.depois[i];
    if (onda.transform === agora.transform)
      falhas.push(`onda ${i} (${onda.largura}px) parada: ${onda.transform}`);
  });
  parado.antes.forEach((onda, i) => {
    const agora = parado.depois[i];
    if (onda.transform !== agora.transform)
      falhas.push(`onda ${i} se moveu com reduzir movimento`);
  });
  console.log(`${solto.antes.length} ondas, ${larguras.size} tamanhos`);
} finally {
  await navegador.close();
}

if (falhas.length > 0) {
  console.error(falhas.join('\n'));
  process.exit(1);
}
console.log(
  'ok: a onda se move nos três tamanhos e para com reduzir movimento',
);
