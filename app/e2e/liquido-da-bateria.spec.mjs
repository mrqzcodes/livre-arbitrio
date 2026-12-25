// RD-08 (#284): com "reduzir movimento" o líquido acompanha a parte baixa da onda,
// sem faixa reta acima dela, em cada tamanho da bateria. A prova é nos pixels do
// Chromium real, com a onda parada no começo do desenho.
import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  importarFicticios,
} from './passos.mjs';

// Quatro pixels por ponto: a onda do topo tem só 7 px de altura.
test.use({ ...fusoDosTestes, deviceScaleFactor: 4, reducedMotion: 'reduce' });

const instante = '2026-12-16T12:00:00-03:00';

// De cada onda na tela: a cor do interior, a do líquido e a da coluna em que a
// onda é mais baixa, na altura média dela.
async function lerOndas(pagina) {
  const imagem = (await pagina.screenshot()).toString('base64');
  return pagina.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (letra) => letra.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes]));
    const tela = new OffscreenCanvas(bitmap.width, bitmap.height);
    const pincel = tela.getContext('2d', { willReadFrequently: true });
    pincel.drawImage(bitmap, 0, 0);
    const cor = (coluna, linha) => [
      ...pincel.getImageData(
        Math.round(coluna * devicePixelRatio),
        Math.round(linha * devicePixelRatio),
        1,
        1,
      ).data,
    ];
    return [...document.querySelectorAll('[data-testid="onda"]')]
      .map((onda) => {
        const { top: alto, height: altura } = onda.getBoundingClientRect();
        const { left: esquerda, width: largura } =
          onda.parentElement.getBoundingClientRect();
        const corpo = onda.parentElement
          .querySelector('[data-testid="corpo-do-liquido"]')
          .getBoundingClientRect();
        // No desenho de 48 por 8, a parte mais baixa está em x 18, y 6; a mais
        // alta, em x 6, y 2.
        const maisBaixa = esquerda + (18 / 48) * 2 * largura;
        const maisAlta = esquerda + (6 / 48) * 2 * largura;
        const media = alto + altura / 2;
        return {
          altura,
          visivel: alto > 0 && corpo.bottom < innerHeight && largura > 0,
          interior: cor(maisBaixa, alto - altura / 4),
          liquido: cor(maisBaixa, alto + 1.5 * altura),
          naParteBaixa: cor(maisBaixa, media),
          naParteAlta: cor(maisAlta, media),
          // A cor cheia começa abaixo da linha da onda.
          comecoDaCor: (corpo.top - alto) / altura,
        };
      })
      .filter(({ visivel }) => visivel);
  }, imagem);
}

const telas = [
  { nome: 'Meu diário', rota: '/meu-diario', largura: 390 },
  { nome: 'Meu diário', rota: '/meu-diario', largura: 1280 },
  {
    nome: 'dia do Calendário',
    rota: '/meu-diario/calendario',
    largura: 390,
    antes: async (pagina) => {
      await pagina
        .getByRole('button', { name: /^\d+ de dezembro: Leve [2-8]\d%/ })
        .first()
        .click();
      await expect(
        pagina.getByRole('heading', { name: 'Peso do dia' }),
      ).toBeVisible();
      await pagina
        .getByRole('heading', { name: 'Peso do dia' })
        .evaluate((elemento) => elemento.scrollIntoView({ block: 'center' }));
    },
  },
  { nome: 'Modo vitrine', rota: '/modo-vitrine', largura: 320 },
  { nome: 'Modo vitrine', rota: '/modo-vitrine', largura: 1280 },
];

for (const tema of ['light', 'dark'])
  test(`tema ${tema}: o líquido termina na linha da onda, também na parte baixa dela`, async ({
    page: pagina,
    context: contexto,
  }) => {
    test.setTimeout(90_000);
    await pagina.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
    await fixarDataEHora(contexto, instante);
    await entrarPeloComecar(pagina);
    await importarFicticios(pagina);
    for (const { nome, rota, largura, antes } of telas) {
      await pagina.setViewportSize({ width: largura, height: 800 });
      await pagina.goto(rota);
      await expect(pagina.getByTestId('onda').first()).toBeVisible();
      await antes?.(pagina);
      const ondas = await lerOndas(pagina);
      // Na faixa compacta a onda tem 2 px: os pixels não dizem nada.
      const comPixels = ondas.filter(({ altura }) => altura >= 4);
      expect(comPixels.length, `${nome}, ${largura} px`).toBeGreaterThanOrEqual(
        2,
      );
      for (const {
        interior,
        liquido,
        naParteBaixa,
        naParteAlta,
      } of comPixels) {
        expect(interior).not.toEqual(liquido);
        expect(naParteBaixa, `${nome}, ${largura} px`).toEqual(interior);
        expect(naParteAlta, `${nome}, ${largura} px`).toEqual(liquido);
      }
    }
    // Faixa compacta do computador, no título de Pilares.
    await pagina.setViewportSize({ width: 1280, height: 800 });
    await pagina.goto('/pilares');
    await expect(pagina.getByTestId('onda').first()).toBeVisible();
    const daFaixa = await lerOndas(pagina);
    expect(daFaixa).toHaveLength(2);
    for (const { altura, comecoDaCor } of daFaixa) {
      expect(altura).toBe(2);
      expect(comecoDaCor).toBeGreaterThanOrEqual(1);
    }
  });
