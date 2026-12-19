// VF-22: no celular, tocar num destino antes de as baterias carregarem abre
// esse destino. Com a leitura travada, a área nova ainda não existe para o
// leitor de tela nem para o Tab; solta, ela entra junto com a faixa.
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

const tocarEmNovoRegistro = (pagina) =>
  pagina.getByRole('button', { name: 'Novo registro' }).tap();

const tocarNoMenu = (nome) => async (pagina) => {
  await pagina.getByRole('button', { name: 'Abrir menu' }).tap();
  await pagina
    .getByRole('navigation', { name: 'Menu' })
    .getByRole('link', { name: nome })
    .tap();
};

// `semEspera`: telas que não têm a faixa e aparecem com a leitura travada.
// `focoNoTitulo` falso: ao fechar, o menu devolve o foco ao seu botão, e só as
// telas que pedem o foco o levam ao título.
const casos = [
  {
    largura: 320,
    origem: '/meu-diario',
    nome: 'Novo registro',
    destino: '/novo-registro',
    tocar: tocarEmNovoRegistro,
    focoNoTitulo: true,
  },
  {
    largura: 390,
    origem: '/meu-diario',
    nome: 'Novo registro',
    destino: '/novo-registro',
    tocar: tocarEmNovoRegistro,
    focoNoTitulo: true,
  },
  {
    origem: '/meu-diario',
    nome: 'Escolhas e retornos',
    destino: '/escolhas-e-retornos',
  },
  { origem: '/meu-diario', nome: 'Leituras', destino: '/leituras' },
  { origem: '/meu-diario', nome: 'Pilares', destino: '/pilares' },
  {
    origem: '/meu-diario',
    nome: 'Privacidade e dados',
    destino: '/privacidade-e-dados',
    focoNoTitulo: true,
  },
  {
    origem: '/meu-diario',
    nome: 'Modo vitrine',
    destino: '/modo-vitrine',
    semEspera: true,
    focoNoTitulo: true,
  },
  { origem: '/pilares', nome: 'Leituras', destino: '/leituras' },
  {
    origem: '/pilares',
    nome: 'Meu diário',
    destino: '/meu-diario',
    semEspera: true,
  },
];

for (const {
  largura = 320,
  origem,
  nome,
  destino,
  tocar = tocarNoMenu(nome),
  semEspera = false,
  focoNoTitulo = false,
} of casos) {
  test(`${largura} px, de ${origem}: o toque imediato em ${nome} abre ${destino}`, async ({
    page: pagina,
    context: contexto,
  }) => {
    await pagina.setViewportSize({ width: largura, height: 800 });
    await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
    await entrarPeloComecar(pagina);
    await guardarRegistro(pagina, {
      texto: 'Caminhei no intervalo do trabalho.',
      pilar: 'Lazer',
      parte: 'Descanso',
      emocao: 'Calma',
    });

    const soltar = await segurarALeitura(pagina);
    await pagina.goto(origem);
    const titulo = pagina.getByRole('heading', { name: nome, level: 1 });
    const principal = pagina.getByRole('main');
    const { leve } = baterias(pagina);

    try {
      await tocar(pagina);
      await expect(pagina).toHaveURL(destino);
      await expect(leve).toHaveCount(0);
      if (semEspera) {
        await expect(titulo).toBeVisible();
      } else {
        await expect(principal.getByRole('heading')).toHaveCount(0);
        await expect(
          principal
            .locator('a, button, input, textarea, [tabindex]')
            .filter({ visible: true }),
        ).toHaveCount(0);
      }

      await soltar();
      await expect(leve).toBeVisible();
      await expect(titulo).toBeVisible();
      await expect(pagina).toHaveURL(destino);
      if (focoNoTitulo) await expect(titulo).toBeFocused();
    } finally {
      // Solta a leitura mesmo se o teste falhar, para a transação não ficar
      // presa até o fim do contexto.
      await soltar().catch(() => {});
    }
  });
}
