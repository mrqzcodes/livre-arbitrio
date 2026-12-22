// RD-03, decisão do Eli (22/12/2026): até a RD-06 trazer o X "Fechar", a barra
// inferior fica no celular no Novo registro e no registro (aberto, responder
// retorno, apagar registro e apagar pedido). Essas telas não são áreas da
// barra: nenhum item marcado. A barra não cobre conteúdo nem botão, com a
// página rolada até o fim, e leva a uma área pelo teclado, com o foco no
// título.
import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

const anotacao = 'Decidi caminhar todo dia.';

// Rola tudo até o fim e devolve o que ficou sob a barra: o conteúdo principal
// que passa do topo dela e o último controle, se não recebe o próprio clique.
const sobAbarra = (pagina) =>
  pagina.evaluate(() => {
    for (const elemento of document.querySelectorAll('*')) {
      const { overflowY } = getComputedStyle(elemento);
      if (
        (overflowY === 'auto' || overflowY === 'scroll') &&
        elemento.scrollHeight > elemento.clientHeight
      )
        elemento.scrollTop = elemento.scrollHeight;
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    const barra = document
      .querySelector('[role="navigation"][aria-label="Áreas"]')
      .getBoundingClientRect();
    const principal = document.querySelector('[role="main"]');
    const controles = [
      ...principal.querySelectorAll(
        'a[href], button, [role="button"], input, textarea, [role="switch"], [role="radio"]',
      ),
    ].filter((controle) => controle.checkVisibility());
    const ultimo = controles.at(-1);
    const caixa = ultimo.getBoundingClientRect();
    const topo = document.elementFromPoint(
      caixa.left + caixa.width / 2,
      caixa.top + caixa.height / 2,
    );
    return {
      principalPassaDaBarra:
        principal.getBoundingClientRect().bottom > barra.top + 0.5,
      ultimoControle: (ultimo.getAttribute('aria-label') || ultimo.textContent)
        .trim()
        .slice(0, 40),
      ultimoSobABarra: caixa.bottom > barra.top + 0.5,
      ultimoCoberto: !(
        topo &&
        (ultimo.contains(topo) || topo.contains(ultimo))
      ),
    };
  });

for (const tema of ['light', 'dark'])
  for (const largura of [320, 390])
    test(`${largura} px, tema ${tema}: a barra fica no registro sem área marcada, não cobre nada e leva a uma área pelo teclado`, async ({
      page: pagina,
      context: contexto,
    }) => {
      test.setTimeout(120_000);
      await pagina.setViewportSize({ width: largura, height: 640 });
      await pagina.emulateMedia({ colorScheme: tema });
      await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
      await entrarPeloComecar(pagina);
      // Uma escolha com prazo: as rotas de retorno e de apagar o pedido valem
      // para ela.
      await guardarRegistro(pagina, {
        texto: anotacao,
        pilar: 'Lazer',
        parte: 'Descanso',
        emocao: 'Calma',
        prazo: '7 dias',
      });
      await pagina.goto('/meu-diario');
      await pagina.getByText(anotacao).click();
      await expect(pagina).toHaveURL(/\/registro\?id=/);
      const doRegistro = new URL(pagina.url()).search;
      const barra = pagina.getByRole('navigation', { name: 'Áreas' });

      for (const rota of [
        '/novo-registro',
        `/registro${doRegistro}`,
        `/registro/retorno${doRegistro}`,
        `/registro/apagar${doRegistro}`,
        `/registro/apagar-pedido${doRegistro}`,
      ]) {
        const tela = rota.split('?')[0];
        await pagina.goto(rota);
        await expect(
          pagina.getByRole('main').getByRole('heading', { level: 1 }),
        ).toBeVisible();
        await expect(barra, tela).toBeVisible();
        await expect(barra.locator('[aria-current]'), tela).toHaveCount(0);
        await expect(pagina.getByTestId('marca-da-area'), tela).toHaveCount(0);
        const medida = await sobAbarra(pagina);
        expect(medida, `${tela}: nada sob a barra`).toEqual({
          principalPassaDaBarra: false,
          ultimoControle: medida.ultimoControle,
          ultimoSobABarra: false,
          ultimoCoberto: false,
        });

        // Pelo teclado: do Diário, Tab até Evolução e Enter.
        const diario = barra.getByRole('link', { name: 'Diário' });
        await diario.focus();
        await pagina.keyboard.press('Tab');
        await expect(
          barra.getByRole('link', { name: 'Evolução' }),
        ).toBeFocused();
        await pagina.keyboard.press('Enter');
        await expect(pagina, tela).toHaveURL('/evolucao');
        await expect(
          pagina.getByRole('heading', { name: 'Evolução', level: 1 }),
          tela,
        ).toBeFocused();
      }
    });
