// RD-06: no celular, as telas do registro cobrem a barra inferior, como no
// protótipo. Nenhuma fica sem saída: Novo registro e retorno têm o X "Fechar";
// o registro aberto, "Voltar"; apagar registro e apagar pedido, "Cancelar".
// Também abertas direto pelo endereço, sem histórico para voltar.
import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

const anotacao = 'Decidi caminhar todo dia.';

// Rola tudo até o fim e diz se o último controle recebe o próprio clique.
const ultimoControleRecebeOToque = (pagina) =>
  pagina.evaluate(() => {
    for (const elemento of document.querySelectorAll('*'))
      if (elemento.scrollHeight > elemento.clientHeight)
        elemento.scrollTop = elemento.scrollHeight;
    const ultimo = [
      ...document.querySelectorAll(
        '[role="main"] :is(a[href], button, [role="button"], input, textarea)',
      ),
    ]
      .filter(
        (controle) =>
          controle.checkVisibility() && !controle.closest('[inert]'),
      )
      .at(-1);
    const caixa = ultimo.getBoundingClientRect();
    const topo = document.elementFromPoint(
      caixa.left + caixa.width / 2,
      caixa.top + caixa.height / 2,
    );
    return Boolean(topo && ultimo.contains(topo));
  });

for (const tema of ['light', 'dark'])
  for (const largura of [320, 390])
    test(`${largura} px, tema ${tema}: a barra some nas telas do registro, e cada uma tem a própria saída`, async ({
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
      const barra = pagina.getByRole('navigation', { name: 'Áreas' });
      await expect(barra).toBeVisible();
      await pagina.getByText(anotacao).click();
      await expect(pagina).toHaveURL(/\/registro\?id=/);
      const doRegistro = new URL(pagina.url()).search;

      for (const [rota, saida, destino] of [
        ['/novo-registro', 'Fechar', '/meu-diario'],
        [`/registro/retorno${doRegistro}`, 'Fechar', '/meu-diario'],
        [`/registro${doRegistro}`, 'Voltar', '/meu-diario'],
        [`/registro/apagar${doRegistro}`, 'Cancelar', '/registro'],
        [`/registro/apagar-pedido${doRegistro}`, 'Cancelar', '/registro'],
      ]) {
        const tela = rota.split('?')[0];
        await pagina.goto(rota);
        const botaoDeSaida = pagina.getByRole('button', {
          name: saida,
          exact: true,
        });
        await expect(botaoDeSaida, tela).toBeVisible();
        await expect(barra, tela).toHaveCount(0);
        expect(await ultimoControleRecebeOToque(pagina), tela).toBe(true);
        // Aberta pelo endereço, sair leva ao diário ou ao registro.
        await botaoDeSaida.focus();
        await pagina.keyboard.press('Enter');
        await expect
          .poll(() => new URL(pagina.url()).pathname, { message: tela })
          .toBe(destino);
      }
    });
