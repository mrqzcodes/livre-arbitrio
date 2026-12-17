/* eslint-disable no-console -- script de linha de comando */
// QA-03: medições com 5.000 registros fictícios, em Chromium real e com a CSP
// de produção (usa o servidor-de-producao.mjs, que lê o vercel.json).
// Mede: importar o arquivo, abrir Meu diário, calcular as baterias, rolar a
// linha do tempo e exportar. Só tempos e contagens saem; nada do conteúdo.
// Não reprova por lentidão: só falha se o roteiro não cumprir os passos
// (registros não entraram, lista não rolou com troca de conteúdo, etc.).
// Fora do CI normal: roda no workflow medicao-5000.yml ou à mão (na raiz):
//   1. npm run build --workspace app
//   2. node scripts/gerar-registros-ficticios.mjs
//   3. npx playwright install chromium   (ou CHROMIUM_PATH=/caminho/do/chrome)
//   4. node app/e2e/diario-5000.e2e.mjs [registros-ficticios.json]
// REPETICOES (padrão 3) repete cada medida; LENTIDAO_CPU (padrão 1) desacelera
// a CPU pelo protocolo do Chromium (Emulation.setCPUThrottlingRate).
import { spawn } from 'node:child_process';
import { cpus, totalmem } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const arquivoFicticio = resolve(process.argv[2] ?? 'registros-ficticios.json');
const porta = Number(process.env.PORTA_E2E ?? 4173);
const repeticoes = Number(process.env.REPETICOES ?? 3);
const lentidaoDaCpu = Number(process.env.LENTIDAO_CPU ?? 1);
const registrosEsperados = Number(process.env.REGISTROS ?? 5000);
const executablePath = process.env.CHROMIUM_PATH || undefined;
const base = `http://127.0.0.1:${porta}`;

const servidor = spawn(
  process.execPath,
  [resolve(raiz, 'app', 'e2e', 'servidor-de-producao.mjs')],
  { env: { ...process.env, PORTA_E2E: String(porta) }, stdio: 'inherit' },
);
for (let tentativa = 0; ; tentativa++) {
  if (
    await fetch(base).then(
      () => true,
      () => false,
    )
  )
    break;
  if (tentativa > 50) throw new Error('Servidor de produção não subiu.');
  await new Promise((pronto) => setTimeout(pronto, 200));
}

const ordenar = (valores) => [...valores].sort((menor, maior) => menor - maior);
const mediana = (valores) => ordenar(valores)[Math.floor(valores.length / 2)];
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
    baterias = [],
    quadros = [],
    exportar = [];
  const trocas = [];
  let registrosNaLista = 0;
  for (let vez = 0; vez < repeticoes; vez++) {
    const contexto = await navegador.newContext({
      viewport: { width: 1280, height: 800 },
      acceptDownloads: true,
    });
    const pagina = await contexto.newPage();
    // Diagnóstico: só erros de página e violações da CSP (sem conteúdo do diário).
    pagina.on('pageerror', (erro) =>
      console.error(
        'pageerror em',
        pagina.url(),
        erro.message.slice(0, 150),
        (erro.stack ?? '').split('\n').slice(1, 4).join(' | ').slice(0, 400),
      ),
    );
    pagina.on('console', (mensagem) => {
      if (mensagem.type() === 'error')
        console.error('console:', mensagem.text().slice(0, 200));
    });
    if (lentidaoDaCpu > 1) {
      const protocolo = await contexto.newCDPSession(pagina);
      await protocolo.send('Emulation.setCPUThrottlingRate', {
        rate: lentidaoDaCpu,
      });
    }

    // 0. Boas-vindas: o app só abre as telas depois de "Começar".
    await pagina.goto(base);
    await pagina.getByRole('button', { name: 'Começar' }).click();
    await pagina
      .locator('[role="heading"]')
      .first()
      .waitFor({ timeout: 30_000 });

    // 1. Importar: do envio do arquivo até aparecer "Importação concluída".
    await pagina.goto(`${base}/privacidade-e-dados/importar`);
    const botaoDeEscolher = pagina.getByRole('button', {
      name: 'Escolher arquivo',
    });
    await botaoDeEscolher.waitFor({ timeout: 30_000 });
    const [seletor] = await Promise.all([
      pagina.waitForEvent('filechooser'),
      botaoDeEscolher.click(),
    ]);
    const inicioDaImportacao = Date.now();
    await seletor.setFiles(arquivoFicticio);
    await pagina
      .getByText('Importação concluída')
      .waitFor({ timeout: 300_000 });
    importar.push(Date.now() - inicioDaImportacao);
    registrosNaLista = Number(
      await pagina
        .getByText('Entraram', { exact: true })
        .locator('xpath=following-sibling::*[1]')
        .innerText(),
    );
    if (registrosNaLista !== registrosEsperados) {
      throw new Error(
        `Entraram ${registrosNaLista} registros; esperado ${registrosEsperados}.`,
      );
    }

    // 2. Abrir Meu diário: da navegação até o primeiro registro na tela.
    //    O cartão das baterias só aparece depois de ler e calcular os
    //    registros: o tempo até a bateria Leve aparecer é o das baterias.
    const inicioDoDiario = Date.now();
    for (const rota of ['calendario', 'evolucao']) {
      // TEMP
      await pagina.goto(`${base}/meu-diario/${rota}`);
      await pagina.waitForTimeout(4000);
      console.error(
        'TEMP',
        rota,
        await pagina.locator('[role="heading"]').count(),
      );
    }
    for (const rota of ['pilares', 'leituras', 'escolhas-e-retornos']) {
      // TEMP
      await pagina.goto(`${base}/${rota}`);
      await pagina.waitForTimeout(4000);
      console.error(
        'TEMP',
        rota,
        await pagina.locator('[role="heading"]').count(),
      );
    }
    await pagina.goto(`${base}/meu-diario/linha-do-tempo`);
    await Promise.all([
      pagina
        .getByRole('img', { name: /^Leve/ })
        .first()
        .waitFor({ timeout: 120_000 })
        .then(() => baterias.push(Date.now() - inicioDoDiario)),
      pagina
        .locator('[data-testid="lista-do-diario"] [role="link"]')
        .first()
        .waitFor({ timeout: 120_000 })
        .then(() => abrir.push(Date.now() - inicioDoDiario)),
    ]).catch(async (erro) => {
      // Diagnóstico: só contagens e títulos da interface, nunca texto de registro.
      console.error(
        await pagina.evaluate(() => ({
          url: location.pathname,
          titulos: [...document.querySelectorAll('[role="heading"]')]
            .slice(0, 3)
            .map((titulo) => titulo.textContent.slice(0, 40)),
          links: document.querySelectorAll('[role="link"]').length,
          imagens: document.querySelectorAll('[role="img"]').length,
          lista: Boolean(
            document.querySelector('[data-testid="lista-do-diario"]'),
          ),
        })),
      );
      throw erro;
    });

    // 3. Rolar: 600 quadros, 1.000 px por quadro, medindo o intervalo entre
    //    quadros. Conta quantas vezes o primeiro registro visível mudou (só o
    //    número sai, nunca o texto).
    const rolagem = await pagina.evaluate(async () => {
      const alvo = document.querySelector('[data-testid="lista-do-diario"]');
      const primeiroVisivel = () => {
        for (const link of alvo.querySelectorAll('[role="link"]')) {
          const caixa = link.getBoundingClientRect();
          if (caixa.bottom > 0) return link.getAttribute('aria-label');
        }
        return null;
      };
      const duracoes = [];
      let anterior = performance.now();
      let ultimo = primeiroVisivel();
      let mudancas = 0;
      for (let quadro = 0; quadro < 600; quadro++) {
        alvo.scrollTop += 1000;
        await new Promise((pronto) => requestAnimationFrame(pronto));
        const agora = performance.now();
        duracoes.push(agora - anterior);
        anterior = agora;
        const atual = primeiroVisivel();
        if (atual !== ultimo) mudancas++;
        ultimo = atual;
      }
      return {
        duracoes,
        mudancas,
        rolado: alvo.scrollTop,
        altura: alvo.scrollHeight,
      };
    });
    if (rolagem.mudancas < 50 || rolagem.rolado < 100_000) {
      throw new Error(
        `A lista não rolou de verdade: ${rolagem.mudancas} trocas, ${rolagem.rolado} px de ${rolagem.altura}.`,
      );
    }
    quadros.push(rolagem.duracoes);
    trocas.push(rolagem.mudancas);

    // 4. Exportar: do toque em "Baixar arquivo" até o início do download.
    await pagina.goto(`${base}/privacidade-e-dados/exportar`);
    const botao = pagina.getByRole('button', { name: 'Baixar arquivo' });
    await botao.waitFor();
    const inicioDaExportacao = Date.now();
    const [download] = await Promise.all([
      pagina.waitForEvent('download', { timeout: 300_000 }),
      botao.click(),
    ]);
    exportar.push(Date.now() - inicioDaExportacao);
    await download.cancel();
    await contexto.close();
  }
  anotar('importar_ms', importar);
  anotar('abrir_meu_diario_ms', abrir);
  anotar('baterias_ms', baterias);
  anotar('exportar_ms', exportar);
  const todos = ordenar(quadros.flat());
  resultados.rolagem_quadros = {
    quadros: todos.length,
    mediana_ms: Math.round(todos[Math.floor(todos.length / 2)] * 10) / 10,
    p95_ms: Math.round(todos[Math.floor(todos.length * 0.95)] * 10) / 10,
    maximo_ms: Math.round(todos.at(-1) * 10) / 10,
    acima_de_50_ms: todos.filter((duracao) => duracao > 50).length,
    trocas_do_primeiro_registro_visivel: trocas,
  };
  resultados.registros_importados = registrosNaLista;
  resultados.repeticoes = repeticoes;
  resultados.lentidao_da_cpu = lentidaoDaCpu;
  resultados.navegador = navegador.version();
  resultados.maquina = {
    nucleos: cpus().length,
    modelo: cpus()[0]?.model,
    memoria_gb: Math.round(totalmem() / 2 ** 30),
  };
  console.log(JSON.stringify(resultados, null, 2));
} finally {
  await navegador.close();
  servidor.kill();
}
