// QA-02, teste de controle: prova que cada checagem de geometria acusa o
// defeito que promete acusar, e que uma página certa não acusa nada. Sem isso,
// uma checagem que nunca dispara passaria por "tela sem defeito".
import { medirGeometria } from './apoio-acessibilidade.mjs';
import { expect, test } from './apoio.mjs';

const paginaCerta = `
  <body style="margin:0">
    <header role="banner"><p>Cabeçalho</p></header>
    <main role="main">
      <p style="width:300px">Um texto que cabe e quebra de linha sem cortar nada.</p>
      <button style="width:120px;height:48px">Ok</button>
      <div style="width:200px;height:48px;overflow:hidden">uma linha</div>
    </main>
  </body>`;

const defeitos = [
  [
    'rolagem lateral no documento',
    '<body style="margin:0"><div style="width:3000px;height:10px"></div></body>',
    'rolagem-horizontal',
  ],
  [
    'rolagem lateral num contêiner interno',
    '<body style="margin:0"><div style="width:200px;overflow-x:auto"><div style="width:600px;height:10px">largo</div></div></body>',
    'rolagem-horizontal',
  ],
  [
    'rolagem lateral num contêiner que rola na vertical e corta na horizontal',
    '<body style="margin:0"><div style="width:200px;height:100px;overflow-x:hidden;overflow-y:auto"><div style="width:600px;height:300px"></div></div></body>',
    'rolagem-horizontal',
  ],
  [
    'texto cortado na horizontal',
    '<body style="margin:0"><div style="width:50px;overflow:hidden;white-space:nowrap">um texto bem comprido</div></body>',
    'texto-cortado',
  ],
  [
    'texto cortado na vertical',
    '<body style="margin:0"><div style="width:200px;height:20px;overflow:hidden">linha um<br>linha dois<br>linha três</div></body>',
    'texto-cortado',
  ],
  [
    'controles sobrepostos',
    '<body style="margin:0"><button style="position:absolute;left:0;top:0;width:100px;height:48px">A</button><button style="position:absolute;left:60px;top:0;width:100px;height:48px">B</button></body>',
    'controles-sobrepostos',
  ],
  [
    'alvo menor que 44 px',
    '<body style="margin:0"><button style="width:20px;height:20px">x</button></body>',
    'alvo-44px',
  ],
  [
    'sem banner nem main',
    '<body style="margin:0"><button style="width:60px;height:48px">x</button></body>',
    'marcos',
  ],
];

test.use({ viewport: { width: 1280, height: 800 } });

test('página certa: nada é acusado e os controles são contados', async ({
  page: pagina,
}) => {
  await pagina.setContent(
    `${paginaCerta.replace('<main role="main">', '<main role="main"><a href="#x" style="display:block;width:100px;height:48px">link</a>')}`,
  );
  const { achados, controles } = await medirGeometria(pagina, { marcos: true });
  expect(achados).toEqual([]);
  expect(controles).toBe(2);
});

for (const [nome, html, regra] of defeitos) {
  test(`acusa: ${nome}`, async ({ page: pagina }) => {
    await pagina.setContent(html);
    const { achados } = await medirGeometria(pagina, { marcos: true });
    expect(achados.map((achado) => achado.regra)).toContain(regra);
  });
}
