import { expect, test } from './apoio.mjs';
import { entrarPeloComecar, fusoDosTestes } from './passos.mjs';
test.use(fusoDosTestes);
for (const taxa of [1, 4]) {
  test(`repro VF-19 cpu x${taxa}`, async ({
    page: pagina,
    context: contexto,
  }) => {
    test.setTimeout(240000);
    await entrarPeloComecar(pagina);
    const cdp = await contexto.newCDPSession(pagina);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: taxa });
    const titulo = pagina.getByRole('heading', {
      name: 'Apagar o diário inteiro?',
      level: 1,
    });
    let semNavegar = 0,
      recuperouNoSegundo = 0;
    for (let i = 0; i < 60; i++) {
      await pagina.goto('/privacidade-e-dados');
      await pagina
        .getByRole('button', { name: 'Apagar o diário inteiro' })
        .click();
      const abriu = await titulo.waitFor({ timeout: 1500 }).then(
        () => true,
        () => false,
      );
      if (abriu) continue;
      semNavegar++;
      await pagina
        .getByRole('button', { name: 'Apagar o diário inteiro' })
        .click();
      if (
        await titulo.waitFor({ timeout: 1500 }).then(
          () => true,
          () => false,
        )
      )
        recuperouNoSegundo++;
    }
    console.log(
      `REPRO cpu x${taxa}: sem navegar ${semNavegar}/60; segundo clique abriu ${recuperouNoSegundo}`,
    );
  });
}
