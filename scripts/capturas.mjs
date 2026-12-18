/* eslint-disable no-console -- script de linha de comando */
// PROC-01: fotografa as telas do build de produção (app/dist) para a conferência
// visual contra o guia. Uso: npm run capturas [-- tela ...]   (sem tela: todas)
// Saída: capturas/<tela>-<largura>-<tema>-<estado>.png (pasta ignorada pelo git).
// Reaproveita dos e2e o servidor de produção, a entrada pelas boas-vindas, as
// esperas de tela carregada e o gerador de registros fictícios.
// Uma tela que falha é avisada no log e as outras seguem; sai com 1 só se
// nenhuma imagem for gerada.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';
import { aguardar, bateriaComValor } from '../app/e2e/apoio-acessibilidade.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
} from '../app/e2e/passos.mjs';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..');
const pastaDeSaida = join(raiz, 'capturas');
const porta = Number(process.env.PORTA_E2E ?? 4173);
const endereco = `http://127.0.0.1:${porta}`;
const instanteFixo = '2026-12-16T12:00:00-03:00';

// Altura grande: o app rola dentro do contêiner, então o fullPage não alcança o fim da tela.
const larguras = [
  { largura: 320, altura: 1600 },
  { largura: 1280, altura: 1000 },
];
const temas = ['light', 'dark'];
const nomeDoTema = { light: 'claro', dark: 'escuro' };

const titulo = (pagina) =>
  expect(pagina.getByRole('heading', { level: 1 }).first()).toBeVisible();
const botao = (pagina, nome) =>
  expect(pagina.getByRole('button', { name: nome, exact: true })).toBeVisible();
// Rota do diário: vai e espera pelas mesmas esperas dos e2e de acessibilidade.
const rotaDoDiario = (rota) => async (pagina, estado) => {
  await pagina.goto(rota);
  await aguardar[estado === 'vazio' ? 'vazio' : 'comRegistros'][rota](pagina);
};
const rotaSimples =
  (rota, esperar = titulo) =>
  async (pagina) => {
    await pagina.goto(rota);
    await esperar(pagina);
  };
// Do Escolhas e retornos ao registro aberto de uma escolha antes do prazo.
const registrosEscolha = async (pagina) => {
  await pagina.goto('/escolhas-e-retornos');
  await aguardar.comRegistros['/escolhas-e-retornos'](pagina);
  await pagina
    .getByRole('link', { name: /Retorno em/ })
    .first()
    .click();
  await expect(
    pagina.getByRole('link', { name: 'Responder antes do prazo' }),
  ).toBeVisible();
};

const telas = [
  { nome: 'boas-vindas', estados: ['vazio'] }, // tratada à parte: antes de entrar
  { nome: 'meu-diario', abrir: rotaDoDiario('/meu-diario') },
  {
    nome: 'linha-do-tempo',
    abrir: rotaDoDiario('/meu-diario/linha-do-tempo'),
  },
  { nome: 'calendario', abrir: rotaDoDiario('/meu-diario/calendario') },
  { nome: 'evolucao', abrir: rotaDoDiario('/meu-diario/evolucao') },
  { nome: 'pilares', abrir: rotaDoDiario('/pilares') },
  {
    nome: 'escolhas-e-retornos',
    abrir: rotaDoDiario('/escolhas-e-retornos'),
  },
  { nome: 'leituras', abrir: rotaSimples('/leituras') },
  { nome: 'privacidade-e-dados', abrir: rotaSimples('/privacidade-e-dados') },
  {
    nome: 'privacidade-exportar',
    abrir: rotaSimples('/privacidade-e-dados/exportar', (pagina) =>
      botao(pagina, 'Baixar arquivo'),
    ),
  },
  {
    nome: 'privacidade-importar',
    abrir: rotaSimples('/privacidade-e-dados/importar', (pagina) =>
      botao(pagina, 'Escolher arquivo'),
    ),
  },
  {
    nome: 'privacidade-instalar',
    abrir: rotaSimples('/privacidade-e-dados/instalar'),
  },
  {
    nome: 'privacidade-apagar',
    abrir: rotaSimples('/privacidade-e-dados/apagar'),
  },
  {
    nome: 'novo-registro',
    abrir: rotaSimples('/meu-diario', async (pagina) => {
      await pagina.getByRole('button', { name: 'Novo registro' }).click();
      await expect(
        pagina.getByRole('heading', { name: 'Novo registro', level: 1 }),
      ).toBeVisible();
    }),
  },
  { nome: 'registro', estados: ['registros'], abrir: registrosEscolha },
  {
    nome: 'registro-retorno',
    estados: ['registros'],
    abrir: async (pagina) => {
      await registrosEscolha(pagina);
      await pagina
        .getByRole('link', { name: 'Responder antes do prazo' })
        .click();
      await expect(
        pagina.getByRole('heading', { name: 'Retorno', level: 1 }),
      ).toBeVisible();
    },
  },
];

const pedidas = process.argv.slice(2);
const desconhecidas = pedidas.filter(
  (nome) => !telas.some((tela) => tela.nome === nome),
);
if (desconhecidas.length > 0) {
  console.error(
    `Tela desconhecida: ${desconhecidas.join(', ')}. Telas: ${telas.map((tela) => tela.nome).join(', ')}`,
  );
  process.exit(2);
}
const escolhidas = telas.filter(
  (tela) => pedidas.length === 0 || pedidas.includes(tela.nome),
);

if (!existsSync(join(raiz, 'app', 'dist', 'index.html'))) {
  console.error('Sem app/dist. Rode `npm run capturas` (faz o build antes).');
  process.exit(2);
}

const pastaTemporaria = mkdtempSync(join(tmpdir(), 'livre-arbitrio-'));
const arquivoFicticio = join(pastaTemporaria, 'registros.json');
execFileSync(
  process.execPath,
  [
    join(raiz, 'scripts', 'gerar-registros-ficticios.mjs'),
    arquivoFicticio,
    '200',
    '1',
  ],
  { stdio: 'pipe' },
);
rmSync(pastaDeSaida, { recursive: true, force: true });
mkdirSync(pastaDeSaida, { recursive: true });

const servidor = spawn(
  process.execPath,
  [join(raiz, 'app', 'e2e', 'servidor-de-producao.mjs')],
  { env: { ...process.env, PORTA_E2E: String(porta) }, stdio: 'inherit' },
);
for (let tentativa = 0; ; tentativa++) {
  // Porta ocupada: o servidor cai, e a captura não pode ler o de outra pessoa.
  if (servidor.exitCode !== null) {
    console.error(`O servidor não subiu na porta ${porta} (PORTA_E2E).`);
    process.exit(2);
  }
  try {
    await fetch(`${endereco}/`);
    break;
  } catch (erro) {
    if (tentativa >= 50) throw erro;
    await new Promise((seguir) => setTimeout(seguir, 100));
  }
}

let geradas = 0;
let falhas = 0;
const navegador = await chromium.launch();
try {
  for (const { largura, altura } of larguras) {
    for (const tema of temas) {
      for (const estado of ['vazio', 'registros']) {
        const contexto = await navegador.newContext({
          ...fusoDosTestes,
          colorScheme: tema,
          reducedMotion: 'reduce',
          viewport: { width: largura, height: altura },
          baseURL: endereco,
        });
        const pagina = await contexto.newPage();
        pagina.setDefaultTimeout(15_000);
        const configuracao = `${largura}-${nomeDoTema[tema]}-${estado}`;
        const fotografar = async (nome) => {
          await pagina.evaluate(() => document.fonts.ready);
          await pagina.screenshot({
            path: join(pastaDeSaida, `${nome}-${configuracao}.png`),
            fullPage: true,
          });
          geradas++;
        };
        const tentar = async (nome, passo) => {
          try {
            await passo();
          } catch (erro) {
            falhas++;
            console.log(
              `::warning::captura ${nome}-${configuracao} falhou: ${String(erro.message).split('\n')[0]}`,
            );
          }
        };
        try {
          await fixarDataEHora(contexto, instanteFixo);
          const quer = (tela) =>
            escolhidas.includes(tela) &&
            (tela.estados ?? ['vazio', 'registros']).includes(estado);
          const boasVindas = telas[0];
          if (quer(boasVindas)) {
            await tentar(boasVindas.nome, async () => {
              await pagina.goto('/');
              await expect(
                pagina.getByRole('heading', {
                  name: 'Boas-vindas ao Livre Arbítrio',
                  level: 1,
                }),
              ).toBeVisible();
              await fotografar(boasVindas.nome);
            });
          }
          await entrarPeloComecar(pagina);
          if (estado === 'registros') {
            await pagina.goto('/privacidade-e-dados/importar');
            const [seletor] = await Promise.all([
              pagina.waitForEvent('filechooser'),
              pagina.getByRole('button', { name: 'Escolher arquivo' }).click(),
            ]);
            await seletor.setFiles(arquivoFicticio);
            await expect(
              pagina.getByText('Importação concluída'),
            ).toBeVisible();
          }
          for (const tela of escolhidas.filter(
            (tela) => tela !== telas[0] && quer(tela),
          )) {
            await tentar(tela.nome, async () => {
              await tela.abrir(pagina, estado);
              // Com registros, a faixa das baterias entra depois e desloca a tela (VF-19).
              // shortcut: sem faixa na tela, segue após 3 s; trocar por espera exata se isso mascarar atraso.
              if (estado === 'registros' && largura < 960) {
                await bateriaComValor(pagina)
                  .waitFor({ timeout: 3000 })
                  .catch(() => {});
              }
              await fotografar(tela.nome);
            });
          }
        } catch (erro) {
          falhas++;
          console.log(
            `::warning::configuração ${configuracao} falhou: ${String(erro.message).split('\n')[0]}`,
          );
        }
        await contexto.close();
      }
    }
  }
} finally {
  await navegador.close();
  servidor.kill();
  rmSync(pastaTemporaria, { recursive: true, force: true });
}

console.log(`${geradas} imagens em ${pastaDeSaida}, ${falhas} falhas.`);
process.exit(geradas > 0 ? 0 : 1);
