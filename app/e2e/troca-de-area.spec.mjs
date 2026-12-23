// RD-03: a troca de área na barra inferior, no Chromium real e no build de
// produção, com o relógio simulado do Playwright: o teste avança um quadro de
// cada vez e lê onde estão as telas e a marca. Segue a linha "Troca de área na
// barra" da tabela de movimento do LEIAME: a tela inteira desliza na ordem da
// barra e a marca da área corre até o ícone, em 420 ms, com a curva `folha`
// (duracao.vista e curva.folha em src/ui/tokens.ts). Com "reduzir movimento",
// nada se desloca.
import { expect, test } from './apoio.mjs';
import {
  curvas,
  gravarQuadros,
  pausarORelogio,
  quadro,
  seguemACurva,
} from './apoio-movimento.mjs';
import { entrarPeloComecar } from './passos.mjs';

const naVista = { duracao: 420, curva: curvas.folha };
const barra = (pagina) => pagina.getByRole('navigation', { name: 'Áreas' });
const tocar = (pagina, nome) =>
  barra(pagina).getByRole('link', { name: nome }).click();
const telaSaindo = (pagina) => pagina.getByTestId('tela-saindo');

// O que está na tela neste quadro.
const medir = (pagina, destino) =>
  pagina.evaluate((nomeDoDestino) => {
    const ler = (elemento) => {
      if (!elemento) return null;
      const { transform } = getComputedStyle(elemento);
      return {
        x: new DOMMatrix(transform).e,
        transform,
        largura: elemento.offsetWidth,
      };
    };
    const barraDaTela = document.querySelector(
      '[role="navigation"][aria-label="Áreas"]',
    );
    const centro = (elemento) => {
      const caixa = elemento.getBoundingClientRect();
      return caixa.left + caixa.width / 2;
    };
    const item = [...barraDaTela.querySelectorAll('a')].find(
      (link) => link.textContent === nomeDoDestino,
    );
    const telas = [...document.querySelectorAll('[data-testid^="tela-"]')];
    return {
      entrando: ler(document.querySelector('[data-testid="tela-da-area"]')),
      saindo: ler(document.querySelector('[data-testid="tela-saindo"]')),
      marca: centro(document.querySelector('[data-testid="marca-da-area"]')),
      icone: centro(item.querySelector('svg')),
      barra: JSON.stringify(barraDaTela.getBoundingClientRect()),
      barraNaTela: telas.some((tela) => tela.contains(barraDaTela)),
    };
  }, destino);

// Toca no item e avança o relógio quadro a quadro até a troca acabar.
async function gravarTroca(pagina, destino, { comDeslize }) {
  await tocar(pagina, destino);
  if (comDeslize) await expect(telaSaindo(pagina)).toHaveCount(1);
  return gravarQuadros(pagina, () => medir(pagina, destino), 45);
}

async function prepararNoDiario(pagina) {
  await pagina.clock.install();
  await entrarPeloComecar(pagina);
  // Na primeira visita a troca espera o código da área chegar: aqui as áreas
  // já foram abertas uma vez, e o deslize começa no toque.
  for (const [nome, titulo] of [
    ['Escolhas', 'Escolhas e retornos'],
    ['Evolução', 'Evolução'],
    ['Diário', 'Meu diário'],
  ]) {
    await tocar(pagina, nome);
    await expect(
      pagina.getByRole('heading', { name: titulo, level: 1 }),
    ).toBeVisible();
    await expect(telaSaindo(pagina)).toHaveCount(0);
  }
  await pausarORelogio(pagina);
}

test.describe('troca de área com movimento', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  for (const { origem, destino, sentido } of [
    // Diário (1º) para Escolhas (3º): a nova entra pela direita.
    { origem: null, destino: 'Escolhas', sentido: 1 },
    // Escolhas (3º) para Evolução (2º): a nova entra pela esquerda.
    { origem: 'Escolhas', destino: 'Evolução', sentido: -1 },
  ])
    test(`de ${origem ?? 'Diário'} para ${destino}: as telas deslizam na ordem da barra em 420 ms, a barra fica parada e a marca corre até o ícone`, async ({
      page: pagina,
    }) => {
      await prepararNoDiario(pagina);
      if (origem) {
        await tocar(pagina, origem);
        await pagina.clock.runFor(1000);
        await expect(telaSaindo(pagina)).toHaveCount(0);
      }
      const quadros = await gravarTroca(pagina, destino, { comDeslize: true });
      const largura = quadros[0].entrando.largura;

      // Começo: a nova fora da tela, do lado do destino; a antiga no lugar.
      expect(quadros[0].entrando.x).toBeCloseTo(sentido * largura, 0);
      expect(quadros[0].saindo.x).toBeCloseTo(0, 0);

      // As duas andam juntas, a largura inteira, para o mesmo lado.
      const andando = quadros.filter(
        ({ entrando, saindo }) =>
          saindo &&
          Math.abs(entrando.x) > 0.5 &&
          Math.abs(entrando.x) < largura - 0.5,
      );
      expect(andando.length).toBeGreaterThan(10);
      for (const { entrando, saindo } of andando) {
        expect(Math.sign(entrando.x)).toBe(sentido);
        expect(entrando.x - saindo.x).toBeCloseTo(sentido * largura, 0);
      }

      // Duração e curva: 420 ms na curva `folha`, a partir de um quadro em que
      // a tela ainda estava parada.
      const parado = quadros.findLastIndex(
        ({ entrando }) => Math.abs(entrando.x) >= largura - 0.5,
      );
      const amostras = andando.map(({ tempo, entrando }) => ({
        tempo,
        progresso: 1 - Math.abs(entrando.x) / largura,
      }));
      expect(
        seguemACurva(amostras, {
          ...naVista,
          comecoMinimo: quadros[parado].tempo - quadro,
          comecoMaximo: quadros[parado + 1].tempo,
        }),
        'telas na curva folha, em 420 ms',
      ).toBe(true);

      // Fim: só a nova, no lugar e sem transform.
      const fim = quadros.at(-1);
      expect(fim.saindo).toBeNull();
      expect(fim.entrando.transform).toBe('none');

      // A barra não se move nem entra nas telas que deslizam.
      for (const { barra: caixa, barraNaTela } of quadros) {
        expect(caixa).toBe(quadros[0].barra);
        expect(barraNaTela).toBe(false);
      }

      // A marca corre do item antigo até o ícone do destino, na mesma curva.
      const inicioDaMarca = quadros[0].marca;
      const fimDaMarca = fim.marca;
      expect(fimDaMarca).toBeCloseTo(fim.icone, 0);
      expect(Math.sign(fimDaMarca - inicioDaMarca)).toBe(sentido);
      const marcaAndando = quadros.filter(
        ({ marca }) =>
          Math.abs(marca - inicioDaMarca) > 0.5 &&
          Math.abs(marca - fimDaMarca) > 0.5,
      );
      expect(marcaAndando.length).toBeGreaterThan(10);
      const ultimaParada = quadros.findLastIndex(
        ({ marca }) => Math.abs(marca - inicioDaMarca) <= 0.5,
      );
      expect(
        seguemACurva(
          marcaAndando.map(({ tempo, marca }) => ({
            tempo,
            progresso: (marca - inicioDaMarca) / (fimDaMarca - inicioDaMarca),
          })),
          {
            ...naVista,
            comecoMinimo: quadros[ultimaParada].tempo - quadro,
            comecoMaximo: quadros[ultimaParada + 1].tempo,
          },
        ),
        'marca na curva folha, em 420 ms',
      ).toBe(true);
    });
});

test.describe('troca de área com "reduzir movimento"', () => {
  test.use({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' });

  test('a área nova aparece na hora, sem transform, e a marca salta para o ícone', async ({
    page: pagina,
  }) => {
    await prepararNoDiario(pagina);
    const quadros = await gravarTroca(pagina, 'Escolhas', {
      comDeslize: false,
    });
    await expect(
      pagina.getByRole('heading', { name: 'Escolhas e retornos', level: 1 }),
    ).toBeVisible();
    const inicioDaMarca = quadros[0].marca;
    const fim = quadros.at(-1);
    expect(fim.marca).toBeCloseTo(fim.icone, 0);
    for (const { saindo, entrando, marca } of quadros) {
      expect(saindo).toBeNull();
      expect(entrando.transform).toBe('none');
      // Nunca no meio do caminho: no item antigo ou já no novo.
      expect(
        Math.abs(marca - inicioDaMarca) <= 0.5 ||
          Math.abs(marca - fim.marca) <= 0.5,
      ).toBe(true);
    }
  });
});
