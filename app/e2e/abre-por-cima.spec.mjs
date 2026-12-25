// RD-08 (#284): Pilares e Modo vitrine abrem por cima da tela em que a pessoa
// estava, no Chromium real e no build de produção, com o relógio simulado. Linha
// "Abrir um registro, Pilares e Modo vitrine" da tabela de movimento do LEIAME: a
// tela entra da direita e a anterior recua (28% da largura e metade da opacidade,
// no protótipo), 460 ms para abrir e 320 ms para voltar, na curva `folha`.
import { expect, test } from './apoio.mjs';
import {
  andaNaCurva,
  andarAte,
  curvas,
  gravarQuadros,
  pausarORelogio,
} from './apoio-movimento.mjs';
import { entrarPeloComecar } from './passos.mjs';

const camadas = {
  Pilares: { atual: 'tela-da-area', saindo: 'tela-saindo' },
  'Modo vitrine': { atual: 'janela', saindo: 'janela-saindo' },
};
const titulo = (pagina, nome) =>
  pagina.getByRole('heading', { name: nome, level: 1 });

// O app foca o título alguns quadros depois de trocar a tela.
const esperarOFocoNoTitulo = (pagina, nome) =>
  andarAte(pagina, () =>
    expect(titulo(pagina, nome)).toBeFocused({ timeout: 50 }),
  );

const medir = (pagina, nomes) =>
  pagina.evaluate(({ atual, saindo }) => {
    const ler = (id) => {
      const elemento = document.querySelector(`[data-testid="${id}"]`);
      if (!elemento) return null;
      const { transform, opacity } = getComputedStyle(elemento);
      return {
        parteDeslocada: new DOMMatrix(transform).e / elemento.offsetWidth,
        opacidade: Number(opacity),
        transform,
        inerte: elemento.inert,
      };
    };
    return { entrando: ler(atual), saindo: ler(saindo) };
  }, nomes);

// Da tela de trás (Mais, no celular; Pilares, no computador) para a que abre.
const casos = [
  { largura: 390, origem: '/mais', de: 'Mais', para: 'Pilares' },
  { largura: 390, origem: '/mais', de: 'Mais', para: 'Modo vitrine' },
  { largura: 1280, origem: '/pilares', de: 'Pilares', para: 'Modo vitrine' },
];

const abrir = (pagina, para) =>
  pagina.getByRole('link', { name: para, exact: true }).click();
// O roteador dá ao histórico do navegador 100 ms do relógio do app: o endereço muda
// antes de o teste andar o relógio.
const voltar = async (pagina, para, origem) => {
  if (para === 'Modo vitrine') await pagina.keyboard.press('Escape');
  else await pagina.goBack({ waitUntil: 'commit' });
  await expect(pagina).toHaveURL(new RegExp(`${origem}$`));
};

for (const { largura, origem, de, para } of casos) {
  const nomes = camadas[para];
  const preparar = async (pagina) => {
    await pagina.setViewportSize({ width: largura, height: 800 });
    await entrarPeloComecar(pagina);
    await pagina.goto(origem);
    await expect(titulo(pagina, de)).toBeVisible();
    // Na primeira visita a troca espera o código da tela chegar: aqui ela já foi
    // aberta uma vez.
    await abrir(pagina, para);
    await expect(titulo(pagina, para)).toBeAttached();
    await voltar(pagina, para, origem);
    await expect(titulo(pagina, de)).toBeVisible();
    await expect(pagina.getByTestId(nomes.saindo)).toHaveCount(0);
  };

  test.describe(`${para}, ${largura} px`, () => {
    test('entra da direita em 460 ms enquanto a anterior recua, e volta em 320 ms', async ({
      page: pagina,
    }) => {
      await pagina.clock.install();
      await preparar(pagina);
      await pausarORelogio(pagina);

      await abrir(pagina, para);
      await expect(pagina.getByTestId(nomes.saindo)).toHaveCount(1);
      const abrindo = await gravarQuadros(
        pagina,
        () => medir(pagina, nomes),
        40,
      );
      expect(abrindo[0].entrando.parteDeslocada).toBeCloseTo(1, 2);
      expect(
        andaNaCurva(abrindo, ({ entrando }) => 1 - entrando.parteDeslocada, {
          duracao: 460,
          curva: curvas.folha,
        }),
        'abre em 460 ms, na curva folha',
      ).toBe(true);
      for (const { entrando, saindo } of abrindo) {
        if (!saindo) continue;
        expect(saindo.parteDeslocada).toBeCloseTo(
          -0.28 * (1 - entrando.parteDeslocada),
          2,
        );
        expect(saindo.opacidade).toBeCloseTo(
          1 - 0.5 * (1 - entrando.parteDeslocada),
          2,
        );
        expect(saindo.inerte).toBe(true);
        expect(entrando.opacidade).toBe(1);
      }
      expect(abrindo.at(-1).saindo).toBeNull();
      expect(abrindo.at(-1).entrando.transform).toBe('none');
      await esperarOFocoNoTitulo(pagina, para);

      await voltar(pagina, para, origem);
      await expect(pagina.getByTestId(nomes.saindo)).toHaveCount(1);
      const voltando = await gravarQuadros(
        pagina,
        () => medir(pagina, nomes),
        40,
      );
      expect(voltando[0].entrando.parteDeslocada).toBeCloseTo(-0.28, 2);
      expect(voltando[0].entrando.opacidade).toBeCloseTo(0.5, 2);
      expect(
        andaNaCurva(
          voltando,
          ({ entrando }) => 1 + entrando.parteDeslocada / 0.28,
          {
            duracao: 320,
            curva: curvas.folha,
          },
        ),
        'volta em 320 ms, na curva folha',
      ).toBe(true);
      for (const { entrando, saindo } of voltando)
        if (saindo)
          expect(saindo.parteDeslocada).toBeCloseTo(
            1 + entrando.parteDeslocada / 0.28,
            2,
          );
      const fim = voltando.at(-1);
      expect(fim.saindo).toBeNull();
      expect(fim.entrando).toMatchObject({ transform: 'none', opacidade: 1 });
      await esperarOFocoNoTitulo(pagina, de);
    });

    test('"reduzir movimento" ligado e desligado com o app aberto: troca na hora, e depois volta a deslizar', async ({
      page: pagina,
    }) => {
      await pagina.clock.install();
      await preparar(pagina);
      await pagina.emulateMedia({ reducedMotion: 'reduce' });
      await pausarORelogio(pagina);
      const naHora = async (chegada) => {
        const quadros = await gravarQuadros(
          pagina,
          () => medir(pagina, nomes),
          5,
        );
        for (const { entrando, saindo } of quadros) {
          expect(saindo).toBeNull();
          expect(entrando).toMatchObject({ transform: 'none', opacidade: 1 });
        }
        await esperarOFocoNoTitulo(pagina, chegada);
      };
      await abrir(pagina, para);
      await expect(titulo(pagina, para)).toBeAttached();
      await naHora(para);
      await voltar(pagina, para, origem);
      // A tela pode trocar depois do endereço: espera a de cima sair.
      await expect(titulo(pagina, para)).toHaveCount(0);
      await naHora(de);

      await pagina.emulateMedia({ reducedMotion: 'no-preference' });
      await abrir(pagina, para);
      await expect(pagina.getByTestId(nomes.saindo)).toHaveCount(1);
      // Ligada no meio do caminho: a tela assenta na hora.
      await andarAte(pagina, async () => {
        const { entrando } = await medir(pagina, nomes);
        expect(entrando.parteDeslocada).toBeLessThan(0.95);
      });
      expect(
        (await medir(pagina, nomes)).entrando.parteDeslocada,
      ).toBeGreaterThan(0.05);
      await pagina.emulateMedia({ reducedMotion: 'reduce' });
      await andarAte(pagina, async () => {
        expect(await medir(pagina, nomes)).toMatchObject({
          saindo: null,
          entrando: { transform: 'none' },
        });
      });
    });
  });
}
