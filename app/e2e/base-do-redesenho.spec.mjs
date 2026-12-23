// RD-02: áreas seguras, realce de toque, duas vozes de fonte e estados de toque
// no Chromium real, com a CSP publicada (o apoio reprova qualquer violação).
import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
  preencherRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

const anotacao = 'Caminhei no intervalo do trabalho.';
const escolha = {
  texto: anotacao,
  pilar: 'Lazer',
  parte: 'Descanso',
  emocao: 'Calma',
  prazo: '7 dias',
};

// Recorte da câmera e barra de gestos, como num celular com o app instalado.
const simularRecorte = async (pagina, insets) =>
  (await pagina.context().newCDPSession(pagina)).send(
    'Emulation.setSafeAreaInsetsOverride',
    { insets },
  );

// Controles com alguma parte visível fora da área segura. O que rola conta só
// até onde o contêiner o mostra.
const foraDaAreaSegura = (pagina, insets) =>
  pagina.evaluate((bordas) => {
    const fora = [];
    for (const controle of document.querySelectorAll(
      'a[href], button, input, textarea, [role="checkbox"], [role="radio"], [role="switch"], [role="link"]',
    )) {
      // Atrás da folha do registro nada responde: a barra desce para fora.
      if (controle.closest('[inert]')) continue;
      const visivel = controle.getBoundingClientRect().toJSON();
      for (let pai = controle.parentElement; pai; pai = pai.parentElement) {
        if (getComputedStyle(pai).overflowY === 'visible') continue;
        const caixa = pai.getBoundingClientRect();
        visivel.top = Math.max(visivel.top, caixa.top);
        visivel.bottom = Math.min(visivel.bottom, caixa.bottom);
        visivel.left = Math.max(visivel.left, caixa.left);
        visivel.right = Math.min(visivel.right, caixa.right);
      }
      if (visivel.bottom <= visivel.top || visivel.right <= visivel.left)
        continue;
      if (
        visivel.top < bordas.top ||
        visivel.left < bordas.left ||
        visivel.bottom > innerHeight - bordas.bottom ||
        visivel.right > innerWidth - bordas.right
      )
        fora.push(controle.getAttribute('aria-label') ?? controle.textContent);
    }
    return fora;
  }, insets);

for (const { nome, janela, insets } of [
  {
    nome: 'celular em pé',
    janela: { width: 390, height: 844 },
    insets: { top: 59, bottom: 34, left: 0, right: 0 },
  },
  {
    nome: 'celular deitado',
    janela: { width: 844, height: 390 },
    insets: { top: 0, bottom: 21, left: 59, right: 59 },
  },
  {
    nome: 'duas colunas',
    janela: { width: 1280, height: 800 },
    insets: { top: 24, bottom: 20, left: 30, right: 30 },
  },
]) {
  test(`${nome}: nenhum controle fica sob o recorte nem sob a barra de gestos`, async ({
    page: pagina,
  }) => {
    await pagina.setViewportSize(janela);
    await simularRecorte(pagina, insets);
    const conferir = async (tela) =>
      expect
        .poll(() => foraDaAreaSegura(pagina, insets), { message: tela })
        .toEqual([]);
    await pagina.goto('/');
    await expect(pagina.locator('meta[name="viewport"]')).toHaveAttribute(
      'content',
      /viewport-fit=cover/,
    );
    const comecar = pagina.getByRole('button', { name: 'Começar' });
    await expect(comecar).toBeVisible();
    await conferir('boas-vindas');
    // Controle: a medida enxerga quem está fora.
    await pagina.evaluate(() => {
      const intruso = document.body.appendChild(
        document.createElement('button'),
      );
      intruso.id = 'intruso';
      intruso.textContent = 'intruso';
      intruso.style.position = 'fixed';
      intruso.style.bottom = '0';
      intruso.style.left = '0';
    });
    expect(await foraDaAreaSegura(pagina, insets)).toContain('intruso');
    await pagina.evaluate(() => document.getElementById('intruso').remove());

    await comecar.click();
    await expect(
      pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
    ).toBeVisible();
    await conferir('Meu diário');
    if (janela.width < 960) {
      const barra = pagina.getByRole('navigation', { name: 'Áreas' });
      await barra.getByRole('link', { name: 'Mais' }).click();
      await expect(
        pagina.getByRole('heading', { name: 'Mais', level: 1 }),
      ).toBeVisible();
      await conferir('Mais');
      await barra.getByRole('link', { name: 'Diário' }).click();
      await expect(
        pagina.getByRole('heading', { name: 'Meu diário', level: 1 }),
      ).toBeVisible();
    }
    await pagina.getByRole('button', { name: 'Novo registro' }).click();
    await expect(pagina.getByRole('button', { name: 'Fechar' })).toBeVisible();
    await conferir('Novo registro');
    await pagina.getByRole('button', { name: 'Continuar' }).click();
    await expect(
      pagina.getByRole('button', { name: 'Revisar registro' }),
    ).toBeVisible();
    await conferir('passo Marcar');
    await pagina.goto('/modo-vitrine');
    await expect(
      pagina.getByRole('button', { name: 'Sair do modo vitrine' }),
    ).toBeVisible();
    await conferir('modo vitrine');
    // O fundo cobre a janela inteira, por trás do recorte.
    expect(
      await pagina.getByRole('main').evaluate((principal) => {
        const caixa = principal.getBoundingClientRect();
        return [caixa.top, caixa.left, caixa.right, caixa.bottom];
      }),
    ).toEqual([0, 0, janela.width, janela.height]);
  });
}

test('serifa só nos títulos, no que a pessoa escreve e nos números grandes', async ({
  page: pagina,
  context: contexto,
}) => {
  test.setTimeout(90_000);
  await pagina.setViewportSize({ width: 390, height: 844 });
  await fixarDataEHora(contexto, '2026-12-01T12:00:00-03:00');

  // Textos da tela, separados pela fonte; os títulos à parte.
  const conferir = async (tela, comSerifa = []) => {
    // Os registros chegam do banco depois do título da tela.
    for (const padrao of comSerifa)
      await expect(
        pagina.getByText(padrao).filter({ visible: true }).first(),
      ).toBeVisible();
    const lidos = await pagina.evaluate(() => {
      const textos = { titulosSemSerifa: [], serifadosForaDeTitulo: [] };
      const andar = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
      );
      for (let no = andar.nextNode(); no; no = andar.nextNode()) {
        const texto = no.textContent.trim();
        const pai = no.parentElement;
        if (!texto || pai.closest('script, style, noscript')) continue;
        const serifado =
          getComputedStyle(pai).fontFamily.startsWith('"Source Serif 4"');
        const titulo = Boolean(pai.closest('h1, h2, h3, [role="heading"]'));
        // Na margem da lista, o dia da semana fica dentro do título do dia, mas
        // sem serifa, como no protótipo do redesenho.
        const diaDaSemana = /^(dom|seg|ter|qua|qui|sex|sáb)$/.test(texto);
        if (titulo && !serifado && !diaDaSemana)
          textos.titulosSemSerifa.push(texto);
        if (!titulo && serifado) textos.serifadosForaDeTitulo.push(texto);
      }
      return textos;
    });
    expect.soft(lidos.titulosSemSerifa, `${tela}: títulos`).toEqual([]);
    expect
      .soft(
        [...new Set(lidos.serifadosForaDeTitulo)].filter(
          (texto) => !comSerifa.some((padrao) => padrao.test(texto)),
        ),
        `${tela}: interface com serifa`,
      )
      .toEqual([]);
    for (const padrao of comSerifa)
      expect
        .soft(
          lidos.serifadosForaDeTitulo.some((texto) => padrao.test(texto)),
          `${tela}: falta serifa em ${padrao}`,
        )
        .toBe(true);
  };
  const daPessoa = /^“?Caminhei no intervalo do trabalho\.”?$/;
  // O número grande do topo do diário e o rótulo das baterias do dia.
  const doTopo = /^(\d+%|—)$/;
  const daBateria = /^(Leve|Pesado) (\d+%|—)$/;
  const diaDaMargem = /^\d{1,2}$/;

  await pagina.goto('/');
  await expect(pagina.getByRole('button', { name: 'Começar' })).toBeVisible();
  await conferir('boas-vindas', [
    /^(Registros|Baterias|Escolhas e retornos|Neste aparelho)$/,
  ]);
  await entrarPeloComecar(pagina);
  await conferir('Meu diário vazio', [doTopo]);

  await preencherRegistro(pagina, escolha);
  // O diário continua montado atrás da folha, com as baterias.
  await conferir('revisão', [daPessoa, doTopo]);
  await pagina.goto('/meu-diario');
  await guardarRegistro(pagina, escolha);
  await guardarRegistro(pagina, {
    ...escolha,
    texto: '',
    emocao: 'Raiva',
    prazo: undefined,
  });
  await pagina.goto('/meu-diario/linha-do-tempo');
  await expect(pagina.getByText(anotacao)).toBeVisible();
  await conferir('lista', [daPessoa, doTopo, diaDaMargem]);
  await pagina.goto('/meu-diario/calendario');
  // Exato: a data do cabeçalho também contém "dezembro de 2026".
  await expect(
    pagina.getByText('Dezembro de 2026', { exact: true }),
  ).toBeVisible();
  await conferir('calendário', [daPessoa, doTopo, daBateria, diaDaMargem]);
  await pagina.goto('/escolhas-e-retornos');
  const ligacao = pagina.getByRole('link', { name: /Retorno em/ });
  await expect(ligacao).toBeVisible();
  await conferir('escolhas e retornos', [daPessoa]);
  await ligacao.click();
  await expect(
    pagina.getByRole('button', { name: 'Apagar registro' }),
  ).toBeVisible();
  await conferir('registro aberto', [daPessoa]);
  for (const rota of [
    '/pilares',
    '/leituras',
    '/privacidade-e-dados',
    '/privacidade-e-dados/exportar',
    '/privacidade-e-dados/importar',
    '/privacidade-e-dados/instalar',
    '/privacidade-e-dados/apagar',
  ]) {
    await pagina.goto(rota);
    await expect(
      pagina.getByRole('heading', { level: 1 }).first(),
    ).toBeVisible();
    await conferir(rota);
  }
});

const escalaDe = (controle) =>
  controle.evaluate(
    (elemento) =>
      Math.round(new DOMMatrix(getComputedStyle(elemento).transform).a * 100) /
      100,
  );

test('o botão encolhe ao toque, e para de encolher quando "reduzir movimento" liga com o app aberto', async ({
  page: pagina,
}) => {
  await entrarPeloComecar(pagina);
  const botao = pagina.getByRole('button', { name: 'Novo registro' });
  // Sem o realce de toque do navegador.
  await expect(botao).toHaveCSS(
    '-webkit-tap-highlight-color',
    'rgba(0, 0, 0, 0)',
  );
  await botao.hover();
  await pagina.mouse.down();
  await expect.poll(() => escalaDe(botao)).toBe(0.94);
  // Solta fora do botão: volta ao tamanho e não abre o Novo registro.
  await pagina.mouse.move(0, 0);
  await pagina.mouse.up();
  await expect.poll(() => escalaDe(botao)).toBe(1);

  await pagina.emulateMedia({ reducedMotion: 'reduce' });
  await botao.hover();
  await pagina.mouse.down();
  await expect(botao).toHaveCSS('opacity', '0.8');
  expect(await escalaDe(botao)).toBe(1);
  await pagina.mouse.move(0, 0);
  await pagina.mouse.up();
});

test('mouse por cima sublinha o registro na lista; a seta troca o período da Evolução', async ({
  page: pagina,
}) => {
  await entrarPeloComecar(pagina);
  await guardarRegistro(pagina, escolha);
  await pagina.goto('/meu-diario/linha-do-tempo');
  const texto = pagina.getByText(anotacao);
  await expect(texto).toHaveCSS('text-decoration-line', 'none');
  await texto.hover();
  await expect(texto).toHaveCSS('text-decoration-line', 'underline');
  await expect(texto).toHaveCSS('text-underline-offset', '4px');

  await pagina.goto('/evolucao');
  const semana = pagina.getByRole('radio', { name: 'Semana' });
  const mes = pagina.getByRole('radio', { name: 'Mês' });
  await semana.focus();
  await pagina.keyboard.press('ArrowRight');
  await expect(mes).toBeFocused();
  await expect(mes).toBeChecked();
  await expect(semana).not.toBeChecked();
});

test('o link "exporte o diário", no meio da frase, usa o anel do app', async ({
  page: pagina,
}) => {
  await entrarPeloComecar(pagina);
  await pagina.goto('/privacidade-e-dados/apagar');
  const link = pagina.getByRole('link', { name: 'exporte o diário' });
  await link.focus();
  // Focado por código não conta como teclado: sai e volta pelo Tab.
  await pagina.keyboard.press('Tab');
  await pagina.keyboard.press('Shift+Tab');
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS('outline', /^2px solid/);
  await expect(link).toHaveCSS('outline-offset', '2px');
});

// O rótulo fica inteiro dentro da pílula, numa linha só, ao lado do sinal.
const conferirSinalERotulo = async (opcao) => {
  const { caixa, sinal, linhas } = await opcao.evaluate((elemento) => {
    const limites = ({ left, right }) => ({ left, right });
    const trecho = document.createRange();
    trecho.selectNodeContents(elemento.lastElementChild);
    return {
      caixa: limites(elemento.getBoundingClientRect()),
      sinal: limites(elemento.querySelector('svg').getBoundingClientRect()),
      linhas: [...trecho.getClientRects()].map(limites),
    };
  });
  expect(sinal.right - sinal.left).toBeGreaterThanOrEqual(15);
  expect(sinal.left).toBeGreaterThan(caixa.left);
  expect(linhas).toHaveLength(1);
  expect(linhas[0].left).toBeGreaterThan(sinal.right);
  expect(linhas[0].right).toBeLessThan(caixa.right);
};

// Registro, passo Escrever (RD-06): a anotação ocupa a folha, e os três passos e o
// "Descartar" cabem numa linha, com o espaço do protótipo; em 320 px, com menos.
const conferirPassoEscrever = async (pagina, espacoEntrePassos) => {
  await pagina.getByRole('textbox').fill(anotacao);
  await expect(pagina.getByRole('button', { name: 'Descartar' })).toBeVisible();
  const medidas = await pagina.getByTestId('folha').evaluate((folha) => {
    const passos = folha.querySelector('[aria-current="step"]').parentElement
      .parentElement;
    return {
      parteDaFolha:
        folha.querySelector('textarea').offsetHeight / folha.offsetHeight,
      linhas: new Set([...passos.children].map((passo) => passo.offsetTop))
        .size,
      espaco: getComputedStyle(passos).columnGap,
    };
  });
  expect(medidas.parteDaFolha).toBeGreaterThan(0.6);
  expect(medidas.linhas).toBe(1);
  expect(medidas.espaco).toBe(`${espacoEntrePassos}px`);
};

for (const [largura, espacoEntrePassos] of [
  [320, 4],
  [390, 6],
  [1280, 6],
])
  test(`a ${largura} px, a anotação ocupa a folha, e o segmento marcado mostra o sinal inteiro e o rótulo numa linha`, async ({
    page: pagina,
  }) => {
    await pagina.setViewportSize({ width: largura, height: 844 });
    await entrarPeloComecar(pagina);
    await guardarRegistro(pagina, escolha);
    await pagina.goto('/evolucao');
    await conferirSinalERotulo(pagina.getByRole('radio', { name: 'Semana' }));

    await pagina.goto('/meu-diario');
    await pagina.getByRole('button', { name: 'Novo registro' }).click();
    await conferirPassoEscrever(pagina, espacoEntrePassos);
    await pagina.getByRole('button', { name: 'Continuar' }).click();
    await pagina.getByRole('button', { name: 'Calma', exact: true }).click();
    await pagina.getByRole('switch', { name: 'É uma escolha' }).click();
    for (const opcao of [
      pagina.getByRole('button', { name: 'Média' }),
      pagina.getByRole('radio', { name: '3 meses' }),
    ]) {
      await expect(opcao.locator('svg')).toHaveCount(0);
      await opcao.click();
      await conferirSinalERotulo(opcao);
    }
  });

// Com cores forçadas o navegador troca todo fundo pelo do sistema: sem cuidado,
// a opção marcada fica igual às outras.
test('alto contraste do sistema: opção, emoção e interruptor marcados se distinguem à vista', async ({
  page: pagina,
}) => {
  const fundoDe = (controle) =>
    controle.evaluate((elemento) => getComputedStyle(elemento).backgroundColor);
  const corDoTextoDe = (controle) =>
    controle.evaluate(
      (elemento) => getComputedStyle(elemento.lastElementChild).color,
    );
  await entrarPeloComecar(pagina);
  await pagina.emulateMedia({ forcedColors: 'active' });
  await pagina.getByRole('button', { name: 'Novo registro' }).click();

  // A caixa da parte fica sobre a linha marcada: o visto e a borda dela precisam
  // contrastar com o fundo da linha, e a caixa não pode trazer cor do app.
  await pagina.getByRole('button', { name: 'Continuar' }).click();
  await pagina.getByRole('button', { name: 'Lazer', exact: true }).click();
  const parte = pagina.getByRole('checkbox', { name: /^Descanso/ });
  await parte.click();
  const corDoSistema = await corDoTextoDe(parte);
  expect(corDoSistema).not.toBe(await fundoDe(parte));
  const caixaDaParte = parte.locator('> :first-child');
  await expect(caixaDaParte).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(caixaDaParte).toHaveCSS('border-top-color', corDoSistema);
  await expect(caixaDaParte.locator('svg')).toHaveCSS('stroke', corDoSistema);

  const emocao = (nome) => pagina.getByRole('button', { name: nome });
  for (const nome of ['Calma', 'Raiva']) await emocao(nome).click();
  const desmarcada = await fundoDe(emocao('Alegria'));
  for (const nome of ['Calma', 'Raiva']) {
    expect(await fundoDe(emocao(nome))).not.toBe(desmarcada);
    expect(await corDoTextoDe(emocao(nome))).not.toBe(
      await fundoDe(emocao(nome)),
    );
  }

  const chave = pagina.getByRole('switch', { name: 'É uma escolha' });
  const trilha = chave.locator('> :first-child');
  const pino = trilha.locator('> *');
  const desligada = await fundoDe(trilha);
  expect(await fundoDe(pino)).not.toBe(desligada);
  await chave.click();
  expect(await fundoDe(trilha)).not.toBe(desligada);
  expect(await fundoDe(pino)).not.toBe(await fundoDe(trilha));

  const prazo = (nome) => pagina.getByRole('radio', { name: nome });
  await prazo('30 dias').click();
  expect(await fundoDe(prazo('30 dias'))).not.toBe(
    await fundoDe(prazo('7 dias')),
  );
  expect(await corDoTextoDe(prazo('30 dias'))).not.toBe(
    await fundoDe(prazo('30 dias')),
  );
});
