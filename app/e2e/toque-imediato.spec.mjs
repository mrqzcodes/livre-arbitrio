// VF-22: no celular, tocar num destino antes de a leitura do diário terminar
// abre esse destino. Desde o redesenho (RD-03) não há faixa no celular: com a
// leitura travada, a área nova já aparece, e o foco vai ao título dela. Aqui
// também os três casos da revisão do #294: o voltar do navegador depois do
// toque, o link direto de um registro com a leitura em curso e recarregar a
// página em cada destino.
import { expect, test } from './apoio.mjs';
import {
  baterias,
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
  segurarALeitura,
} from './passos.mjs';

test.use({ ...fusoDosTestes, hasTouch: true });

const anotacao = 'Caminhei no intervalo do trabalho.';
const registro = {
  texto: anotacao,
  pilar: 'Lazer',
  parte: 'Descanso',
  emocao: 'Calma',
};

const barra = (pagina) => pagina.getByRole('navigation', { name: 'Áreas' });

const tocarNaBarra =
  (nome, papel = 'link') =>
  (pagina) =>
    barra(pagina).getByRole(papel, { name: nome }).tap();

const tocarEmMais = (nome) => (pagina) =>
  pagina.getByRole('main').getByRole('link', { name: nome }).tap();

const casos = [
  {
    largura: 320,
    nome: 'Novo registro',
    destino: '/novo-registro',
    tocar: tocarNaBarra('Novo registro', 'button'),
  },
  {
    largura: 390,
    nome: 'Novo registro',
    destino: '/novo-registro',
    tocar: tocarNaBarra('Novo registro', 'button'),
  },
  { nome: 'Evolução', destino: '/evolucao', tocar: tocarNaBarra('Evolução') },
  {
    nome: 'Escolhas e retornos',
    destino: '/escolhas-e-retornos',
    tocar: tocarNaBarra('Escolhas'),
  },
  { nome: 'Mais', destino: '/mais', tocar: tocarNaBarra('Mais') },
  {
    origem: '/mais',
    nome: 'Pilares',
    destino: '/pilares',
    tocar: tocarEmMais('Pilares'),
  },
  {
    origem: '/mais',
    nome: 'Leituras',
    destino: '/leituras',
    tocar: tocarEmMais('Leituras'),
  },
  {
    origem: '/mais',
    nome: 'Privacidade e dados',
    destino: '/privacidade-e-dados',
    tocar: tocarEmMais('Privacidade e dados'),
  },
  {
    origem: '/mais',
    nome: 'Modo vitrine',
    destino: '/modo-vitrine',
    tocar: tocarEmMais('Modo vitrine'),
  },
  {
    origem: '/pilares',
    nome: 'Meu diário',
    destino: '/meu-diario',
    tocar: tocarNaBarra('Diário'),
  },
];

async function prepararComUmRegistro(pagina, contexto, largura = 320) {
  await pagina.setViewportSize({ width: largura, height: 800 });
  await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
  await entrarPeloComecar(pagina);
  await guardarRegistro(pagina, registro);
}

for (const {
  largura = 320,
  origem = '/meu-diario',
  nome,
  destino,
  tocar,
} of casos) {
  test(`${largura} px, de ${origem}: o toque imediato em ${nome} abre ${destino}`, async ({
    page: pagina,
    context: contexto,
  }) => {
    await prepararComUmRegistro(pagina, contexto, largura);
    const soltar = await segurarALeitura(pagina);
    await pagina.goto(origem);
    const titulo = pagina.getByRole('heading', { name: nome, level: 1 });
    const { leve } = baterias(pagina);

    try {
      await tocar(pagina);
      await expect(pagina).toHaveURL(destino);
      // Sem faixa no celular: o destino não espera a leitura.
      await expect(titulo).toBeVisible();
      if (destino !== '/modo-vitrine') await expect(leve).toHaveCount(0);
      await soltar();
      await expect(titulo).toBeVisible();
      await expect(pagina).toHaveURL(destino);
      if (destino !== '/modo-vitrine')
        await expect(
          // A folha do registro põe o cursor na anotação.
          destino === '/novo-registro' ? pagina.getByRole('textbox') : titulo,
        ).toBeFocused();
    } finally {
      // Solta a leitura mesmo se o teste falhar, para a transação não ficar
      // presa até o fim do contexto.
      await soltar().catch(() => {});
    }
  });
}

test('320 px: o voltar do navegador depois do toque imediato leva à área de antes, só ela na tela', async ({
  page: pagina,
  context: contexto,
}) => {
  await prepararComUmRegistro(pagina, contexto);
  const soltar = await segurarALeitura(pagina);
  await pagina.goto('/meu-diario');
  try {
    await expect(
      pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
    ).toBeVisible();
    await tocarNaBarra('Evolução')(pagina);
    await expect(pagina).toHaveURL('/evolucao');
    await pagina.goBack();
    await expect(pagina).toHaveURL('/meu-diario');
    await soltar();
    await expect(pagina.getByText(anotacao)).toBeVisible();
    // A troca terminou: um só título de área e a barra marcando o Diário.
    await expect(pagina.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(
      pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
    ).toBeVisible();
    await expect(
      barra(pagina).getByRole('link', { name: 'Diário' }),
    ).toHaveAttribute('aria-current', 'page');
  } finally {
    await soltar().catch(() => {});
  }
});

test('320 px: o link direto de um registro, com a leitura em curso, abre o registro quando ela chega', async ({
  page: pagina,
  context: contexto,
}) => {
  await prepararComUmRegistro(pagina, contexto);
  await pagina.goto('/meu-diario');
  await pagina.getByText(anotacao).click();
  await expect(pagina).toHaveURL(/\/registro\?id=/);
  const endereco = new URL(pagina.url());
  const soltar = await segurarALeitura(pagina);
  try {
    await pagina.goto(`${endereco.pathname}${endereco.search}`);
    await expect(pagina.getByRole('main')).toBeAttached();
    await expect(pagina.getByText(anotacao)).toHaveCount(0);
    await soltar();
    await expect(pagina.getByText(anotacao)).toBeVisible();
    await expect(pagina).toHaveURL(`${endereco.pathname}${endereco.search}`);
    // O registro cobre a barra e tem a própria saída.
    await expect(barra(pagina)).toHaveCount(0);
    await expect(pagina.getByRole('button', { name: 'Voltar' })).toBeVisible();
  } finally {
    await soltar().catch(() => {});
  }
});

const destinosDaRecarga = [
  ['/meu-diario', 'Meu diário', 'Diário'],
  ['/meu-diario/calendario', 'Meu diário', 'Diário'],
  ['/evolucao', 'Evolução', 'Evolução'],
  ['/escolhas-e-retornos', 'Escolhas e retornos', 'Escolhas'],
  ['/mais', 'Mais', 'Mais'],
  ['/pilares', 'Pilares', 'Mais'],
  ['/leituras', 'Leituras', 'Mais'],
  ['/privacidade-e-dados', 'Privacidade e dados', 'Mais'],
  ['/novo-registro', 'Novo registro', null],
];

for (const largura of [320, 1280])
  test(`${largura} px: recarregar a página em cada destino mantém o destino`, async ({
    page: pagina,
    context: contexto,
  }) => {
    test.setTimeout(120_000);
    await prepararComUmRegistro(pagina, contexto, largura);
    for (const [caminho, titulo, itemDaBarra] of destinosDaRecarga) {
      await pagina.goto(caminho);
      await expect(
        pagina.getByRole('heading', { name: titulo, level: 1 }),
      ).toBeVisible();
      await pagina.reload();
      await expect(pagina, `recarga em ${caminho}`).toHaveURL(caminho);
      await expect(
        pagina.getByRole('heading', { name: titulo, level: 1 }),
      ).toBeVisible();
      if (largura >= 960 || itemDaBarra === null) {
        await expect(barra(pagina)).toHaveCount(0);
      } else {
        await expect(
          barra(pagina).getByRole('link', { name: itemDaBarra }),
        ).toHaveAttribute('aria-current', 'page');
      }
    }
    // O registro aberto, pelo ID na URL: em 1280 px, ao lado da lista.
    await pagina.goto('/meu-diario');
    await pagina.getByTestId('lista-do-diario').getByText(anotacao).click();
    await expect(pagina).toHaveURL(/\/registro\?id=/);
    const endereco = pagina.url();
    await pagina.reload();
    await expect(pagina).toHaveURL(endereco);
    await expect(
      pagina
        .getByTestId(largura === 1280 ? 'registro-ao-lado' : 'tela-da-area')
        .getByText(anotacao),
    ).toBeVisible();
  });
