/* eslint-disable no-console -- script de linha de comando */
// ATENÇÃO: este roteiro ainda não foi executado. Os seletores e os textos foram
// conferidos só por leitura do código das telas; ajuste o que falhar na primeira rodada.
// QA-03: medições com 5.000 registros fictícios, em Chromium real.
// Mede: importar o arquivo, abrir Meu diário (linha do tempo), rolar a linha
// do tempo e exportar. Só o tempo e o número de registros saem; nada do
// conteúdo. Fora do CI: roda à mão (o job e2e só roda os *.spec.mjs). Como rodar (na raiz):
//   1. npm run build                       (gera app/dist)
//   2. node scripts/gerar-registros-ficticios.mjs
//   3. (o playwright já é dependência de app; nada a instalar)
//   4. npx playwright install chromium     (ou CHROMIUM_PATH=/caminho/do/chrome)
//   5. node app/e2e/diario-5000.e2e.mjs [registros-ficticios.json]
// Serve app/dist neste processo, em http://localhost:PORTA (PORTA=8099).
// Cada medida é repetida REPETICOES vezes (padrão 3); sai a lista e a mediana.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const dist = join(raiz, 'app', 'dist');
const arquivoFicticio = resolve(process.argv[2] ?? 'registros-ficticios.json');
const porta = Number(process.env.PORTA ?? 8099);
const repeticoes = Number(process.env.REPETICOES ?? 3);
const executablePath = process.env.CHROMIUM_PATH || undefined;
const tipos = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
};

// Equivalente ao cleanUrls do vercel.json: /x -> x.html ou x/index.html.
const servidor = createServer((pedido, resposta) => {
  const caminho = decodeURIComponent(new URL(pedido.url, 'http://x').pathname);
  const candidatos = [caminho, `${caminho}.html`, join(caminho, 'index.html')];
  const encontrado = candidatos
    .map((candidato) => join(dist, candidato))
    .find(
      (candidato) =>
        candidato.startsWith(dist) &&
        existsSync(candidato) &&
        statSync(candidato).isFile(),
    );
  if (!encontrado) {
    resposta.writeHead(404).end();
    return;
  }
  resposta.writeHead(200, {
    'Content-Type': tipos[extname(encontrado)] ?? 'application/octet-stream',
  });
  resposta.end(readFileSync(encontrado));
});
await new Promise((pronto) => servidor.listen(porta, pronto));
const base = `http://localhost:${porta}`;

const mediana = (valores) =>
  [...valores].sort((menor, maior) => menor - maior)[
    Math.floor(valores.length / 2)
  ];
const arredondar = (valor) => Math.round(valor);
const resultados = {};
function anotar(nome, valores) {
  resultados[nome] = {
    medidas_ms: valores.map(arredondar),
    mediana_ms: arredondar(mediana(valores)),
  };
}

const navegador = await chromium.launch({ executablePath });
try {
  // Um contexto por repetição: banco vazio, depois importa os 5.000.
  const importar = [],
    abrir = [],
    quadros = [],
    exportar = [];
  let registrosNaLista = 0;
  for (let vez = 0; vez < repeticoes; vez++) {
    const contexto = await navegador.newContext({
      viewport: { width: 1280, height: 800 },
      acceptDownloads: true,
    });
    const pagina = await contexto.newPage();

    // 1. Importar: do toque em "Escolher arquivo" até aparecer "Importação concluída".
    await pagina.goto(`${base}/privacidade-e-dados/importar`);
    const [seletor] = await Promise.all([
      pagina.waitForEvent('filechooser'),
      pagina.getByRole('button', { name: 'Escolher arquivo' }).click(),
    ]);
    const inicioDaImportacao = Date.now();
    await seletor.setFiles(arquivoFicticio);
    await pagina
      .getByText('Importação concluída')
      .waitFor({ timeout: 120_000 });
    importar.push(Date.now() - inicioDaImportacao);
    registrosNaLista = Number(
      await pagina
        .locator('text=Entraram')
        .locator('xpath=following-sibling::*[1]')
        .innerText(),
    );

    // 2. Abrir Meu diário: da navegação até o primeiro dia da lista na tela.
    const inicioDoDiario = Date.now();
    await pagina.goto(`${base}/meu-diario/linha-do-tempo`);
    await pagina
      .locator('[role="heading"][aria-level="2"]')
      .first()
      .waitFor({ timeout: 60_000 });
    abrir.push(Date.now() - inicioDoDiario);

    // 3. Rolar: 600 quadros, 1.000 px por quadro, medindo o intervalo entre quadros.
    const intervalos = await pagina.evaluate(async () => {
      const rolavel = [...document.querySelectorAll('*')]
        .filter(
          (elemento) =>
            elemento.scrollHeight > elemento.clientHeight + 100 &&
            getComputedStyle(elemento).overflowY !== 'visible',
        )
        .sort((menor, maior) => maior.scrollHeight - menor.scrollHeight)[0];
      const alvo = rolavel ?? document.scrollingElement;
      const duracoes = [];
      let anterior = performance.now();
      for (let quadro = 0; quadro < 600; quadro++) {
        alvo.scrollTop += 1000;
        await new Promise((pronto) => requestAnimationFrame(pronto));
        const agora = performance.now();
        duracoes.push(agora - anterior);
        anterior = agora;
      }
      return duracoes;
    });
    quadros.push(intervalos);

    // 4. Exportar: do toque em "Baixar arquivo" até o início do download.
    await pagina.goto(`${base}/privacidade-e-dados/exportar`);
    const botao = pagina.getByRole('button', { name: 'Baixar arquivo' });
    await botao.waitFor();
    const inicioDaExportacao = Date.now();
    const [download] = await Promise.all([
      pagina.waitForEvent('download', { timeout: 120_000 }),
      botao.click(),
    ]);
    exportar.push(Date.now() - inicioDaExportacao);
    await download.cancel();
    await contexto.close();
  }
  anotar('importar_ms', importar);
  anotar('abrir_meu_diario_ms', abrir);
  anotar('exportar_ms', exportar);
  const todos = quadros.flat().sort((menor, maior) => menor - maior);
  resultados.rolagem_quadros = {
    quadros: todos.length,
    mediana_ms: Math.round(todos[Math.floor(todos.length / 2)] * 10) / 10,
    p95_ms: Math.round(todos[Math.floor(todos.length * 0.95)] * 10) / 10,
    maximo_ms: Math.round(todos.at(-1) * 10) / 10,
    acima_de_50_ms: todos.filter((duracao) => duracao > 50).length,
  };
  resultados.registros_importados = registrosNaLista;
  resultados.navegador = navegador.version();
  console.log(JSON.stringify(resultados, null, 2));
} finally {
  await navegador.close();
  servidor.close();
}
