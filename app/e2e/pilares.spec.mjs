// RD-08 (#284), P1: Pilares com interruptor no Chromium real e no build de
// produção: desligado por padrão, a escolha fica no aparelho, e o valor aparece na
// linha do pilar.
import { criarAuditor, prepararAxe } from './apoio-acessibilidade.mjs';
import { expect, test } from './apoio.mjs';
import {
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

const interruptor = (pagina, pilar) =>
  pagina.getByRole('switch', {
    name: `Mostrar baterias de ${pilar}`,
    exact: true,
  });

for (const largura of [320, 390, 1280])
  test(`${largura} px: liga, mostra Leve e Pesado na linha, guarda a escolha e responde ao teclado`, async ({
    page: pagina,
    context: contexto,
  }) => {
    await pagina.setViewportSize({ width: largura, height: 800 });
    test.setTimeout(60_000);
    await prepararAxe(contexto);
    await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
    await entrarPeloComecar(pagina);
    await guardarRegistro(pagina, {
      texto: 'Caminhei no intervalo.',
      pilar: 'Relacionamento',
      parte: 'Família',
      emocao: 'Calma',
    });
    await pagina.goto('/pilares');
    const todos = pagina.getByRole('switch');
    await expect(todos).toHaveCount(7);
    for (const chave of await todos.all())
      await expect(chave).not.toBeChecked();
    await expect(pagina.getByText('Leve 100%')).toHaveCount(
      // No computador a faixa das baterias fica no topo da tela.
      largura === 1280 ? 1 : 0,
    );

    await interruptor(pagina, 'Relacionamento').click();
    await expect(interruptor(pagina, 'Relacionamento')).toBeChecked();
    await interruptor(pagina, 'Estudos').focus();
    await pagina.keyboard.press('Space');
    await expect(interruptor(pagina, 'Estudos')).toBeChecked();
    await expect(pagina.getByText('Nenhum registro neste pilar.')).toHaveCount(
      1,
    );

    // Recarregar mantém a escolha.
    await pagina.reload();
    await expect(interruptor(pagina, 'Relacionamento')).toBeChecked();
    await expect(interruptor(pagina, 'Estudos')).toBeChecked();
    await expect(interruptor(pagina, 'Lazer')).not.toBeChecked();
    await expect(pagina.getByText('Pesado 0%').last()).toBeVisible();

    const medidas = await todos.evaluateAll((chaves) =>
      chaves.map((chave) => {
        const alvo = chave.getBoundingClientRect();
        // A linha do pilar: do interruptor ao filete que a separa da próxima.
        const linha = chave.parentElement.parentElement;
        const caixa = linha.getBoundingClientRect();
        return {
          largura: alvo.width,
          altura: alvo.height,
          direita: caixa.right - alvo.right,
          texto: linha.textContent,
          cabe: [...linha.querySelectorAll('*')].every(
            (elemento) =>
              elemento.getBoundingClientRect().right <= caixa.right + 0.5,
          ),
        };
      }),
    );
    for (const { largura: larguraDoAlvo, altura, direita, cabe } of medidas) {
      expect(larguraDoAlvo).toBeGreaterThanOrEqual(44);
      expect(altura).toBeGreaterThanOrEqual(44);
      expect(direita, 'no lugar do cadeado, à direita').toBeCloseTo(0, 0);
      expect(cabe).toBe(true);
    }
    expect(medidas[0].texto).toBe('RelacionamentoLeve 100%Pesado 0%');
    expect(medidas[2].texto).toBe('EstudosNenhum registro neste pilar.');
    expect(medidas[5].texto).toBe('Lazer');

    // Com pilares ligados, com e sem registros: nenhuma violação do axe.
    for (const tema of ['light', 'dark']) {
      await pagina.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
      const auditor = criarAuditor({
        pagina,
        configuracao: `${largura} px, ${tema}`,
        largura,
        excecoes: [],
      });
      await auditor.auditar('Pilares ligados');
    }

    // Desligar esconde o valor.
    await interruptor(pagina, 'Relacionamento').click();
    await expect(interruptor(pagina, 'Relacionamento')).not.toBeChecked();
    await expect(pagina.getByText('Pesado 0%')).toHaveCount(
      largura === 1280 ? 1 : 0,
    );
  });
