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
import { auditar, prepararAxe } from './apoio-acessibilidade.mjs';
import { expect, test } from './apoio.mjs';
import { fixarDataEHora, fusoDosTestes } from './passos.mjs';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
let pastaTemporaria;
let arquivoFicticio;

// Defeitos já conhecidos, por regra e elemento. Cada um vai para o relatório do
// QA-02 e vira issue; ao corrigir, apague a exceção.
const excecoes = [
  {
    regra: 'document-title',
    alvo: '<html',
    defeito:
      'Nenhuma página tem <title>: o leitor de tela e a aba do navegador não dizem onde a pessoa está (WCAG 2.4.2).',
  },
  {
    regra: 'alvo-44px',
    alvo: ' de dezembro',
    defeito:
      'Calendário em 320 px: as células dos dias têm 39 x 44 px, abaixo de 44 de largura.',
  },
  {
    regra: 'alvo-44px',
    alvo: 'Para confirmar, digite APAGAR',
    defeito:
      'Apagar o diário no computador: o campo de confirmação tem 42 px de altura.',
  },
  {
    regra: 'label-content-name-mismatch',
    alvo: 'aria-label="Escolha · ',
    defeito:
      'Escolhas e retornos: o nome acessível do cartão não contém o texto visível dele (WCAG 2.5.3).',
  },
  {
    regra: 'region',
    alvo: 'role="img"',
    defeito:
      'Celular: a faixa compacta das baterias fica entre o cabeçalho e o main, fora de qualquer marco (landmark).',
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
      viewport: { width: configuracao.largura, height: configuracao.altura },
    });
    const celular = configuracao.largura < 960;

    test('todas as telas: axe, alvos e geometria', async ({
      page: pagina,
      context: contexto,
    }) => {
      test.setTimeout(240_000);
      await prepararAxe(contexto);
      await fixarDataEHora(contexto, '2026-12-16T12:00:00-03:00');
      const conferir = (tela, opcoes) =>
        auditar(pagina, `${configuracao.nome} · ${tela}`, excecoes, opcoes);
      const titulo = (nome, nivel = 1) =>
        expect(
          pagina.getByRole('heading', { name: nome, level: nivel }),
        ).toBeVisible();
      // Vai à rota e espera o título (a tela carregada) antes de auditar.
      const abrir = async (caminho, tela, esperar) => {
        await pagina.goto(caminho);
        await esperar();
        await conferir(tela);
      };
      const botao = (nome) =>
        pagina.getByRole('button', {
          name: nome,
          exact: typeof nome === 'string',
        });

      // Boas-vindas.
      await pagina.goto('/');
      await titulo('Boas-vindas ao Livre Arbítrio');
      await conferir('boas-vindas');
      await botao('Começar').click();
      await titulo('Meu diário');

      // Estados vazios.
      await expect(
        pagina.getByText('Nenhum registro guardado ainda.'),
      ).toBeVisible();
      await conferir('Meu diário vazio');
      if (celular) {
        await botao('Abrir menu').click();
        await expect(botao('Fechar menu')).toBeVisible();
        await conferir('menu aberto no celular');
        await botao('Fechar menu').click();
        await expect(botao('Abrir menu')).toBeVisible();
      }
      await abrir('/meu-diario/linha-do-tempo', 'linha do tempo vazia', () =>
        expect(pagina.getByRole('main')).toBeVisible(),
      );
      await abrir('/meu-diario/calendario', 'calendário vazio', () =>
        expect(botao('Mês anterior')).toBeVisible(),
      );
      await abrir('/meu-diario/evolucao', 'evolução vazia', () =>
        titulo('Peso por período', 2),
      );
      await abrir('/pilares', 'pilares vazio', () =>
        expect(pagina.getByRole('heading', { level: 1 }).first()).toBeVisible(),
      );
      await abrir('/escolhas-e-retornos', 'escolhas e retornos vazio', () =>
        titulo('Escolhas e retornos'),
      );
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

      // Novo registro, com os seletores abertos, revisão e registro guardado.
      await pagina.goto('/meu-diario');
      await botao('Novo registro').click();
      await titulo('Novo registro');
      await pagina.getByRole('textbox').fill('Caminhei no intervalo.');
      await conferir('novo registro');
      await botao(/^Pilar e parte/).click();
      await expect(botao('Lazer')).toBeVisible();
      await conferir('seletor de pilar');
      await botao('Lazer').click();
      const parte = pagina.getByRole('checkbox', { name: /^Descanso/ });
      await expect(parte).toBeVisible();
      await conferir('seletor de partes');
      await parte.click();
      await conferir('seletor de partes marcada');
      await botao('Confirmar').click();
      await botao(/^Emoções/).click();
      await expect(botao('Calma')).toBeVisible();
      await conferir('seletor de emoções');
      await botao('Calma').click();
      await conferir('seletor de emoções marcada');
      await botao('Confirmar').click();
      await pagina.getByRole('switch', { name: 'É uma escolha' }).click();
      await pagina.getByRole('radio', { name: '7 dias' }).click();
      await conferir('novo registro preenchido, escolha com prazo');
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
      const cartao = pagina
        .getByRole('link', { name: /^(Vivência|Escolha|Retorno) · / })
        .first();
      await abrir('/meu-diario/linha-do-tempo', 'linha do tempo', () =>
        expect(cartao).toBeVisible(),
      );
      await pagina.goto('/meu-diario');
      await expect(cartao).toBeVisible();
      await conferir('Meu diário com registros');
      await abrir('/meu-diario/calendario', 'calendário', () =>
        expect(botao('Mês anterior')).toBeVisible(),
      );
      await pagina
        .getByRole('button', { name: /15 de dezembro/ })
        .first()
        .click();
      await expect(
        pagina.getByRole('button', { name: /15 de dezembro/ }).first(),
      ).toHaveAttribute('aria-pressed', 'true');
      await conferir('calendário com dia aberto');
      await abrir('/meu-diario/evolucao', 'evolução', () =>
        titulo('Peso por período', 2),
      );
      await abrir('/pilares', 'pilares com registros', () =>
        expect(pagina.getByRole('heading', { level: 1 }).first()).toBeVisible(),
      );
      await abrir('/escolhas-e-retornos', 'escolhas e retornos', () =>
        titulo('Antes do prazo', 2),
      );

      // Registro aberto de uma escolha antes do prazo, retorno e apagar pedido.
      await pagina
        .getByRole('link', { name: /Retorno em/ })
        .first()
        .click();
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
      const primeiroCartao = pagina
        .getByRole('link', { name: /^(Vivência|Escolha|Retorno) · / })
        .first();
      await expect(primeiroCartao).toBeVisible();
      await primeiroCartao.click();
      await expect(pagina).toHaveURL(/\/registro/);
      await expect(botao('Apagar registro')).toBeVisible();
      await conferir('registro aberto (primeiro cartão da linha do tempo)');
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
    });
  });
}
