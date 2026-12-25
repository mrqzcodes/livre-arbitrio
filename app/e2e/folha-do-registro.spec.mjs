// RD-06: movimento do registro, no Chromium real e no build de produção, com o
// relógio simulado do Playwright. Segue a tabela de movimento do LEIAME do
// redesenho: a folha abre em 520 ms e fecha em 360 ms, com a tela encolhendo e
// escurecendo atrás e a barra descendo; os passos deslizam a largura inteira em
// 420 ms, na direção do avanço ou da volta; as partes e o prazo abrem no lugar em
// 360 ms. Com "reduzir movimento", nada se desloca. Os cantos da folha e da tela de
// trás são arredondados no celular e retos no computador (Eli, 23/12/2026).
import { expect, test } from './apoio.mjs';
import {
  andaNaCurva,
  curvas,
  gravarQuadros,
  pausarORelogio,
} from './apoio-movimento.mjs';
import { entrarPeloComecar } from './passos.mjs';

const abrirFolha = { duracao: 520, curva: curvas.folha };
const fecharFolha = { duracao: 360, curva: curvas.folha };
const trocarDePasso = { duracao: 420, curva: curvas.folha };
const abrirNoLugar = { duracao: 360, curva: curvas.saida };
const escalaAtras = 0.9;
const opacidadeAtras = 0.55;
const raioDosCantos = 28;

const botao = (pagina, nome) =>
  pagina.getByRole('button', { name: nome, exact: true });
const folha = (pagina) => pagina.getByTestId('folha');

// O que está na tela neste quadro.
const medir = (pagina) =>
  pagina.evaluate(() => {
    const achar = (nome) => document.querySelector(`[data-testid="${nome}"]`);
    // Os dois cantos de cima, em px.
    const cantosDe = (elemento) => {
      const estilo = getComputedStyle(elemento);
      return [estilo.borderTopLeftRadius, estilo.borderTopRightRadius].map(
        parseFloat,
      );
    };
    const deslocado = (elemento) => {
      if (!elemento) return null;
      const { transform, opacity } = getComputedStyle(elemento);
      const matriz = new DOMMatrix(transform);
      return {
        // Fração da própria largura e da própria altura.
        x: matriz.e / elemento.offsetWidth,
        y: matriz.f / elemento.offsetHeight,
        transform,
        opacidade: Number(opacity),
      };
    };
    const atras = achar('tela-da-area');
    let opacidadeDeTras = 1;
    let transformDeTras = false;
    let cantosDeTras = [0, 0];
    for (let elemento = atras; elemento; elemento = elemento.parentElement) {
      const { opacity, transform } = getComputedStyle(elemento);
      opacidadeDeTras *= Number(opacity);
      transformDeTras ||= transform !== 'none';
      cantosDeTras = cantosDe(elemento).map((canto, lado) =>
        Math.max(canto, cantosDeTras[lado]),
      );
    }
    return {
      folha: deslocado(achar('folha')),
      barra: deslocado(achar('barra-inferior')),
      passo: deslocado(achar('passo')),
      passoSaindo: deslocado(achar('passo-saindo')),
      escalaDeTras: atras.getBoundingClientRect().width / atras.offsetWidth,
      opacidadeDeTras,
      transformDeTras,
      cantosDaFolha: achar('folha') && cantosDe(achar('folha')),
      cantosDeTras,
      aberto: achar('abre-no-lugar')?.offsetHeight ?? 0,
    };
  });
const gravar = (pagina, vezes = 40) =>
  gravarQuadros(pagina, () => medir(pagina), vezes);

// Em Meu diário, com o relógio parado. A folha já abriu uma vez: na primeira ela
// espera o código do registro chegar.
async function preparar(pagina) {
  await pagina.clock.install();
  await entrarPeloComecar(pagina);
  await botao(pagina, 'Novo registro').click();
  await botao(pagina, 'Fechar').click();
  await expect(folha(pagina)).toHaveCount(0);
  await pausarORelogio(pagina);
}

async function irParaMarcar(pagina) {
  await botao(pagina, 'Novo registro').click();
  await pagina.clock.runFor(1000);
  await botao(pagina, 'Continuar').click();
  await pagina.clock.runFor(1000);
  await expect(pagina.getByTestId('passo-saindo')).toHaveCount(0);
}

test.describe('com movimento', () => {
  test.use({ viewport: { width: 390, height: 800 } });

  test('a folha sobe em 520 ms e desce em 360 ms; atrás, a tela encolhe e escurece e a barra desce', async ({
    page: pagina,
  }) => {
    await preparar(pagina);
    await botao(pagina, 'Novo registro').click();
    await expect(folha(pagina)).toHaveCount(1);
    const abrindo = await gravar(pagina);
    expect(abrindo[0].folha.y).toBeCloseTo(1, 2);
    expect(abrindo[0].escalaDeTras).toBeCloseTo(1, 2);
    const encolhida = ({ escalaDeTras }) =>
      (1 - escalaDeTras) / (1 - escalaAtras);
    const escurecida = ({ opacidadeDeTras }) =>
      (1 - opacidadeDeTras) / (1 - opacidadeAtras);
    for (const [nome, progressoDe] of [
      ['folha', (doQuadro) => 1 - doQuadro.folha.y],
      ['escala da tela', encolhida],
      ['opacidade da tela', escurecida],
      ['barra', (doQuadro) => doQuadro.barra.y],
    ])
      expect(andaNaCurva(abrindo, progressoDe, abrirFolha), nome).toBe(true);
    const aberta = abrindo.at(-1);
    expect(aberta.folha.transform).toBe('none');
    expect(aberta.escalaDeTras).toBeCloseTo(escalaAtras, 2);
    expect(aberta.opacidadeDeTras).toBeCloseTo(opacidadeAtras, 2);
    expect(aberta.barra.y).toBeCloseTo(1, 2);
    expect(aberta.cantosDaFolha).toEqual([raioDosCantos, raioDosCantos]);
    expect(aberta.cantosDeTras).toEqual([raioDosCantos, raioDosCantos]);

    await botao(pagina, 'Fechar').click();
    const fechando = await gravar(pagina);
    // Sem folha, o quadro já é o do fim.
    for (const [nome, progressoDe] of [
      ['folha', (doQuadro) => doQuadro.folha?.y ?? 1],
      ['escala da tela', (doQuadro) => 1 - encolhida(doQuadro)],
      ['opacidade da tela', (doQuadro) => 1 - escurecida(doQuadro)],
      ['barra', (doQuadro) => 1 - doQuadro.barra.y],
    ])
      expect(andaNaCurva(fechando, progressoDe, fecharFolha), nome).toBe(true);
    const fechada = fechando.at(-1);
    expect(fechada.folha).toBeNull();
    expect(fechada.transformDeTras).toBe(false);
    expect(fechada.opacidadeDeTras).toBe(1);
    expect(fechada.barra.transform).toBe('none');
  });

  test('abrir e fechar não refaz nada: a área atrás e o passo que desce são os mesmos', async ({
    page: pagina,
  }) => {
    await preparar(pagina);
    const marcar = (nome) =>
      pagina.getByTestId(nome).evaluate((elemento) => {
        elemento.marcado = true;
      });
    const estaMarcado = (nome) =>
      pagina.getByTestId(nome).evaluate((elemento) => elemento.marcado);
    await marcar('tela-da-area');
    await irParaMarcar(pagina);
    expect(await estaMarcado('tela-da-area')).toBe(true);
    await marcar('passo');
    // Pelo voltar do navegador, no segundo passo.
    await pagina.goBack();
    await pagina.clock.runFor(100);
    expect(await estaMarcado('passo')).toBe(true);
    await expect(pagina.getByTestId('passo')).toContainText('Pilar e parte');
    await pagina.clock.runFor(1000);
    await expect(folha(pagina)).toHaveCount(0);
    expect(await estaMarcado('tela-da-area')).toBe(true);
  });

  for (const { nome, tocar, sentido } of [
    { nome: 'Continuar', tocar: 'Continuar', sentido: 1 },
    { nome: 'a seta de voltar', tocar: 'Voltar', sentido: -1 },
  ])
    test(`passos: com ${nome}, o antigo sai e o novo entra pela ${sentido > 0 ? 'direita' : 'esquerda'}, na largura inteira, em 420 ms`, async ({
      page: pagina,
    }) => {
      await preparar(pagina);
      if (sentido < 0) await irParaMarcar(pagina);
      else {
        await botao(pagina, 'Novo registro').click();
        await pagina.clock.runFor(1000);
      }
      await botao(pagina, tocar).click();
      await expect(pagina.getByTestId('passo-saindo')).toHaveCount(1);
      const quadros = await gravar(pagina);
      expect(quadros[0].passo.x).toBeCloseTo(sentido, 2);
      expect(quadros[0].passoSaindo.x).toBeCloseTo(0, 2);
      const juntos = quadros.filter(({ passoSaindo }) => passoSaindo);
      expect(juntos.length).toBeGreaterThan(20);
      for (const { passo, passoSaindo } of juntos)
        expect(passo.x - passoSaindo.x).toBeCloseTo(sentido, 2);
      expect(
        andaNaCurva(
          quadros,
          ({ passo }) => 1 - passo.x * sentido,
          trocarDePasso,
        ),
      ).toBe(true);
      // O que sai perde opacidade; o que entra, não.
      expect(juntos.at(-1).passoSaindo.opacidade).toBeLessThan(0.4);
      expect(quadros.every(({ passo }) => passo.opacidade === 1)).toBe(true);
      const fim = quadros.at(-1);
      expect(fim.passoSaindo).toBeNull();
      expect(fim.passo.transform).toBe('none');
    });

  test('partes do pilar e prazo abrem e fecham no lugar em 360 ms', async ({
    page: pagina,
  }) => {
    await preparar(pagina);
    await irParaMarcar(pagina);
    for (const controle of [
      botao(pagina, 'Lazer'),
      pagina.getByRole('switch', { name: 'É uma escolha' }),
    ]) {
      await controle.scrollIntoViewIfNeeded();
      await controle.click();
      const abrindo = await gravar(pagina, 30);
      const altura = abrindo.at(-1).aberto;
      expect(altura).toBeGreaterThan(40);
      expect(
        andaNaCurva(abrindo, ({ aberto }) => aberto / altura, abrirNoLugar),
      ).toBe(true);
      await controle.click();
      const fechando = await gravar(pagina, 30);
      expect(
        andaNaCurva(
          fechando,
          ({ aberto }) => 1 - aberto / altura,
          abrirNoLugar,
        ),
      ).toBe(true);
      await expect(pagina.getByTestId('abre-no-lugar')).toHaveCount(0);
    }
  });
});

test.describe('no computador', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('os cantos da folha e da tela de trás são retos na subida, parada e na descida; a tela encolhe e escurece', async ({
    page: pagina,
  }) => {
    await preparar(pagina);
    await botao(pagina, 'Novo registro').click();
    await expect(folha(pagina)).toHaveCount(1);
    const abrindo = await gravar(pagina);
    expect(abrindo[0].folha.y).toBeCloseTo(1, 2);
    expect(
      andaNaCurva(abrindo, (doQuadro) => 1 - doQuadro.folha.y, abrirFolha),
    ).toBe(true);
    const aberta = abrindo.at(-1);
    expect(aberta.folha.transform).toBe('none');
    expect(aberta.escalaDeTras).toBeCloseTo(escalaAtras, 2);
    expect(aberta.opacidadeDeTras).toBeCloseTo(opacidadeAtras, 2);

    await botao(pagina, 'Fechar').click();
    const fechando = await gravar(pagina);
    expect(
      andaNaCurva(fechando, (doQuadro) => doQuadro.folha?.y ?? 1, fecharFolha),
    ).toBe(true);
    expect(fechando.at(-1).folha).toBeNull();
    for (const { cantosDaFolha, cantosDeTras } of [...abrindo, ...fechando]) {
      expect(cantosDaFolha ?? [0, 0]).toEqual([0, 0]);
      expect(cantosDeTras).toEqual([0, 0]);
    }
  });
});

test.describe('com "reduzir movimento"', () => {
  test.use({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' });

  test('a folha, os passos, as partes e o prazo mudam na hora, sem meio do caminho', async ({
    page: pagina,
  }) => {
    await preparar(pagina);
    const nasPontas = (valor, inicio, fim) =>
      Math.abs(valor - inicio) < 0.001 || Math.abs(valor - fim) < 0.001;
    const conferir = (quadros) => {
      for (const doQuadro of quadros) {
        expect(doQuadro.passoSaindo).toBeNull();
        expect(nasPontas(doQuadro.folha?.y ?? 1, 0, 1)).toBe(true);
        expect(nasPontas(doQuadro.barra.y, 0, 1)).toBe(true);
        expect(nasPontas(doQuadro.escalaDeTras, 1, escalaAtras)).toBe(true);
        if (doQuadro.passo) expect(doQuadro.passo.transform).toBe('none');
      }
      // Dois quadros bastam para tudo estar no lugar.
      return quadros[2];
    };

    await botao(pagina, 'Novo registro').click();
    expect(conferir(await gravar(pagina, 10)).folha.transform).toBe('none');
    await botao(pagina, 'Continuar').click();
    conferir(await gravar(pagina, 10));

    for (const controle of [
      botao(pagina, 'Lazer'),
      pagina.getByRole('switch', { name: 'É uma escolha' }),
    ]) {
      await controle.scrollIntoViewIfNeeded();
      await controle.click();
      const quadros = await gravar(pagina, 10);
      conferir(quadros);
      const altura = quadros.at(-1).aberto;
      expect(altura).toBeGreaterThan(40);
      for (const { aberto } of quadros) expect([0, altura]).toContain(aberto);
      expect(quadros[2].aberto).toBe(altura);
      await controle.click();
      await pagina.clock.runFor(48);
      await expect(pagina.getByTestId('abre-no-lugar')).toHaveCount(0);
    }

    await botao(pagina, 'Voltar').click();
    conferir(await gravar(pagina, 10));
    await botao(pagina, 'Fechar').click();
    const fechada = conferir(await gravar(pagina, 10));
    expect(fechada.folha).toBeNull();
    // A tela e a barra voltam ao lugar: nada do que as escondia fica nelas.
    expect(fechada.transformDeTras).toBe(false);
    expect(fechada.opacidadeDeTras).toBe(1);
    expect(fechada.barra.transform).toBe('none');
  });

  test('no computador, a tela também volta ao tamanho e à cor dela ao fechar', async ({
    page: pagina,
  }) => {
    await pagina.setViewportSize({ width: 1280, height: 800 });
    await preparar(pagina);
    await botao(pagina, 'Novo registro').click();
    await gravar(pagina, 10);
    await botao(pagina, 'Fechar').click();
    const fechada = (await gravar(pagina, 10)).at(-1);
    expect(fechada.folha).toBeNull();
    expect(fechada.transformDeTras).toBe(false);
    expect(fechada.opacidadeDeTras).toBe(1);
  });
});
