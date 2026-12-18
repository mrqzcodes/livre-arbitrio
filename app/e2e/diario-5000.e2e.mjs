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
// Use só o arquivo fictício do gerador, nunca um diário real: um erro do
// Playwright ou do app pode mostrar um trecho do arquivo no terminal.
// REGISTROS (padrão 5000) é quantos registros o arquivo tem; abaixo de 1.000
// o roteiro é um controle (sem rolagem). REPETICOES (padrão 3) repete cada medida; LENTIDAO_CPU (padrão 1) desacelera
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

if (
  await fetch(base).then(
    () => true,
    () => false,
  )
) {
  throw new Error(`A porta ${porta} já está ocupada; use PORTA_E2E.`);
}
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

// Um contexto por repetição: banco vazio, depois importa os 5.000.
const importar = [],
  abrir = [],
  baterias = [],
  exportar = [],
  marcosDoRegistro = [],
  marcosDaBateria = [],
  leiturasDoBanco = [];
const rolagens = {
  dedo: { quadros: [], trocas: [] },
  estresse: { quadros: [], trocas: [] },
};
const comRolagem = registrosEsperados >= 1000;
// Links de registro (href /registro?id=...); as abas do diário também são role=link.
const seletorDeRegistro =
  '[data-testid="lista-do-diario"] a[href^="/registro?"]';
const navegador = await chromium.launch({ executablePath });
try {
  let registrosNaLista = 0;
  for (let vez = 0; vez < repeticoes; vez++) {
    const contexto = await navegador.newContext({
      viewport: { width: 1280, height: 800 },
      acceptDownloads: true,
    });
    const pagina = await contexto.newPage();
    // Erro de página (só a mensagem do motor, sem conteúdo do diário).
    pagina.on('pageerror', (erro) =>
      console.error('pageerror:', erro.message.slice(0, 150)),
    );
    pagina.on('console', (mensagem) => {
      if (mensagem.type() === 'error')
        console.error('console:', mensagem.text().slice(0, 200));
    });
    // Marca, dentro da página, quando o 1.º registro e a bateria Leve entram no
    // DOM (ms desde o início da navegação). Só tempos; nada do conteúdo.
    await pagina.addInitScript(() => {
      window.__marcos = {};
      const procurar = [
        ['registro', 'a[href^="/registro?"]'],
        ['bateria', '[role="img"][aria-label^="Leve"]'],
      ];
      new MutationObserver(() => {
        for (const [nome, seletor] of procurar) {
          if (
            window.__marcos[nome] === undefined &&
            document.querySelector(seletor)
          )
            window.__marcos[nome] = performance.now();
        }
      }).observe(document, { childList: true, subtree: true });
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
    // Espera Meu diário: o título das boas-vindas já está na tela antes de a
    // marca de vista ser gravada, e o goto seguinte recarrega a página e
    // interrompe essa gravação, mostrando as boas-vindas de novo.
    await pagina.waitForURL(/\/meu-diario$/, { timeout: 30_000 });
    await pagina
      .getByRole('heading', { name: 'Meu diário', level: 1 })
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

    // 2. Exportar: do toque em "Baixar arquivo" até o início do download.
    //    Vem antes do diário para o resultado parcial sair se o diário falhar.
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
    // 3. Abrir Meu diário: da navegação até o primeiro REGISTRO na tela (as
    //    abas também são links, por isso o filtro por href de registro) e até
    //    a bateria Leve. O cartão das baterias só aparece depois de ler e
    //    calcular os registros.
    const inicioDoDiario = Date.now();
    await pagina.goto(`${base}/meu-diario/linha-do-tempo`);
    await Promise.all([
      pagina
        .getByRole('img', { name: /^Leve/ })
        .first()
        .waitFor({ timeout: 120_000 })
        .then(() => baterias.push(Date.now() - inicioDoDiario)),
      pagina
        .locator(seletorDeRegistro)
        .first()
        .waitFor({ timeout: 120_000 })
        .then(() => abrir.push(Date.now() - inicioDoDiario)),
    ]);
    const marcos = await pagina.evaluate(() => ({
      ...window.__marcos,
      // Confere que o seletor de registro não casa com as abas.
      registrosNasAbas: document.querySelectorAll(
        '[role="navigation"] a[href^="/registro?"]',
      ).length,
      registrosNaLista: document.querySelectorAll(
        '[data-testid="lista-do-diario"] a[href^="/registro?"]',
      ).length,
    }));
    if (marcos.registrosNasAbas !== 0 || marcos.registrosNaLista === 0) {
      throw new Error(
        'O seletor de registro não separa as abas dos registros.',
      );
    }
    marcosDoRegistro.push(marcos.registro);
    marcosDaBateria.push(marcos.bateria);

    // Custo bruto de ler o banco (todas as lojas, uma transação), na própria
    // página, para separar leitura de cálculo e desenho. Só números.
    leiturasDoBanco.push(
      await pagina.evaluate(async () => {
        const [{ name }] = await indexedDB.databases();
        const banco = await new Promise((pronto, falhou) => {
          const pedido = indexedDB.open(name);
          pedido.onsuccess = () => pronto(pedido.result);
          pedido.onerror = () => falhou(pedido.error);
        });
        const lojas = [...banco.objectStoreNames];
        const inicio = performance.now();
        const transacao = banco.transaction(lojas, 'readonly');
        const linhas = await Promise.all(
          lojas.map(
            (loja) =>
              new Promise((pronto, falhou) => {
                const pedido = transacao.objectStore(loja).getAll();
                pedido.onsuccess = () => pronto(pedido.result.length);
                pedido.onerror = () => falhou(pedido.error);
              }),
          ),
        );
        const duracao = performance.now() - inicio;
        banco.close();
        return {
          ms: duracao,
          linhas: linhas.reduce((soma, quantidade) => soma + quantidade, 0),
        };
      }),
    );

    // 4. Rolar. "dedo": 75 px por quadro (ritmo de dedo). "estresse": 1.000 px
    //    por quadro. 600 quadros cada, medindo o intervalo entre quadros e
    //    contando quantas vezes o primeiro registro visível mudou (só o número
    //    sai, nunca o texto). Cada rolagem começa do topo, com um registro
    //    desenhado.
    if (comRolagem) {
      for (const [nome, passo, minimoDePixels] of [
        ['dedo', 75, 20_000],
        ['estresse', 1000, 100_000],
      ]) {
        const rolagem = await pagina.evaluate(
          async ({ passo }) => {
            const alvo = document.querySelector(
              '[data-testid="lista-do-diario"]',
            );
            alvo.scrollTop = 0;
            await new Promise((pronto) => requestAnimationFrame(pronto));
            const primeiroVisivel = () => {
              for (const link of alvo.querySelectorAll(
                'a[href^="/registro?"]',
              )) {
                if (link.getBoundingClientRect().bottom > 0)
                  return link.getAttribute('aria-label');
              }
              return null;
            };
            const duracoes = [];
            let anterior = performance.now();
            let ultimo = primeiroVisivel();
            if (ultimo === null) return { semRegistro: true };
            let mudancas = 0;
            for (let quadro = 0; quadro < 600; quadro++) {
              alvo.scrollTop += passo;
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
          },
          { passo },
        );
        if (
          rolagem.semRegistro ||
          rolagem.mudancas < 50 ||
          rolagem.rolado < minimoDePixels
        ) {
          throw new Error(
            `A rolagem "${nome}" não rolou de verdade: ${rolagem.mudancas} trocas, ${rolagem.rolado} px de ${rolagem.altura}.`,
          );
        }
        rolagens[nome].quadros.push(rolagem.duracoes);
        rolagens[nome].trocas.push(rolagem.mudancas);
      }
    }

    await contexto.close();
  }
  anotar('importar_ms', importar);
  anotar('abrir_meu_diario_ms', abrir);
  anotar('baterias_ms', baterias);
  anotar('exportar_ms', exportar);
  anotar('registro_no_dom_ms_na_pagina', marcosDoRegistro);
  anotar('bateria_no_dom_ms_na_pagina', marcosDaBateria);
  anotar(
    'leitura_bruta_do_banco_ms',
    leiturasDoBanco.map((leitura) => leitura.ms),
  );
  resultados.linhas_lidas_do_banco = leiturasDoBanco.map(
    (leitura) => leitura.linhas,
  );
  for (const [nome, { quadros, trocas }] of Object.entries(rolagens)) {
    if (!comRolagem) break;
    const todos = ordenar(quadros.flat());
    resultados[`rolagem_${nome}`] = {
      quadros: todos.length,
      mediana_ms: Math.round(todos[Math.floor(todos.length / 2)] * 10) / 10,
      p95_ms: Math.round(todos[Math.floor(todos.length * 0.95)] * 10) / 10,
      maximo_ms: Math.round(todos.at(-1) * 10) / 10,
      acima_de_50_ms: todos.filter((duracao) => duracao > 50).length,
      trocas_do_primeiro_registro_visivel: trocas,
    };
  }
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
} catch (erro) {
  console.log(
    JSON.stringify({
      parcial: resultados,
      importar,
      exportar,
      abrir,
      baterias,
    }),
  );
  throw erro;
} finally {
  await navegador.close();
  servidor.kill();
}
