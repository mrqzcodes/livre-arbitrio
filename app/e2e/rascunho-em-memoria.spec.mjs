// RD-06: registro mínimo em sete toques e o rascunho em memória. Ele volta ao
// fechar e reabrir a folha e com o voltar do navegador, é um para o Novo registro
// e um para cada retorno, sai ao descartar e ao apagar, e nunca vai para URL,
// histórico, título, console ou armazenamento.
import { expect, test } from './apoio.mjs';
import {
  apagarODiarioInteiro,
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use({ ...fusoDosTestes, viewport: { width: 390, height: 800 } });

const texto = 'Rascunho fictício da caminhada.';
// O que não pode aparecer fora da memória. Só letras ASCII: numa URL, acento,
// espaço e aspas mudam de forma, e a busca passaria mesmo com vazamento.
const marcasDoRascunho = ['caminhada', 'lazer.descanso', 'calma'];

const botao = (pagina, nome) =>
  pagina.getByRole('button', { name: nome, exact: true });
const anotacao = (pagina) => pagina.getByRole('textbox');
const folha = (pagina) => pagina.getByTestId('folha');
const abrirNovo = (pagina) => botao(pagina, 'Novo registro').click();
const fechar = async (pagina) => {
  await botao(pagina, 'Fechar').click();
  await expect(folha(pagina)).toHaveCount(0);
};

// Escreve, vai a Marcar e marca uma parte e uma emoção.
async function rascunhar(pagina) {
  await anotacao(pagina).fill(texto);
  await botao(pagina, 'Continuar').click();
  await botao(pagina, 'Lazer').click();
  await pagina.getByRole('checkbox', { name: /^Descanso/ }).click();
  await botao(pagina, 'Calma').click();
}

async function conferirRascunho(pagina) {
  await expect(anotacao(pagina)).toHaveValue(texto);
  await botao(pagina, 'Continuar').click();
  await expect(botao(pagina, 'Lazer: Descanso')).toBeVisible();
  await expect(botao(pagina, 'Calma')).toHaveAttribute('aria-pressed', 'true');
}

test('o registro mínimo fica guardado em sete toques', async ({
  page: pagina,
}) => {
  await entrarPeloComecar(pagina);
  await pagina.evaluate(() => {
    window.__toques = 0;
    document.addEventListener('pointerdown', () => (window.__toques += 1), {
      capture: true,
    });
  });
  await abrirNovo(pagina);
  await botao(pagina, 'Continuar').click();
  await botao(pagina, 'Lazer').click();
  await pagina.getByRole('checkbox', { name: /^Descanso/ }).click();
  await botao(pagina, 'Calma').click();
  await botao(pagina, 'Revisar registro').click();
  await botao(pagina, 'Guardar para sempre').click();
  await expect(
    pagina.getByRole('heading', { name: 'Registro guardado', level: 1 }),
  ).toBeVisible();
  expect(await pagina.evaluate(() => window.__toques)).toBeLessThanOrEqual(7);
});

test('volta ao fechar e reabrir, com o voltar e o avançar do navegador; guardado, não volta', async ({
  page: pagina,
}) => {
  await entrarPeloComecar(pagina);
  await abrirNovo(pagina);
  await rascunhar(pagina);
  await botao(pagina, 'Voltar').click();
  await fechar(pagina);
  await abrirNovo(pagina);
  await conferirRascunho(pagina);

  // Voltar do navegador, no meio dos passos: fecha a folha, sem perder nada.
  await pagina.goBack();
  await expect(pagina).toHaveURL(/\/meu-diario$/);
  await expect(folha(pagina)).toHaveCount(0);
  await pagina.goForward();
  await expect(pagina).toHaveURL(/\/novo-registro$/);
  await conferirRascunho(pagina);

  await botao(pagina, 'Revisar registro').click();
  await botao(pagina, 'Guardar para sempre').click();
  await botao(pagina, 'Voltar ao diário').click();
  await expect(folha(pagina)).toHaveCount(0);
  await abrirNovo(pagina);
  await expect(anotacao(pagina)).toHaveValue('');
});

test('"Descartar" apaga o rascunho', async ({ page: pagina }) => {
  await entrarPeloComecar(pagina);
  await abrirNovo(pagina);
  await expect(botao(pagina, 'Descartar')).toHaveCount(0);
  await rascunhar(pagina);
  await botao(pagina, 'Voltar').click();
  await botao(pagina, 'Descartar').click();
  await expect(folha(pagina)).toHaveCount(0);
  await expect(pagina).toHaveURL(/\/meu-diario$/);
  await abrirNovo(pagina);
  await expect(anotacao(pagina)).toHaveValue('');
  await botao(pagina, 'Continuar').click();
  await expect(botao(pagina, 'Lazer')).toBeVisible();
  await expect(botao(pagina, 'Calma')).toHaveAttribute('aria-pressed', 'false');
});

test('o Novo registro e cada retorno têm o seu; apagar o diário apaga todos', async ({
  page: pagina,
  context: contexto,
}) => {
  test.setTimeout(90_000);
  await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
  await entrarPeloComecar(pagina);
  const escolhas = ['Decidi caminhar todo dia.', 'Decidi dormir mais cedo.'];
  for (const daEscolha of escolhas)
    await guardarRegistro(pagina, {
      texto: daEscolha,
      pilar: 'Lazer',
      parte: 'Descanso',
      emocao: 'Calma',
      prazo: '7 dias',
    });

  // Tudo pelos toques: recarregar a página apaga a memória.
  const abrirRetorno = async (daEscolha) => {
    await pagina
      .getByRole('link', { name: `Escolha · 15h00. ${daEscolha}` })
      .click();
    await pagina
      .getByRole('link', { name: 'Responder antes do prazo' })
      .click();
  };
  const sairDoRetorno = async () => {
    await fechar(pagina);
    await botao(pagina, 'Voltar').click();
    await expect(botao(pagina, 'Novo registro')).toBeVisible();
  };
  for (const daEscolha of escolhas) {
    await abrirRetorno(daEscolha);
    await expect(anotacao(pagina)).toHaveValue('');
    await anotacao(pagina).fill(`Retorno: ${daEscolha}`);
    await sairDoRetorno();
  }
  await abrirNovo(pagina);
  await expect(anotacao(pagina)).toHaveValue('');
  await anotacao(pagina).fill(texto);
  await fechar(pagina);
  for (const daEscolha of escolhas) {
    await abrirRetorno(daEscolha);
    await expect(anotacao(pagina)).toHaveValue(`Retorno: ${daEscolha}`);
    await sairDoRetorno();
  }
  await abrirNovo(pagina);
  await expect(anotacao(pagina)).toHaveValue(texto);
  await fechar(pagina);

  await pagina.getByRole('link', { name: 'Mais', exact: true }).click();
  await apagarODiarioInteiro(pagina);
  await botao(pagina, 'Começar').click();
  await abrirNovo(pagina);
  await expect(anotacao(pagina)).toHaveValue('');
});

test('nada do rascunho vai para URL, histórico, título, console ou armazenamento; recarregar o apaga', async ({
  page: pagina,
}) => {
  test.setTimeout(60_000);
  const noConsole = [];
  pagina.on('console', (mensagem) => noConsole.push(mensagem.text()));
  await entrarPeloComecar(pagina);

  // Tudo o que o navegador guarda, como texto.
  const guardado = () =>
    pagina.evaluate(async () => {
      const pedido = (requisicao) =>
        new Promise((resolver, recusar) => {
          requisicao.onsuccess = () => resolver(requisicao.result);
          requisicao.onerror = () => recusar(requisicao.error);
        });
      const bancos = {};
      for (const { name: nome } of await indexedDB.databases()) {
        const banco = await pedido(indexedDB.open(nome));
        for (const tabela of banco.objectStoreNames)
          bancos[`${nome}/${tabela}`] = await pedido(
            banco.transaction(tabela).objectStore(tabela).getAll(),
          );
        banco.close();
      }
      const emCache = [];
      for (const nome of await caches.keys())
        for (const { url } of await (await caches.open(nome)).keys())
          emCache.push(url);
      return JSON.stringify({
        endereco: location.href,
        titulo: document.title,
        historico: history.state,
        local: { ...localStorage },
        sessao: { ...sessionStorage },
        cookies: document.cookie,
        bancos,
        emCache,
      });
    });
  const conferir = async (momento) => {
    const tudo = await guardado();
    // Controle: a leitura alcança o banco do app.
    expect(tudo, momento).toContain('livre-arbitrio/registro');
    for (const marca of marcasDoRascunho)
      expect(tudo, `${momento}: ${marca}`).not.toContain(marca);
  };

  await abrirNovo(pagina);
  await rascunhar(pagina);
  await conferir('no passo Marcar');
  await botao(pagina, 'Revisar registro').click();
  await expect(botao(pagina, 'Guardar para sempre')).toBeVisible();
  await conferir('na revisão');
  await botao(pagina, 'Voltar').click();
  await botao(pagina, 'Voltar').click();
  await fechar(pagina);
  await conferir('com a folha fechada');
  await abrirNovo(pagina);
  await expect(anotacao(pagina)).toHaveValue(texto);
  await pagina.reload();
  await expect(anotacao(pagina)).toHaveValue('');
  await conferir('depois de recarregar');
  for (const marca of marcasDoRascunho)
    expect(noConsole.join('\n')).not.toContain(marca);
});
