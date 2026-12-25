// PU-04: endereço que não existe, no build de produção. Quem responde o
// +not-found.html com 404 é o servidor dos testes; a Vercel só faz isso com um
// 404.html na raiz do site.
import { criarAuditor, prepararAxe } from './apoio-acessibilidade.mjs';
import { expect, test } from './apoio.mjs';
import { entrarPeloComecar } from './passos.mjs';

const enderecoErrado = '/endereco-que-nao-existe/outro';

const titulo = (pagina, nome) =>
  pagina.getByRole('heading', { name: nome, level: 1 });

async function abrirEnderecoErrado(pagina) {
  const resposta = await pagina.goto(enderecoErrado);
  expect(resposta.status()).toBe(404);
  await expect(titulo(pagina, 'Página não encontrada')).toBeFocused();
}

// O navegador avisa no console que a página respondeu 404. É o único aviso.
test.afterEach(({ problemasDoConsole }) => {
  expect(problemasDoConsole).toEqual([
    expect.stringContaining('the server responded with a status of 404'),
  ]);
  problemasDoConsole.length = 0;
});

test('o botão leva a Meu diário, e o voltar não cai no endereço errado', async ({
  page: pagina,
}) => {
  await entrarPeloComecar(pagina);
  await pagina.goto('/pilares');
  await expect(titulo(pagina, 'Pilares')).toBeVisible();
  await abrirEnderecoErrado(pagina);
  await expect(pagina).toHaveTitle('Livre Arbítrio');
  // Só os três textos: nem menu, nem baterias, nem o endereço digitado.
  expect(
    (await pagina.locator('body').innerText()).split('\n').filter(Boolean),
  ).toEqual([
    'Página não encontrada',
    'Este endereço não existe no Livre Arbítrio.',
    'Ir para Meu diário',
  ]);
  await expect(pagina.getByRole('navigation')).toHaveCount(0);

  await pagina.keyboard.press('Tab');
  await expect(
    pagina.getByRole('button', { name: 'Ir para Meu diário' }),
  ).toBeFocused();
  await pagina.keyboard.press('Enter');
  await expect(pagina).toHaveURL('/meu-diario');
  await expect(titulo(pagina, 'Meu diário')).toBeFocused();
  await pagina.goBack();
  await expect(pagina).toHaveURL('/pilares');
  await expect(titulo(pagina, 'Pilares')).toBeVisible();
});

test('na primeira visita, a página aparece e o botão passa pelas boas-vindas', async ({
  page: pagina,
}) => {
  await abrirEnderecoErrado(pagina);
  await pagina.getByRole('button', { name: 'Ir para Meu diário' }).click();
  await expect(titulo(pagina, 'Boas-vindas ao Livre Arbítrio')).toBeFocused();
  await pagina.getByRole('button', { name: 'Começar' }).click();
  await expect(titulo(pagina, 'Meu diário')).toBeVisible();
  await expect(pagina).toHaveURL('/meu-diario');
});

for (const tema of ['light', 'dark'])
  for (const largura of [320, 1280])
    test.describe(`${tema}, ${largura} px`, () => {
      test.use({
        colorScheme: tema,
        viewport: { width: largura, height: 640 },
      });
      test('axe, alvos e geometria', async ({
        page: pagina,
        context: contexto,
      }) => {
        await prepararAxe(contexto);
        await abrirEnderecoErrado(pagina);
        const auditor = criarAuditor({
          pagina,
          configuracao: `${tema} ${largura}`,
          largura,
          excecoes: [],
        });
        // Sem os marcos das áreas: a página não tem o cabeçalho do computador.
        await auditor.auditar('página não encontrada', { marcos: false });
      });
    });
