// QA-02, parte automática: axe (com contraste), alvos de 44 px e geometria em
// todas as telas, nos dois temas, no celular (320 px) e no computador
// (1280 px), com registros e nos estados vazios. Leitor de tela em aparelho
// (NVDA e VoiceOver) é do Eli: roteiro no PR.
//
// Defeitos conhecidos entram em `excecoes`, cada um restrito à regra e ao
// elemento, com o defeito descrito. Nenhuma regra é desligada para o app todo.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  aguardar,
  registroNaLista,
  criarAuditor,
  prepararAxe,
} from './apoio-acessibilidade.mjs';
import { expect, test } from './apoio.mjs';
import { fixarDataEHora, fusoDosTestes, rolarEscolhasAte } from './passos.mjs';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
let pastaTemporaria;
let arquivoFicticio;

// Defeitos já conhecidos. Cada exceção vale só para a regra, o elemento, as
// telas e as larguras que cita, e o teste falha se ela deixar de ser usada
// (defeito corrigido: apague a exceção). `issue` é onde o defeito está
// registrado; a exceção aceita pelo Eli cita a decisão na #48.
const excecoes = [
  {
    regra: 'label-content-name-mismatch',
    alvo: /<a [^>]*aria-label="(Escolha|Retorno) · [^"]*/,
    telas: ['escolhas e retornos'],
    larguras: [320, 1280],
    issue: '#270',
    defeito:
      'Cartão da área Escolhas e retornos: o nome do link é o conteúdo com a pontuação do sistema; o axe junta os blocos visíveis sem separador e não acha o nome. Falso positivo aceito pelo Eli, registrado na #270.',
  },
  {
    regra: 'label-content-name-mismatch',
    // O axe corta o nome em 20 letras: a ligação do retorno chega até o "d".
    alvo: /<a [^>]*aria-label="((Vivência|Escolha|Retorno) · |Retorno da escolha d)/,
    telas: [
      'lista',
      'Meu diário com registros',
      'calendário com dia aberto',
      // Em 1280 px, a lista continua ao lado do registro (RD-09).
      'registro aberto (primeiro registro da lista)',
    ],
    // Em 320 px, os registros que a regra acusa ficam abaixo da primeira tela,
    // onde o axe não os vê; `conferirNomesDosRegistros` vale nas duas larguras.
    larguras: [1280],
    issue: '#280',
    defeito:
      'Registro na Lista e no dia do Calendário: o nome do link é "Tipo · hora" (no retorno, a ligação com a escolha no lugar do tipo), a anotação inteira, as partes, as emoções e o "100%" de um lado só, com a pontuação do sistema, e o peso. O axe junta os blocos visíveis sem separador, como na #270. Na anotação que o app corta, o trecho visível seguido das partes também não é contínuo no nome, que tem a anotação inteira. Falso positivo aceito pelo Eli em 24/12/2026, registrado na #280, só para esta regra e estes registros; `conferirNomesDosRegistros` confere que todo texto visível está no nome, na ordem da tela.',
  },
  {
    regra: 'alvo-44px',
    alvo: /^button "\d+ de [^":]+(: [^"]*)?"/,
    telas: ['calendário vazio', 'calendário', 'calendário com dia aberto'],
    larguras: [320],
    issue: '#48',
    defeito:
      'Grade do Calendário em 320 px: as células dos dias têm 39 x 44 px, abaixo de 44 de largura. Exceção aceita pelo Eli em 17/12, registrada na #48.',
  },
];

// 200 registros, semente 1 (dia final 2026-12-15), como na VF-14.
test.beforeAll(() => {
  pastaTemporaria = mkdtempSync(join(tmpdir(), 'livre-arbitrio-'));
  arquivoFicticio = join(pastaTemporaria, 'registros.json');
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
});
test.afterAll(() => {
  if (pastaTemporaria)
    rmSync(pastaTemporaria, { recursive: true, force: true });
});

const configuracoes = [
  { nome: 'celular claro', tema: 'light', largura: 320, altura: 640 },
  { nome: 'celular escuro', tema: 'dark', largura: 320, altura: 640 },
  { nome: 'computador claro', tema: 'light', largura: 1280, altura: 800 },
  { nome: 'computador escuro', tema: 'dark', largura: 1280, altura: 800 },
];

for (const configuracao of configuracoes) {
  test.describe(configuracao.nome, () => {
    test.use({
      ...fusoDosTestes,
      colorScheme: configuracao.tema,
      // A onda parada mantém o contraste medido estável.
      reducedMotion: 'reduce',
      viewport: { width: configuracao.largura, height: configuracao.altura },
    });
    // 960 é navegacao.pontoDeDuasColunas (src/ui/tokens.ts): abaixo dele é
    // celular, com a barra inferior; o arquivo é .mjs e não importa o TS.
    const celular = configuracao.largura < 960;

    test('todas as telas: axe, alvos e geometria', async ({
      page: pagina,
      context: contexto,
    }) => {
      test.setTimeout(240_000);
      await prepararAxe(contexto);
      await fixarDataEHora(contexto, '2026-12-16T12:00:00-03:00');
      const auditor = criarAuditor({
        pagina,
        configuracao: configuracao.nome,
        largura: configuracao.largura,
        excecoes,
      });
      const conferir = (tela, opcoes) => auditor.auditar(tela, opcoes);
      const titulo = (nome, nivel = 1) =>
        expect(
          pagina.getByRole('heading', { name: nome, level: nivel }),
        ).toBeVisible();
      // Vai à rota e espera a tela carregada (nunca só o título) antes de auditar.
      const abrirVazio = async (caminho, tela) => {
        await pagina.goto(caminho);
        await aguardar.vazio[caminho](pagina);
        await conferir(tela);
      };
      const abrirComRegistros = async (caminho, tela) => {
        await pagina.goto(caminho);
        await aguardar.comRegistros[caminho](pagina);
        await conferir(tela);
      };
      const abrir = async (caminho, tela, esperar) => {
        await pagina.goto(caminho);
        await esperar();
        await conferir(tela);
      };
      // O que a exceção do axe deixa de conferir nos registros: a ligação do
      // retorno, o trecho visível, sem as reticências, e a linha de partes,
      // emoções e "100%" estão no nome do link, nessa ordem (WCAG 2.5.3).
      const conferirNomesDosRegistros = async () => {
        const registros = await pagina
          .locator('a[href^="/registro?"]')
          .evaluateAll((links) =>
            links.map((link) => ({
              nome: link.getAttribute('aria-label'),
              visiveis: [...link.querySelectorAll('*')]
                .filter((texto) => !texto.children.length && texto.textContent)
                .map((texto) => texto.textContent),
            })),
          );
        expect(registros.length).toBeGreaterThan(0);
        for (const { nome, visiveis } of registros) {
          expect(visiveis, nome).toHaveLength(
            nome.startsWith('Retorno da escolha de ') ? 3 : 2,
          );
          let fimDoAnterior = 0;
          for (const visivel of visiveis) {
            const trecho = visivel.replace(/…$/, '');
            const inicio = nome.indexOf(trecho, fimDoAnterior);
            expect(inicio, `"${trecho}" em ${nome}`).toBeGreaterThanOrEqual(0);
            fimDoAnterior = inicio + trecho.length;
          }
          // Só com um lado em 100% a tela diz qual é, além da cor do filete.
          const [, leve] = /\. Leve (\d+)%, Pesado \d+%$/.exec(nome);
          const doLado = { 0: '100%\u00a0Pesado', 100: '100%\u00a0Leve' }[leve];
          expect(
            /100%\u00a0(Leve|Pesado)$/.exec(visiveis.at(-1))?.[0],
            nome,
          ).toBe(doLado);
        }
        return registros;
      };
      const botao = (nome) =>
        pagina.getByRole('button', {
          name: nome,
          exact: typeof nome === 'string',
        });

      // Boas-vindas.
      await pagina.goto('/');
      await titulo('Boas-vindas ao Livre Arbítrio');
      await conferir('boas-vindas', { marcos: false });
      await botao('Começar').click();
      await titulo('Meu diário');

      // Estados vazios.
      await expect(
        pagina.getByText('Nenhum registro guardado ainda.'),
      ).toBeVisible();
      await conferir('Meu diário vazio');
      if (celular) {
        await abrir('/mais', 'mais', () => titulo('Mais'));
      }
      await abrirVazio('/meu-diario/linha-do-tempo', 'lista vazia');
      await abrirVazio('/meu-diario/calendario', 'calendário vazio');
      await abrirVazio('/evolucao', 'evolução vazia');
      await abrirVazio('/pilares', 'pilares vazio');
      await abrirVazio('/escolhas-e-retornos', 'escolhas e retornos vazio');
      await abrir('/leituras', 'leituras', () => titulo('Leituras'));
      await abrir('/privacidade-e-dados', 'privacidade e dados', () =>
        titulo('Privacidade e dados'),
      );
      await abrir('/privacidade-e-dados/exportar', 'exportar', () =>
        expect(botao('Baixar arquivo')).toBeVisible(),
      );
      await abrir('/privacidade-e-dados/importar', 'importar', () =>
        expect(botao('Escolher arquivo')).toBeVisible(),
      );

      // Novo registro: os três passos, com as partes abertas, e registro guardado.
      await pagina.goto('/meu-diario');
      await botao('Novo registro').click();
      await titulo('Novo registro');
      await pagina.getByRole('textbox').fill('Caminhei no intervalo.');
      await conferir('novo registro, Escrever');
      await botao('Continuar').click();
      await expect(botao('Lazer')).toBeVisible();
      await conferir('novo registro, Marcar');
      await botao('Lazer').click();
      const parte = pagina.getByRole('checkbox', { name: /^Descanso/ });
      await expect(parte).toBeVisible();
      await conferir('partes do pilar');
      await parte.click();
      await conferir('partes do pilar, uma marcada');
      await botao('Calma').click();
      await conferir('emoção marcada, com a intensidade');
      await pagina.getByRole('switch', { name: 'É uma escolha' }).click();
      await pagina.getByRole('radio', { name: '7 dias' }).click();
      await conferir('Marcar preenchido, escolha com prazo');
      await botao('Revisar registro').click();
      await titulo('Revisar registro');
      await conferir('revisão');
      await botao('Guardar para sempre').click();
      await titulo('Registro guardado');
      await conferir('registro guardado');
      await botao('Voltar ao diário').click();
      await titulo('Meu diário');

      // Importar com resultado: 200 registros fictícios.
      await pagina.goto('/privacidade-e-dados/importar');
      const [seletor] = await Promise.all([
        pagina.waitForEvent('filechooser'),
        botao('Escolher arquivo').click(),
      ]);
      await seletor.setFiles(arquivoFicticio);
      await expect(pagina.getByText('Importação concluída')).toBeVisible();
      await conferir('importar com resultado');

      // Telas com registros.
      await abrirComRegistros('/meu-diario/linha-do-tempo', 'lista');
      const daLista = await conferirNomesDosRegistros();
      // Os casos que a exceção cobre estão mesmo na tela.
      for (const caso of [
        /…$/,
        /^Retorno da escolha de /,
        / · 100%\u00a0Leve$/,
        / · 100%\u00a0Pesado$/,
      ])
        expect(
          daLista.some(({ visiveis }) =>
            visiveis.some((visivel) => caso.test(visivel)),
          ),
          String(caso),
        ).toBe(true);
      await abrirComRegistros('/meu-diario', 'Meu diário com registros');
      await abrirComRegistros('/meu-diario/calendario', 'calendário');
      const dia = pagina.getByRole('button', { name: /: Leve \d+%/ }).first();
      await dia.click();
      await expect(dia).toHaveAttribute('aria-pressed', 'true');
      await expect(
        pagina.getByRole('heading', { name: 'Peso do dia' }),
      ).toBeVisible();
      await conferir('calendário com dia aberto');
      await conferirNomesDosRegistros();
      await abrirComRegistros('/evolucao', 'evolução');
      await abrirComRegistros('/pilares', 'pilares com registros');
      await abrirComRegistros('/escolhas-e-retornos', 'escolhas e retornos');

      // Registro aberto de uma escolha antes do prazo, retorno e apagar pedido.
      const antesDoPrazo = pagina
        .getByRole('link', { name: /Retorno em/ })
        .first();
      await rolarEscolhasAte(pagina, antesDoPrazo);
      await antesDoPrazo.click();
      await expect(pagina).toHaveURL(/\/registro/);
      const responder = pagina.getByRole('link', {
        name: 'Responder antes do prazo',
      });
      await expect(responder).toBeVisible();
      await conferir('registro aberto (escolha antes do prazo)');
      await pagina
        .getByRole('link', { name: 'Apagar pedido de retorno' })
        .click();
      await expect(pagina).toHaveURL(/apagar-pedido/);
      await expect(
        pagina.getByRole('heading', { level: 1 }).first(),
      ).toBeVisible();
      await conferir('apagar pedido de retorno');
      await pagina.goBack();
      await expect(responder).toBeVisible();
      await responder.click();
      await expect(pagina).toHaveURL(/retorno/);
      await titulo('Retorno');
      await conferir('responder retorno');

      // Registro aberto de uma vivência e apagar registro.
      await pagina.goto('/meu-diario/linha-do-tempo');
      await aguardar.comRegistros['/meu-diario/linha-do-tempo'](pagina);
      await registroNaLista(pagina).click();
      await expect(pagina).toHaveURL(/\/registro/);
      await expect(botao('Apagar registro')).toBeVisible();
      await conferir('registro aberto (primeiro registro da lista)');
      await botao('Apagar registro').click();
      await expect(pagina).toHaveURL(/\/registro\/apagar/);
      await expect(
        pagina.getByRole('heading', { level: 1 }).first(),
      ).toBeVisible();
      await conferir('apagar registro');

      // Apagar o diário com erro de confirmação.
      await pagina.goto('/privacidade-e-dados');
      await botao('Apagar o diário inteiro').click();
      await titulo('Apagar o diário inteiro?');
      await pagina
        .getByRole('textbox', { name: 'Para confirmar, digite APAGAR' })
        .fill('apagu');
      await botao('Apagar o diário').click();
      await expect(
        pagina.getByText('Digite APAGAR para confirmar.'),
      ).toBeVisible();
      await conferir('apagar o diário com erro');
      auditor.concluir();
    });
  });
}
