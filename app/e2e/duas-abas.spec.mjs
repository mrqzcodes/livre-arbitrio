import { expect, test } from './apoio.mjs';
import {
  apagarODiarioInteiro,
  baterias,
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
  guardarSemVoltar,
  preencherRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

const botao = (pagina, nome) =>
  pagina.getByRole('button', { name: nome, exact: true });
const titulo = (pagina, nome) =>
  pagina.getByRole('heading', { name: nome, exact: true, level: 1 });
// Em qualquer lugar da página: texto, nome para o leitor de tela ou atributo.
const naPagina = (pagina, texto) =>
  pagina.evaluate(
    (procurado) => document.documentElement.outerHTML.includes(procurado),
    texto,
  );

// Em outra aba, apaga o registro que tem o texto na lista. Vai direto à confirmação
// dele: no computador, a coluna ao lado pode mostrar outro registro, ligado a ele.
async function apagarEmOutraAba(contexto, texto) {
  const outraAba = await contexto.newPage();
  await outraAba.goto('/meu-diario');
  const endereco = await outraAba
    .getByTestId('lista-do-diario')
    .getByRole('link', { name: new RegExp(texto) })
    .getAttribute('href');
  await outraAba.goto(endereco.replace('/registro?', '/registro/apagar?'));
  await outraAba
    .getByRole('button', { name: /^Apagar (registro|escolha)$/ })
    .click();
  await expect(outraAba.getByRole('status')).toContainText(/apagad[oa]s?\.$/);
  await outraAba.close();
}

test('diário apagado em outra aba: a aba com rascunho vai às boas-vindas com o aviso e o rascunho não aparece no diário recomeçado', async ({
  page: abaDoRascunho,
  context: contexto,
}) => {
  await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
  await entrarPeloComecar(abaDoRascunho);
  await guardarRegistro(abaDoRascunho, {
    texto: 'Caminhei no intervalo do trabalho.',
    pilar: 'Lazer',
    parte: 'Descanso',
    emocao: 'Calma',
  });

  // Aba 1: rascunho aberto, na revisão, pronto para guardar.
  await preencherRegistro(abaDoRascunho, {
    texto: 'Rascunho que não deve ser gravado.',
    pilar: 'Trabalho',
    parte: 'Carreira',
    emocao: 'Raiva',
  });
  await expect(
    abaDoRascunho.getByRole('button', { name: 'Guardar para sempre' }),
  ).toBeVisible();

  // Aba 2, no mesmo navegador: apaga o diário inteiro.
  const abaQueApaga = await contexto.newPage();
  await abaQueApaga.goto('/meu-diario');
  await apagarODiarioInteiro(abaQueApaga);
  await expect(
    abaQueApaga.getByRole('heading', {
      name: 'Boas-vindas ao Livre Arbítrio',
      level: 1,
    }),
  ).toBeVisible();

  // Aba 1: mostra as boas-vindas com o aviso, sem o rascunho.
  await abaDoRascunho.bringToFront();
  await expect(
    abaDoRascunho.getByRole('heading', {
      name: 'Boas-vindas ao Livre Arbítrio',
      level: 1,
    }),
  ).toBeVisible();
  await expect(
    abaDoRascunho.getByText('O diário foi apagado deste aparelho.'),
  ).toBeVisible();
  await expect(
    abaDoRascunho.getByRole('button', { name: 'Guardar para sempre' }),
  ).toHaveCount(0);

  // Nada foi gravado: o diário recomeça vazio, nas duas abas.
  await abaDoRascunho.getByRole('button', { name: 'Começar' }).click();
  await expect(baterias(abaDoRascunho).leve).toHaveAccessibleName(
    'Leve: sem registros',
  );
  await expect(
    abaDoRascunho.getByText('Nenhum registro guardado ainda.'),
  ).toBeVisible();
  await expect(
    abaDoRascunho.getByText('Rascunho que não deve ser gravado.'),
  ).toHaveCount(0);
  // Nem ficou em memória para o próximo Novo registro.
  await abaDoRascunho.getByRole('button', { name: 'Novo registro' }).click();
  await expect(abaDoRascunho.getByRole('textbox')).toHaveValue('');
  await abaQueApaga.getByRole('button', { name: 'Começar' }).click();
  await expect(
    abaQueApaga.getByText('Nenhum registro guardado ainda.'),
  ).toBeVisible();
});

test('continuação de um registro apagado em outra aba: o texto é guardado, sem a ligação', async ({
  page: pagina,
  context: contexto,
}) => {
  test.slow();
  await entrarPeloComecar(pagina);
  await botao(pagina, 'Novo registro').click();
  await pagina.getByRole('textbox').fill('a'.repeat(5000));
  await botao(pagina, 'Continuar em novo registro').click();
  await botao(pagina, 'Lazer').click();
  await pagina.getByRole('checkbox', { name: /^Descanso/ }).click();
  await botao(pagina, 'Calma').click();
  await botao(pagina, 'Revisar registro').click();
  await botao(pagina, 'Guardar para sempre').click();
  await expect(pagina.getByRole('textbox')).toHaveValue('');
  await pagina.getByRole('textbox').fill('Segue o mesmo assunto.');
  await botao(pagina, 'Continuar').click();
  await botao(pagina, 'Revisar registro').click();
  await expect(botao(pagina, 'Guardar para sempre')).toBeVisible();

  await apagarEmOutraAba(contexto, 'aaaaaaaaaa');

  await botao(pagina, 'Guardar para sempre').click();
  await expect(titulo(pagina, 'Registro guardado')).toBeVisible();
  const guardados = await pagina.evaluate(
    () =>
      new Promise((resolver, recusar) => {
        const abrir = indexedDB.open('livre-arbitrio');
        abrir.onerror = () => recusar(abrir.error);
        abrir.onsuccess = () => {
          const leitura = abrir.result
            .transaction('registro')
            .objectStore('registro')
            .getAll();
          leitura.onerror = () => recusar(leitura.error);
          leitura.onsuccess = () => {
            abrir.result.close();
            resolver(
              leitura.result.map(({ texto, continuacao_de }) => ({
                texto,
                continuacao_de,
              })),
            );
          };
        };
      }),
  );
  expect(guardados).toEqual([
    { texto: 'Segue o mesmo assunto.', continuacao_de: null },
  ]);
});

for (const largura of [390, 1280])
  test(`${largura} px: retorno respondido em outra aba com o foco em "Responder antes do prazo": o foco vai ao título da escolha`, async ({
    page: pagina,
    context: contexto,
  }) => {
    test.slow();
    await pagina.setViewportSize({ width: largura, height: 800 });
    await entrarPeloComecar(pagina);
    await guardarRegistro(pagina, {
      texto: 'Decidi caminhar todo dia.',
      pilar: 'Lazer',
      parte: 'Descanso',
      emocao: 'Calma',
      prazo: '7 dias',
    });
    await pagina.getByRole('link', { name: /Decidi caminhar/ }).click();
    const responder = pagina.getByRole('link', {
      name: 'Responder antes do prazo',
    });
    await responder.focus();
    await expect(responder).toBeFocused();

    const outraAba = await contexto.newPage();
    await outraAba.goto(
      pagina.url().replace('/registro?', '/registro/retorno?'),
    );
    await outraAba.getByRole('textbox').fill('Fui todos os dias.');
    await botao(outraAba, 'Continuar').click();
    await botao(outraAba, 'Revisar retorno').click();
    await botao(outraAba, 'Guardar para sempre').click();
    await expect(titulo(outraAba, 'Retorno guardado')).toBeVisible();

    await expect(responder).toHaveCount(0);
    await expect(
      pagina.getByRole('heading', { name: 'Escolha', exact: true }),
    ).toBeFocused();
  });

// Decisão do Eli (25/12/2026): a tela aberta não precisa mudar. Quem acessa depois
// não encontra o registro apagado.
for (const largura of [390, 1280])
  test.describe(`${largura} px: "guardado" na tela e o registro apagado em outra aba`, () => {
    test.use({ viewport: { width: largura, height: 800 } });

    const texto = 'Caminhei no intervalo do trabalho.';
    const vazio = 'Nenhum registro guardado ainda.';

    for (const [caminho, acessar] of [
      [
        'pelo diário',
        async (pagina) => {
          await botao(pagina, 'Voltar ao diário').click();
          await expect(pagina.getByText(vazio)).toBeVisible();
        },
      ],
      [
        'pelo voltar e pelo avançar do navegador',
        async (pagina) => {
          await pagina.goBack();
          await expect(pagina).toHaveURL(/\/meu-diario$/);
          await expect(pagina.getByText(vazio)).toBeVisible();
          await expect.poll(() => naPagina(pagina, texto)).toBe(false);
          await pagina.goForward();
          await expect(pagina).toHaveURL(/\/novo-registro$/);
          await expect(pagina.getByRole('textbox')).toHaveValue('');
        },
      ],
      [
        'recarregando',
        async (pagina) => {
          await pagina.reload();
          await expect(pagina.getByRole('textbox')).toHaveValue('');
          await botao(pagina, 'Fechar').click();
          await expect(pagina.getByText(vazio)).toBeVisible();
        },
      ],
    ])
      test(`${caminho}, ele não está lá`, async ({
        page: pagina,
        context: contexto,
      }) => {
        await entrarPeloComecar(pagina);
        await guardarSemVoltar(pagina, {
          texto,
          pilar: 'Lazer',
          parte: 'Descanso',
          emocao: 'Calma',
        });
        // Controle: a busca o encontra enquanto está na tela.
        expect(await naPagina(pagina, texto)).toBe(true);
        await apagarEmOutraAba(contexto, texto);
        await acessar(pagina);
        await expect.poll(() => naPagina(pagina, texto)).toBe(false);
      });

    test('retorno: pelo cartão da escolha, pelo voltar e recarregando, nem ele nem a escolha estão lá', async ({
      page: pagina,
      context: contexto,
    }) => {
      test.slow();
      const resposta = 'Fui todos os dias.';
      await entrarPeloComecar(pagina);
      await guardarRegistro(pagina, {
        texto,
        pilar: 'Lazer',
        parte: 'Descanso',
        emocao: 'Calma',
        prazo: '7 dias',
      });
      await pagina.getByRole('link', { name: new RegExp(texto) }).click();
      await pagina
        .getByRole('link', { name: 'Responder antes do prazo' })
        .click();
      await pagina.getByRole('textbox').fill(resposta);
      await botao(pagina, 'Continuar').click();
      await botao(pagina, 'Revisar retorno').click();
      await botao(pagina, 'Guardar para sempre').click();
      await expect(titulo(pagina, 'Retorno guardado')).toBeVisible();
      expect(await naPagina(pagina, resposta)).toBe(true);
      // Apagar a escolha apaga também o retorno.
      await apagarEmOutraAba(contexto, `^Escolha .*${texto}`);

      const conferirQueSairam = async () => {
        await expect(pagina).toHaveURL(/\/meu-diario$/);
        await expect(pagina.getByText(vazio)).toBeVisible();
        for (const apagado of [texto, resposta])
          await expect.poll(() => naPagina(pagina, apagado)).toBe(false);
      };
      await pagina
        .getByTestId('folha')
        .getByRole('link', { name: new RegExp(texto) })
        .click();
      await conferirQueSairam();
      await pagina.goBack();
      await conferirQueSairam();
      await pagina.reload();
      await conferirQueSairam();
    });
  });
