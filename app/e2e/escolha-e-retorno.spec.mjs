import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

// O do pedido, no topo da lista: a escolha ao lado dela também tem "Responder".
const responderPeloPedido = (pagina) =>
  pagina
    .getByTestId('lista-do-diario')
    .getByRole('button', { name: 'Responder' })
    .click();

test('escolha com prazo: pedido de retorno depois do prazo, resposta e área Escolhas e retornos', async ({
  page: pagina,
  context: contexto,
}) => {
  await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
  await entrarPeloComecar(pagina);
  await guardarRegistro(pagina, {
    texto: 'Decidi caminhar todo dia.',
    pilar: 'Trabalho',
    parte: 'Carreira',
    emocao: 'Esperança',
    prazo: '7 dias',
  });

  // Na Lista o nome é "Escolha · 15h00. ..."; na área, com o dia.
  const linkDaEscolha = pagina.getByRole('link', {
    name: 'Escolha · 15h00. Decidi caminhar todo dia.',
  });
  const linkDaEscolhaNaArea = pagina.getByRole('link', {
    name: 'Escolha · 10 de dezembro, 15h00. Decidi caminhar todo dia.',
    exact: true,
  });
  const pedido = pagina.getByRole('heading', {
    name: 'Como foi sua escolha de 10 de dezembro?',
  });
  await expect(linkDaEscolha).toBeVisible();

  // Prazo de 7 dias a partir de 10/12 = 17/12. Em 16/12 ainda não há pedido
  // (o link da escolha mostra que a tela carregou).
  await fixarDataEHora(contexto, '2026-12-16T12:00:00-03:00');
  await pagina.goto('/meu-diario');
  await expect(linkDaEscolha).toBeVisible();
  await expect(pedido).toHaveCount(0);
  await pagina.getByRole('link', { name: 'Escolhas e retornos' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Antes do prazo', level: 2 }),
  ).toBeVisible();

  // A partir do dia do prazo (D-04), Meu diário pede o retorno.
  await fixarDataEHora(contexto, '2026-12-17T09:00:00-03:00');
  await pagina.goto('/meu-diario');
  await expect(pedido).toBeVisible();
  await responderPeloPedido(pagina);

  await expect(
    pagina.getByRole('heading', { name: 'Retorno', level: 1 }),
  ).toBeVisible();
  await pagina.getByRole('textbox').fill('Caminhei quase todos os dias.');
  await pagina.getByRole('button', { name: 'Continuar', exact: true }).click();
  // O retorno herda pilar e emoção da escolha.
  await expect(
    pagina.getByRole('button', { name: 'Trabalho: Carreira' }),
  ).toBeVisible();
  await expect(
    pagina.getByRole('button', { name: 'Esperança', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await pagina.getByRole('button', { name: 'Revisar retorno' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Revisar retorno', level: 1 }),
  ).toBeVisible();
  await pagina.getByRole('button', { name: 'Guardar para sempre' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Retorno guardado', level: 1 }),
  ).toBeVisible();

  // O pedido some do diário (a escolha carregada prova a lista pronta).
  await pagina.getByRole('link', { name: 'Meu diário' }).first().click();
  await expect(linkDaEscolha).toBeVisible();
  await expect(pedido).toHaveCount(0);
  // Na Lista, o retorno mostra a ligação, num título de outro dia (#280).
  await expect(
    pagina
      .getByRole('link', {
        name: 'Retorno da escolha de 10 de dezembro · 09h00. Caminhei quase todos os dias.',
      })
      .getByText('Retorno da escolha de 10 de dezembro', { exact: true }),
  ).toBeVisible();
  for (const dia of ['Hoje, 17 de dezembro', '10 de dezembro'])
    await expect(
      pagina.getByRole('heading', { name: dia, level: 2, exact: true }),
    ).toBeVisible();

  // A escolha aparece com o retorno ligado.
  await pagina.getByRole('link', { name: 'Escolhas e retornos' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Com retorno', level: 2 }),
  ).toBeVisible();
  await expect(
    pagina.getByRole('link', {
      name: 'Retorno · 17 de dezembro, 09h00. Caminhei quase todos os dias.',
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    pagina.getByRole('heading', {
      name: 'Aguardando preenchimento do retorno',
    }),
  ).toHaveCount(0);
  await linkDaEscolhaNaArea.click();
  await expect(
    pagina.getByRole('heading', { name: 'Retorno desta escolha', level: 2 }),
  ).toBeVisible();
  await expect(pagina.getByText('Caminhei quase todos os dias.')).toBeVisible();
});

test('apagar escolha com retorno na área Escolhas e retornos: aviso no topo e os dois registros somem', async ({
  page: pagina,
  context: contexto,
}) => {
  await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
  await entrarPeloComecar(pagina);
  await guardarRegistro(pagina, {
    texto: 'Decidi caminhar todo dia.',
    pilar: 'Trabalho',
    parte: 'Carreira',
    emocao: 'Esperança',
    prazo: '7 dias',
  });
  await fixarDataEHora(contexto, '2026-12-17T09:00:00-03:00');
  await pagina.goto('/meu-diario');
  await responderPeloPedido(pagina);
  await pagina.getByRole('textbox').fill('Caminhei quase todos os dias.');
  await pagina.getByRole('button', { name: 'Continuar', exact: true }).click();
  await pagina.getByRole('button', { name: 'Revisar retorno' }).click();
  await pagina.getByRole('button', { name: 'Guardar para sempre' }).click();
  await expect(
    pagina.getByRole('heading', { name: 'Retorno guardado', level: 1 }),
  ).toBeVisible();

  await pagina.getByRole('link', { name: 'Escolhas e retornos' }).click();
  const linkDaEscolha = pagina.getByRole('link', {
    name: 'Escolha · 10 de dezembro, 15h00. Decidi caminhar todo dia.',
    exact: true,
  });
  const linkDoRetorno = pagina.getByRole('link', {
    name: 'Retorno · 17 de dezembro, 09h00. Caminhei quase todos os dias.',
    exact: true,
  });
  await expect(linkDoRetorno).toBeVisible();
  await linkDaEscolha.click();
  await pagina.getByRole('button', { name: 'Apagar registro' }).click();
  await pagina.getByRole('button', { name: 'Apagar escolha' }).click();

  await expect(
    pagina.getByRole('heading', { name: 'Escolhas e retornos', level: 1 }),
  ).toBeVisible();
  await expect(pagina.getByRole('status')).toContainText(
    'Escolha e retorno apagados.',
  );
  await expect(
    pagina.getByText('Nenhuma escolha registrada ainda.'),
  ).toBeVisible();
  await expect(linkDaEscolha).toHaveCount(0);
  await expect(linkDoRetorno).toHaveCount(0);
});
