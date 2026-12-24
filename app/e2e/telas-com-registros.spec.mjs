// VF-14: as telas com registros no Chromium real, no build de produção. O
// jsdom não pega erro do navegador (ex.: estilo em lista dentro de Link asChild).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { registroNaLista } from './apoio-acessibilidade.mjs';
import { expect, test } from './apoio.mjs';
import { entrarPeloComecar, fixarDataEHora, fusoDosTestes } from './passos.mjs';

test.use(fusoDosTestes);

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
let pastaTemporaria;
let arquivoFicticio;

// 200 registros, semente 1: dia final 2026-12-15, com escolhas aguardando
// (mais de um pedido de retorno) e escolhas antes do prazo.
test.beforeAll(() => {
  pastaTemporaria = mkdtempSync(join(tmpdir(), 'livre-arbitrio-'));
  arquivoFicticio = join(pastaTemporaria, 'registros.json');
  try {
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
  } catch (erro) {
    throw new Error(
      `O gerador de registros fictícios falhou: ${erro.stderr?.toString() || erro.message}`,
    );
  }
});

test.afterAll(() => {
  if (pastaTemporaria)
    rmSync(pastaTemporaria, { recursive: true, force: true });
});

test('telas com registros abrem, com pedidos de retorno e console limpo', async ({
  page: pagina,
  context: contexto,
}) => {
  await fixarDataEHora(contexto, '2026-12-16T12:00:00-03:00');
  await entrarPeloComecar(pagina);

  await pagina.goto('/privacidade-e-dados/importar');
  const [seletor] = await Promise.all([
    pagina.waitForEvent('filechooser'),
    pagina.getByRole('button', { name: 'Escolher arquivo' }).click(),
  ]);
  await seletor.setFiles(arquivoFicticio);
  await expect(pagina.getByText('Importação concluída')).toBeVisible();

  // Topo das duas vistas: o pedido de retorno em uma linha (redesenho, N3), sem
  // prazo, sem "Agora não" e sem o total de escolhas aguardando.
  const pedido = pagina.getByRole('heading', {
    name: /^Como foi sua escolha de \d+ de [a-zç]+( de \d{4})?\?$/,
  });
  const conferirPedido = async () => {
    await expect(pedido).toBeVisible();
    await expect(
      pagina.getByRole('button', { name: 'Responder' }),
    ).toBeVisible();
    await expect(pagina.getByRole('button', { name: 'Agora não' })).toHaveCount(
      0,
    );
    await expect(
      pagina.getByText(/^Prazo: |escolhas? aguardando preenchimento/),
    ).toHaveCount(0);
  };
  await pagina.goto('/meu-diario/linha-do-tempo');
  await conferirPedido();
  await expect(registroNaLista(pagina)).toBeVisible();

  await pagina.getByRole('radio', { name: 'Calendário' }).click();
  await expect(pagina).toHaveURL(/\/meu-diario\/calendario$/);
  await expect(
    pagina.getByRole('button', { name: 'Mês anterior' }),
  ).toBeVisible();
  await conferirPedido();

  // Evolução é área própria desde o redesenho (N2), sem o pedido do retorno.
  await pagina.getByRole('link', { name: 'Evolução' }).click();
  await expect(pagina).toHaveURL(/\/evolucao$/);
  await expect(
    pagina.getByRole('heading', { name: 'Peso por período' }),
  ).toBeVisible();
  await expect(pedido).toHaveCount(0);

  await pagina.goBack();
  await expect(pagina).toHaveURL(/\/meu-diario\/calendario$/);
  await pagina.getByRole('link', { name: 'Escolhas e retornos' }).click();
  await expect(pagina).toHaveURL(/\/escolhas-e-retornos$/);
  await expect(
    pagina.getByRole('heading', { name: 'Escolhas e retornos' }),
  ).toBeVisible();
  // A lista só tem o que está perto da tela: a segunda seção vem com a rolagem.
  await expect(async () => {
    await pagina.getByTestId('lista-de-escolhas').evaluate((elemento) => {
      elemento.scrollTop += 600;
    });
    await expect(
      pagina.getByRole('heading', { name: 'Antes do prazo' }),
    ).toBeVisible({ timeout: 200 });
  }).toPass();

  // Registro aberto de uma escolha antes do prazo: links de ação.
  const cartoes = pagina.getByRole('link', { name: /Retorno em/ });
  await cartoes.first().click();
  await expect(pagina).toHaveURL(/\/registro/);
  await expect(
    pagina.getByRole('link', { name: 'Responder antes do prazo' }),
  ).toBeVisible();
  await expect(
    pagina.getByRole('link', { name: 'Apagar pedido de retorno' }),
  ).toBeVisible();
});
