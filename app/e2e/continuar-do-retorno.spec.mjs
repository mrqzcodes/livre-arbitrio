// ER-04: o retorno que chega a 5.000 caracteres continua em um novo registro. Os
// caminhos passam pela área Escolhas e retornos, com dados fictícios.
import { criarAuditor, prepararAxe } from './apoio-acessibilidade.mjs';
import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

const textoDaEscolha = 'Decidi caminhar todo dia.';
const textoDoRetorno = 'r'.repeat(5000);
const textoDaContinuacao = 'Segue o mesmo assunto.';
const textoDoRascunhoAntigo = 'Relato de antes do retorno.';
// O que não pode sair da memória. Só letras ASCII minúsculas, sem espaço: numa
// URL, espaço e acento mudam de forma, e a busca passaria mesmo com vazamento.
const marcas = [
  'caminhar',
  'rrrrrrrrrr',
  'assunto',
  'relato',
  'lazer',
  'calma',
];

const botao = (pagina, nome) =>
  pagina.getByRole('button', { name: nome, exact: true });
const titulo = (pagina, nome, nivel = 1) =>
  pagina.getByRole('heading', { name: nome, exact: true, level: nivel });
const anotacao = (pagina) => pagina.getByRole('textbox');
const folha = (pagina) => pagina.getByTestId('folha');
const irAsEscolhas = (pagina) =>
  pagina.getByRole('link', { name: /^Escolhas( e retornos)?$/ }).click();
const abrirOLigado = (pagina, ligacao) =>
  pagina.getByRole('link', { name: new RegExp(`^${ligacao}: `) }).click();

async function guardarAEscolha(pagina, contexto) {
  await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
  await entrarPeloComecar(pagina);
  await guardarRegistro(pagina, {
    texto: textoDaEscolha,
    pilar: 'Lazer',
    parte: 'Descanso',
    emocao: 'Calma',
    prazo: '7 dias',
  });
}

// Abre a escolha pela área e chega ao limite no retorno dela.
async function responderNoLimite(pagina) {
  await irAsEscolhas(pagina);
  await pagina.getByRole('link', { name: /^Escolha · / }).click();
  await pagina.getByRole('link', { name: 'Responder antes do prazo' }).click();
  await anotacao(pagina).fill(textoDoRetorno);
}

async function encherORetorno(pagina, contexto) {
  await guardarAEscolha(pagina, contexto);
  await responderNoLimite(pagina);
}

// Começa um Novo registro, com tudo o que ele pode levar, e fecha a folha.
async function comecarNovoRegistro(pagina) {
  await botao(pagina, 'Novo registro').click();
  await anotacao(pagina).fill(textoDoRascunhoAntigo);
  await botao(pagina, 'Continuar').click();
  await botao(pagina, 'Trabalho').click();
  await pagina.getByRole('checkbox', { name: /^Carreira/ }).click();
  await botao(pagina, 'Esperança').click();
  await pagina.getByRole('switch', { name: 'É uma escolha' }).click();
  await pagina.getByRole('radio', { name: '30 dias' }).click();
  await botao(pagina, 'Voltar').click();
  await botao(pagina, 'Fechar').click();
  await expect(folha(pagina)).toHaveCount(0);
}

async function guardarORetornoContinuando(pagina) {
  await botao(pagina, 'Continuar em novo registro').click();
  await botao(pagina, 'Revisar retorno').click();
  await botao(pagina, 'Guardar para sempre').click();
  await expect(pagina).toHaveURL(/\/novo-registro$/);
}

async function conferirASelecaoCopiada(pagina) {
  await botao(pagina, 'Continuar').click();
  await expect(botao(pagina, 'Lazer: Descanso')).toBeVisible();
  await expect(botao(pagina, 'Calma')).toHaveAttribute('aria-pressed', 'true');
}

test.describe('no celular', () => {
  test.use({ ...fusoDosTestes, viewport: { width: 390, height: 800 } });

  test('escolha, retorno no limite, continuar e guardar os dois: a escolha deixa de pedir retorno e os registros ficam ligados', async ({
    page: pagina,
    context: contexto,
  }) => {
    test.slow();
    await encherORetorno(pagina, contexto);
    await expect(pagina.getByRole('status')).toContainText(
      '5.000 / 5.000 caracteres',
    );
    await expect(pagina.getByRole('status')).toContainText(
      'Os pilares e as emoções já vão marcados no próximo registro.',
    );
    await botao(pagina, 'Continuar em novo registro').click();
    // O que a pessoa muda no retorno é o que segue.
    await botao(pagina, 'Esperança').click();
    await botao(pagina, 'Revisar retorno').click();
    await botao(pagina, 'Guardar para sempre').click();

    // O Novo registro, vazio, com a anotação em foco.
    await expect(pagina).toHaveURL(/\/novo-registro$/);
    await expect(
      pagina.getByRole('dialog', { name: 'Novo registro' }),
    ).toBeVisible();
    await expect(anotacao(pagina)).toHaveValue('');
    await expect(anotacao(pagina)).toBeFocused();

    // Fechado, volta à escolha, que já mostra o retorno e não pede outro.
    await botao(pagina, 'Fechar').click();
    await expect(folha(pagina)).toHaveCount(0);
    await expect(titulo(pagina, 'Retorno desta escolha', 2)).toBeVisible();
    await expect(
      pagina.getByRole('link', { name: 'Responder antes do prazo' }),
    ).toHaveCount(0);

    // Reaberto, o rascunho da continuação está no Novo registro.
    await botao(pagina, 'Voltar').click();
    await botao(pagina, 'Novo registro').click();
    await expect(anotacao(pagina)).toHaveValue('');
    await anotacao(pagina).fill(textoDaContinuacao);
    await conferirASelecaoCopiada(pagina);
    await expect(botao(pagina, 'Esperança')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(
      pagina.getByRole('switch', { name: 'É uma escolha' }),
    ).not.toBeChecked();
    await botao(pagina, 'Revisar registro').click();
    await botao(pagina, 'Guardar para sempre').click();
    await expect(titulo(pagina, 'Registro guardado')).toBeVisible();
    await botao(pagina, 'Voltar ao diário').click();

    // A ligação nos dois registros abertos.
    await irAsEscolhas(pagina);
    await pagina.getByRole('link', { name: /^Retorno · / }).click();
    await expect(titulo(pagina, 'Retorno')).toBeVisible();
    await expect(titulo(pagina, 'Continua em', 2)).toBeVisible();
    await abrirOLigado(pagina, 'Continua em');
    await expect(titulo(pagina, 'Vivência')).toBeVisible();
    // O registro de onde a pessoa veio, que tem o mesmo texto no cartão, recua antes
    // de sair.
    await expect(
      pagina.getByTestId('tela-da-area').getByText(textoDaContinuacao),
    ).toBeVisible();
    await expect(titulo(pagina, 'Continuação de', 2)).toBeVisible();
    await expect(
      pagina.getByRole('link', { name: /^Continuação de: Retorno · / }),
    ).toBeVisible();
  });

  test('o voltar do navegador não reabre o retorno guardado, e nada do texto sai da memória', async ({
    page: pagina,
    context: contexto,
  }) => {
    test.slow();
    // Tudo o que passou pelo endereço e pelo console, do começo ao fim.
    const passou = [];
    pagina.on('console', (mensagem) => passou.push(mensagem.text()));
    pagina.on('framenavigated', (quadro) => passou.push(quadro.url()));
    const guardarOQueEstaAberto = async () =>
      passou.push(
        await pagina.evaluate(() =>
          JSON.stringify([
            location.href,
            document.title,
            history.state,
            { ...localStorage },
            { ...sessionStorage },
            document.cookie,
          ]),
        ),
      );
    await guardarAEscolha(pagina, contexto);
    await comecarNovoRegistro(pagina);
    await responderNoLimite(pagina);
    await guardarOQueEstaAberto();
    await guardarORetornoContinuando(pagina);
    await anotacao(pagina).fill(textoDaContinuacao);

    await pagina.goBack();
    await expect(pagina).toHaveURL(/\/registro\?/);
    await expect(folha(pagina)).toHaveCount(0);
    await expect(titulo(pagina, 'Retorno desta escolha', 2)).toBeVisible();
    await pagina.goForward();
    await expect(pagina).toHaveURL(/\/novo-registro$/);
    await expect(anotacao(pagina)).toHaveValue(textoDaContinuacao);

    await guardarOQueEstaAberto();
    const tudoOQuePassou = passou.join('\n').toLowerCase();
    // Controle: os endereços do caminho foram vistos.
    expect(tudoOQuePassou).toContain('/registro/retorno?id=');
    for (const marca of marcas) expect(tudoOQuePassou).not.toContain(marca);

    const noBanco = await pagina.evaluate(async () => {
      const pedido = (requisicao) =>
        new Promise((resolver, recusar) => {
          requisicao.onsuccess = () => resolver(requisicao.result);
          requisicao.onerror = () => recusar(requisicao.error);
        });
      const banco = await pedido(indexedDB.open('livre-arbitrio'));
      const tabelas = {};
      for (const tabela of banco.objectStoreNames)
        tabelas[tabela] = await pedido(
          banco.transaction(tabela).objectStore(tabela).getAll(),
        );
      banco.close();
      return JSON.stringify(tabelas);
    });
    // Controle: o retorno já guardado está no banco; os dois rascunhos, não.
    expect(noBanco).toContain(textoDoRetorno);
    expect(noBanco).not.toContain(textoDaContinuacao);
    expect(noBanco).not.toContain(textoDoRascunhoAntigo);
  });

  for (const [caso, terminar] of [
    [
      'guardada',
      async (pagina) => {
        await botao(pagina, 'Continuar').click();
        await botao(pagina, 'Revisar registro').click();
        await botao(pagina, 'Guardar para sempre').click();
        await botao(pagina, 'Voltar ao diário').click();
      },
    ],
    ['descartada', (pagina) => botao(pagina, 'Descartar').click()],
  ])
    test(`com um Novo registro já começado, a continuação abre logo; ${caso}, o rascunho antigo volta inteiro`, async ({
      page: pagina,
      context: contexto,
    }) => {
      test.slow();
      await guardarAEscolha(pagina, contexto);
      await comecarNovoRegistro(pagina);
      await responderNoLimite(pagina);
      await guardarORetornoContinuando(pagina);
      await expect(anotacao(pagina)).toHaveValue('');
      await anotacao(pagina).fill(textoDaContinuacao);

      // Fechado e reaberto no meio, ainda é a continuação.
      await botao(pagina, 'Fechar').click();
      await expect(folha(pagina)).toHaveCount(0);
      await botao(pagina, 'Voltar').click();
      await botao(pagina, 'Novo registro').click();
      await expect(anotacao(pagina)).toHaveValue(textoDaContinuacao);
      await terminar(pagina);
      await expect(folha(pagina)).toHaveCount(0);

      await botao(pagina, 'Novo registro').click();
      await expect(anotacao(pagina)).toHaveValue(textoDoRascunhoAntigo);
      await botao(pagina, 'Continuar').click();
      await expect(botao(pagina, 'Trabalho: Carreira')).toBeVisible();
      await expect(botao(pagina, 'Lazer')).toBeVisible();
      await expect(botao(pagina, 'Esperança')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(botao(pagina, 'Calma')).toHaveAttribute(
        'aria-pressed',
        'false',
      );
      await expect(
        pagina.getByRole('switch', { name: 'É uma escolha' }),
      ).toBeChecked();
      await expect(
        pagina.getByRole('radio', { name: '30 dias' }),
      ).toBeChecked();
    });
});

test.describe('só pelo teclado, com "reduzir movimento"', () => {
  test.use({
    ...fusoDosTestes,
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  });

  test('do aviso ao Novo registro, o foco segue a tela', async ({
    page: pagina,
    context: contexto,
  }) => {
    await encherORetorno(pagina, contexto);
    await anotacao(pagina).focus();
    await pagina.keyboard.press('Tab');
    await expect(botao(pagina, 'Continuar em novo registro')).toBeFocused();
    await pagina.keyboard.press('Enter');
    await expect(titulo(pagina, 'Pilar e parte', 2)).toBeFocused();
    await botao(pagina, 'Revisar retorno').focus();
    await pagina.keyboard.press('Enter');
    await expect(titulo(pagina, 'Revisar retorno')).toBeFocused();
    await botao(pagina, 'Guardar para sempre').focus();
    await pagina.keyboard.press('Enter');
    await expect(pagina).toHaveURL(/\/novo-registro$/);
    await expect(anotacao(pagina)).toBeFocused();
    expect(
      await folha(pagina).evaluate(
        (elemento) => getComputedStyle(elemento).transform,
      ),
    ).toBe('none');
    // Esc fecha a folha; reaberta, a continuação segue lá. "Responder antes do prazo",
    // que a abriu, já não existe: o foco vai ao título da escolha.
    await pagina.keyboard.press('Escape');
    await expect(folha(pagina)).toHaveCount(0);
    await expect(titulo(pagina, 'Escolha')).toBeFocused();
    await pagina.goForward();
    await conferirASelecaoCopiada(pagina);
  });
});

for (const largura of [320, 390, 1280])
  for (const tema of ['light', 'dark'])
    test.describe(`${largura} px, tema ${tema}`, () => {
      test.use({
        ...fusoDosTestes,
        colorScheme: tema,
        reducedMotion: 'reduce',
        viewport: { width: largura, height: 800 },
      });

      test('axe, alvos e geometria do aviso no retorno e do Novo registro que abre', async ({
        page: pagina,
        context: contexto,
      }) => {
        await prepararAxe(contexto);
        const auditor = criarAuditor({
          pagina,
          configuracao: `${largura} px, ${tema}`,
          largura,
          excecoes: [],
        });
        await encherORetorno(pagina, contexto);
        await botao(
          pagina,
          'Continuar em novo registro',
        ).scrollIntoViewIfNeeded();
        await auditor.auditar('retorno no limite');
        await guardarORetornoContinuando(pagina);
        await auditor.auditar('Novo registro da continuação');
      });
    });
