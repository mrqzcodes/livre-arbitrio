/* eslint-disable no-console -- script de linha de comando */
// PROC-01: fotografa as telas do build de produção (app/dist) para a conferência
// visual contra o guia. Uso: npm run capturas [-- tela ...]   (sem tela: todas)
// Saída: capturas/<tela>-<largura>-<tema>-<estado>.png (pasta ignorada pelo git).
// O gerador de registros fictícios só recebe o arquivo de saída (o script não
// passa conteúdo nenhum para ele).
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
import {
  aguardar,
  bateriaComValor,
  registroNaLista,
} from '../app/e2e/apoio-acessibilidade.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
  guardarSemVoltar,
  preencherRegistro,
  rolarEscolhasAte,
} from '../app/e2e/passos.mjs';
import { portaEmUso } from './porta-em-uso.mjs';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..');
const pastaDeSaida = join(raiz, 'capturas');
const porta = Number(process.env.PORTA_E2E ?? 4173);
const endereco = `http://127.0.0.1:${porta}`;
const instanteFixo = '2026-12-16T12:00:00-03:00';

// A altura de cada foto cresce até o fim do contêiner que rola (o app rola
// dentro dele, e o fullPage não chega lá); estas são as alturas de partida.
const larguras = [
  { largura: 320, altura: 1600 },
  { largura: 390, altura: 1600 },
  // Computador sem o registro ao lado da lista, que começa em 1.200 px (RD-09).
  {
    largura: 1080,
    altura: 1000,
    so: ['meu-diario', 'registro-sem-escolha'],
  },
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
const abrirNovoRegistro = async (pagina) => {
  await pagina.goto('/meu-diario');
  await pagina.getByRole('button', { name: 'Novo registro' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Novo registro', level: 1 }),
  ).toBeVisible();
};
const abrirPassoMarcar = async (pagina) => {
  await abrirNovoRegistro(pagina);
  await pagina.getByRole('textbox').fill('Caminhei no intervalo.');
  await continuarParaMarcar(pagina);
};
const continuarParaMarcar = async (pagina) => {
  await pagina.getByRole('button', { name: 'Continuar', exact: true }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Pilar e parte' }),
  ).toBeVisible();
};
// O título existe antes das baterias, e elas só se ampliam e vão ao centro depois
// de a tela medir o espaço: espera o grupo centrado e parado.
const vitrineAssentada = (pagina) =>
  expect
    .poll(
      () =>
        pagina.getByTestId('baterias-da-vitrine').evaluate(async (grupo) => {
          const medir = () => {
            const { left, right } = grupo.getBoundingClientRect();
            return { left, right };
          };
          const antes = medir();
          await new Promise((seguir) => setTimeout(seguir, 100));
          const { left, right } = medir();
          return (
            left === antes.left &&
            right === antes.right &&
            Math.abs(left + right - window.innerWidth) < 2
          );
        }),
      { timeout: 15_000 },
    )
    .toBe(true);
// Do Escolhas e retornos ao registro aberto de uma escolha antes do prazo.
const abrirRegistroDeUmaEscolha = async (pagina) => {
  await pagina.goto('/escolhas-e-retornos');
  await aguardar.comRegistros['/escolhas-e-retornos'](pagina);
  const escolha = pagina.getByRole('link', { name: /Retorno em/ }).first();
  await rolarEscolhasAte(pagina, escolha);
  await escolha.click();
  await expect(
    pagina.getByRole('link', { name: 'Responder antes do prazo' }),
  ).toBeVisible();
};

const abrirRetorno = async (pagina) => {
  await abrirRegistroDeUmaEscolha(pagina);
  await pagina.getByRole('link', { name: 'Responder antes do prazo' }).click();
  await expect(
    pagina.getByRole('button', { name: 'Continuar', exact: true }),
  ).toBeVisible();
};

// Primeiro registro da lista que é vivência, sem escolha. Em 1280 px ele abre ao
// lado dela, onde outro já estava: espera pelo endereço.
async function abrirRegistroSemEscolha(pagina) {
  await pagina.goto('/meu-diario/linha-do-tempo');
  await aguardar.comRegistros['/meu-diario/linha-do-tempo'](pagina);
  await pagina
    .getByRole('link', { name: /^Vivência · / })
    .first()
    .click();
  await expect(pagina).toHaveURL(/\/registro\?/);
  await expect(
    pagina.getByRole('heading', { name: 'Vivência', exact: true }),
  ).toBeVisible();
  await expect(
    pagina.getByRole('button', { name: 'Apagar registro' }),
  ).toBeVisible();
  const lista = pagina.getByTestId('lista-do-diario');
  if (pagina.viewportSize().width < 1200) return;
  // O clique rolou a lista e deixou o mouse nela: a foto é do alto.
  await pagina.mouse.move(0, 0);
  await lista.evaluate((elemento) => {
    elemento.scrollTop = 0;
  });
  await expect(pagina.getByTestId('baterias-no-titulo')).toHaveCSS(
    'opacity',
    '0',
  );
}

const registroDaCaptura = {
  texto: 'Conversei com calma sobre as contas.',
  pilar: 'Lazer',
  parte: 'Descanso',
  emocao: 'Calma',
  prazo: '7 dias',
};

const telas = [
  { nome: 'boas-vindas', estados: ['vazio'] }, // tratada à parte: antes de entrar
  { nome: 'meu-diario', abrir: rotaDoDiario('/meu-diario') },
  {
    nome: 'lista',
    abrir: rotaDoDiario('/meu-diario/linha-do-tempo'),
  },
  { nome: 'calendario', abrir: rotaDoDiario('/meu-diario/calendario') },
  {
    nome: 'calendario-dia',
    estados: ['registros'],
    abrir: async (pagina, estado) => {
      await rotaDoDiario('/meu-diario/calendario')(pagina, estado);
      // O último dia do mês com registros.
      await pagina
        .getByRole('button', { name: /: Leve \d+%/ })
        .last()
        .click();
      await expect(
        pagina.getByRole('heading', { name: 'Peso do dia' }),
      ).toBeVisible();
      await pagina.mouse.move(0, 0); // senão um registro pode sair sublinhado
    },
  },
  { nome: 'evolucao', abrir: rotaDoDiario('/evolucao') },
  {
    nome: 'evolucao-mes',
    abrir: async (pagina, estado) => {
      await rotaDoDiario('/evolucao')(pagina, estado);
      await pagina.getByRole('radio', { name: 'Mês', exact: true }).click();
      await expect(
        pagina.getByRole('radio', { name: 'Mês', exact: true }),
      ).toBeChecked();
    },
  },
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
    nome: 'nao-encontrada',
    estados: ['vazio'],
    abrir: rotaSimples('/endereco-que-nao-existe'),
  },
  {
    nome: 'novo-registro',
    abrir: abrirNovoRegistro,
  },
  {
    nome: 'novo-registro-partes',
    abrir: async (pagina) => {
      await abrirPassoMarcar(pagina);
      await pagina.getByRole('button', { name: 'Lazer', exact: true }).click();
      await pagina.getByRole('checkbox', { name: /^Descanso/ }).click();
    },
  },
  {
    nome: 'novo-registro-marcado',
    abrir: async (pagina) => {
      await abrirPassoMarcar(pagina);
      await pagina.getByRole('button', { name: 'Lazer', exact: true }).click();
      await pagina.getByRole('checkbox', { name: /^Descanso/ }).click();
      await pagina.getByRole('button', { name: 'Lazer' }).click();
      for (const nome of ['Calma', 'Raiva', 'Neutro'])
        await pagina.getByRole('button', { name: nome, exact: true }).click();
      await pagina.getByRole('switch', { name: 'É uma escolha' }).click();
      await pagina.getByRole('radio', { name: '7 dias' }).click();
    },
  },
  {
    nome: 'revisao',
    abrir: async (pagina) => {
      await pagina.goto('/meu-diario');
      await preencherRegistro(pagina, {
        texto: 'Caminhei no intervalo.',
        pilar: 'Lazer',
        parte: 'Descanso',
        emocao: 'Calma',
        prazo: '7 dias',
      });
    },
  },
  { nome: 'mais', soCelular: true, abrir: rotaSimples('/mais') },
  {
    nome: 'modo-vitrine',
    abrir: rotaSimples('/modo-vitrine', vitrineAssentada),
  },
  {
    nome: 'registro-sem-escolha',
    estados: ['registros'],
    abrir: abrirRegistroSemEscolha,
  },
  {
    nome: 'apagar-registro',
    estados: ['registros'],
    abrir: async (pagina) => {
      await abrirRegistroSemEscolha(pagina);
      await pagina.getByRole('button', { name: 'Apagar registro' }).click();
      await expect(pagina).toHaveURL(/\/registro\/apagar/);
      await titulo(pagina);
    },
  },
  {
    nome: 'apagar-pedido',
    estados: ['registros'],
    abrir: async (pagina) => {
      await abrirRegistroDeUmaEscolha(pagina);
      await pagina
        .getByRole('link', { name: 'Apagar pedido de retorno' })
        .click();
      await expect(pagina).toHaveURL(/apagar-pedido/);
      await titulo(pagina);
    },
  },
  {
    nome: 'registro',
    estados: ['registros'],
    abrir: abrirRegistroDeUmaEscolha,
  },
  {
    nome: 'registro-retorno',
    estados: ['registros'],
    abrir: abrirRetorno,
  },
  {
    nome: 'registro-retorno-marcar',
    estados: ['registros'],
    abrir: async (pagina) => {
      await abrirRetorno(pagina);
      await continuarParaMarcar(pagina);
    },
  },
  {
    nome: 'registro-retorno-revisao',
    estados: ['registros'],
    abrir: async (pagina) => {
      await abrirRetorno(pagina);
      await pagina.getByRole('textbox').fill('Deu certo.');
      await continuarParaMarcar(pagina);
      await pagina.getByRole('button', { name: 'Revisar retorno' }).click();
      await expect(
        pagina.getByRole('heading', { name: 'Revisar retorno', level: 1 }),
      ).toBeVisible();
    },
  },
  // Um pilar ligado com registros e outro sem. No estado vazio, porque os 200
  // fictícios cobrem os sete pilares; por último, porque guarda um registro.
  {
    nome: 'pilares-ligados',
    estados: ['vazio'],
    abrir: async (pagina) => {
      await pagina.goto('/meu-diario');
      await guardarRegistro(pagina, {
        texto: 'Caminhei no intervalo.',
        pilar: 'Relacionamento',
        parte: 'Família',
        emocao: 'Calma',
      });
      await pagina.goto('/pilares');
      for (const pilar of ['Relacionamento', 'Estudos'])
        await pagina
          .getByRole('switch', { name: `Mostrar baterias de ${pilar}` })
          .click();
      await expect(
        pagina.getByText('Nenhum registro neste pilar.'),
      ).toBeVisible();
      await expect(pagina.getByText('Pesado 0%').last()).toBeVisible();
      await pagina.mouse.move(0, 0); // senão Estudos sai com a borda de hover
    },
  },
  // Por último: cada uma guarda um registro.
  {
    nome: 'meu-diario-depois-de-guardar',
    abrir: async (pagina) => {
      await pagina.goto('/meu-diario');
      await guardarRegistro(pagina, registroDaCaptura);
      await expect(registroNaLista(pagina)).toBeVisible();
      await pagina.mouse.move(0, 0); // senão um registro sai sublinhado
    },
  },
  {
    nome: 'registro-guardado',
    abrir: async (pagina) => {
      await pagina.goto('/meu-diario');
      await guardarSemVoltar(pagina, registroDaCaptura);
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

if (await portaEmUso(porta)) {
  console.error(`A porta ${porta} já está em uso (PORTA_E2E). Use outra.`);
  process.exit(2);
}
const servidor = spawn(
  process.execPath,
  [join(raiz, 'app', 'e2e', 'servidor-de-producao.mjs')],
  { env: { ...process.env, PORTA_E2E: String(porta) }, stdio: 'inherit' },
);
for (let tentativa = 0; ; tentativa++) {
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
  for (const { largura, altura, so } of larguras) {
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
          await pagina.evaluate(() => {
            document.activeElement?.blur(); // o app foca o h1 depois de navegar
            return document.fonts.ready;
          });
          const alturaExtra = await pagina.evaluate(() =>
            Math.max(
              0,
              ...[...document.querySelectorAll('*')]
                // A área atrás da folha do registro não conta na altura.
                .filter(
                  (elemento) =>
                    !elemento.closest('[inert]') &&
                    /auto|scroll/.test(getComputedStyle(elemento).overflowY),
                )
                .map(
                  (elemento) => elemento.scrollHeight - elemento.clientHeight,
                ),
            ),
          );
          await pagina.setViewportSize({
            width: largura,
            height: altura + alturaExtra,
          });
          await pagina.evaluate(
            () =>
              new Promise((pronto) =>
                requestAnimationFrame(() => requestAnimationFrame(pronto)),
              ),
          );
          await pagina.screenshot({
            path: join(pastaDeSaida, `${nome}-${configuracao}.png`),
          });
          await pagina.setViewportSize({ width: largura, height: altura });
          geradas++;
        };
        const tentarFotografar = async (nome, passo) => {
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
          const deveFotografar = (tela) =>
            escolhidas.includes(tela) &&
            (tela.estados ?? ['vazio', 'registros']).includes(estado) &&
            (!tela.soCelular || largura < 960) &&
            (!so || so.includes(tela.nome));
          const boasVindas = telas[0];
          if (deveFotografar(boasVindas)) {
            await tentarFotografar(boasVindas.nome, async () => {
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
            (tela) => tela !== telas[0] && deveFotografar(tela),
          )) {
            await tentarFotografar(tela.nome, async () => {
              await tela.abrir(pagina, estado);
              // Com registros, a faixa das baterias entra depois e desloca a tela (VF-19).
              // shortcut: sem faixa na tela, segue após 3 s (só o timeout é ignorado); trocar por espera exata se isso mascarar atraso.
              if (estado === 'registros' && largura < 960) {
                await bateriaComValor(pagina)
                  .waitFor({ timeout: 3000 })
                  .catch((erro) => {
                    if (erro.name !== 'TimeoutError') throw erro;
                  });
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
