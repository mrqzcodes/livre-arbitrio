import { readFile } from 'node:fs/promises';
import { expect, test } from './apoio.mjs';
import {
  apagarODiarioInteiro,
  baterias,
  entrarPeloComecar,
  fixarDataEHora,
  fusoDosTestes,
  guardarRegistro,
} from './passos.mjs';

test.use(fusoDosTestes);

const linkDoPrimeiro = (pagina) =>
  pagina.getByRole('link', {
    name: 'Vivência · 15h00. Caminhei no intervalo do trabalho.',
  });
const linkDoSegundo = (pagina) =>
  pagina.getByRole('link', {
    name: 'Vivência · 15h00. Discuti com um colega.',
  });

test('exportar, apagar o diário, importar o arquivo e repetir a importação sem duplicar', async ({
  page: pagina,
  context: contexto,
}, informacoesDoTeste) => {
  await fixarDataEHora(contexto, '2026-12-10T15:00:00-03:00');
  await entrarPeloComecar(pagina);
  await guardarRegistro(pagina, {
    texto: 'Caminhei no intervalo do trabalho.',
    pilar: 'Lazer',
    parte: 'Descanso',
    emocao: 'Calma',
  });
  await guardarRegistro(pagina, {
    texto: 'Discuti com um colega.',
    pilar: 'Trabalho',
    parte: 'Carreira',
    emocao: 'Raiva',
  });

  // Exportar: o arquivo é baixado e traz os registros.
  await pagina.getByRole('link', { name: 'Privacidade e dados' }).click();
  await pagina.getByRole('link', { name: 'Exportar diário' }).click();
  const [baixado] = await Promise.all([
    pagina.waitForEvent('download'),
    pagina.getByRole('button', { name: 'Baixar arquivo' }).click(),
  ]);
  await expect(pagina.getByText('Arquivo gerado')).toBeVisible();
  const caminhoDoArquivo = informacoesDoTeste.outputPath('diario.json');
  await baixado.saveAs(caminhoDoArquivo);
  const conteudo = await readFile(caminhoDoArquivo, 'utf8');
  expect(conteudo).toContain('Caminhei no intervalo do trabalho.');
  expect(conteudo).toContain('Discuti com um colega.');

  // Diário apagado: boas-vindas e diário vazio.
  await pagina.goto('/privacidade-e-dados');
  await apagarODiarioInteiro(pagina);
  await pagina.getByRole('button', { name: 'Começar' }).click();
  await expect(baterias(pagina).leve).toHaveAccessibleName(
    'Leve: sem registros',
  );
  await expect(
    pagina.getByText('Nenhum registro guardado ainda.'),
  ).toBeVisible();
  await expect(linkDoPrimeiro(pagina)).toHaveCount(0);

  // Importar: os dois registros voltam.
  async function importarOArquivo(contagens) {
    await pagina.getByRole('link', { name: 'Privacidade e dados' }).click();
    await pagina.getByRole('link', { name: 'Importar diário' }).click();
    const [seletor] = await Promise.all([
      pagina.waitForEvent('filechooser'),
      pagina
        .getByRole('button', { name: /^Escolher (outro )?arquivo$/ })
        .click(),
    ]);
    await seletor.setFiles(caminhoDoArquivo);
    // A outra região é a do aviso de apagado, vazia (VF-25).
    await expect(
      pagina.getByRole('status').filter({ hasText: 'Importação' }),
    ).toContainText(
      `Importação concluída Entraram ${contagens.entraram} Já estavam no diário ${contagens.jaEstavam} Recusados 0`,
      { useInnerText: true },
    );
  }
  await importarOArquivo({ entraram: 2, jaEstavam: 0 });
  await pagina.getByRole('link', { name: 'Meu diário' }).first().click();
  await expect(linkDoPrimeiro(pagina)).toHaveCount(1);
  await expect(linkDoSegundo(pagina)).toHaveCount(1);
  await expect(baterias(pagina).leve).toHaveAccessibleName('Leve 50%');

  // Um registro importado abre ao lado da lista, com o pilar e a emoção do arquivo.
  await linkDoSegundo(pagina).click();
  await expect(pagina).toHaveURL(/\/registro\?/);
  const aoLado = pagina.getByTestId('registro-ao-lado');
  await expect(aoLado.getByText('Discuti com um colega.')).toBeVisible();
  await expect(aoLado.getByText('Carreira')).toBeVisible();
  await expect(aoLado.getByText('Raiva')).toBeVisible();

  // Importar de novo não duplica.
  await importarOArquivo({ entraram: 0, jaEstavam: 2 });
  await pagina.getByRole('link', { name: 'Meu diário' }).first().click();
  await expect(linkDoPrimeiro(pagina)).toHaveCount(1);
  await expect(linkDoSegundo(pagina)).toHaveCount(1);
});
