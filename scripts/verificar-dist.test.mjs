import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  cspDeVercelJson,
  cspDoDist,
  erroDeBundle,
  erroDeCacheDoSw,
  erroDeCatalogo,
  erroDeRaiz,
  errosDoSw,
  marcaDoCatalogo,
  montarCsp,
  paginasSemConteudoEstatico,
  textosInline,
  urlsDesconhecidas,
  urlsDoDist,
  verificar,
} from './verificar-dist.mjs';

const hash = (texto) =>
  `'sha256-${createHash('sha256').update(texto).digest('base64')}'`;

const bundle =
  '<script src="/_expo/static/js/web/entry-abc123.js" defer></script>';

const raizCheia = '<div id="root"><div><h1>Pilares</h1></div></div>';

const html =
  '<html><head><script>var a=1;</script><script src="/x.js" defer></script>' +
  '<style id="r">p{margin:0}</style><style>b{top:0}</style></head><body></body></html>';

test('extrai só os scripts e estilos inline', () => {
  const textos = textosInline(html);
  assert.deepEqual(textos.scripts, ['var a=1;']);
  assert.deepEqual(textos.estilos, ['p{margin:0}', 'b{top:0}']);
  assert.deepEqual(textos.atributosInline, []);
});

test('detecta style e on* inline', () => {
  assert.deepEqual(textosInline('<div style="top:0"></div>').atributosInline, [
    '<div style="top:0">',
  ]);
  assert.equal(textosInline('<a onclick="x()"></a>').atributosInline.length, 1);
});

test('a CSP tem o hash de cada texto inline, sem unsafe-inline', () => {
  const csp = montarCsp(textosInline(html));
  assert.ok(csp.includes(`script-src 'self' ${hash('var a=1;')};`));
  assert.ok(csp.includes(hash('p{margin:0}')));
  assert.ok(csp.includes(hash('b{top:0}')));
  assert.ok(!csp.includes('unsafe-inline'));
  assert.match(csp, /font-src 'self';/);
  assert.ok(!/font-src[^;]*data:/.test(csp));
});

test('mudar um texto inline muda a CSP (o build falharia)', () => {
  const antes = montarCsp(textosInline(html));
  const depois = montarCsp(textosInline(html.replace('var a=1;', 'var a=2;')));
  assert.notEqual(antes, depois);
});

test('textos repetidos em várias páginas geram um hash só', () => {
  const textos = textosInline(html);
  const csp = montarCsp({
    scripts: [...textos.scripts, ...textos.scripts],
    estilos: textos.estilos,
  });
  assert.equal(csp.split(hash('var a=1;')).length, 2);
});

test('acha o cabeçalho de CSP no vercel.json', () => {
  const cabecalho = { key: 'Content-Security-Policy', value: 'x' };
  assert.equal(
    cspDeVercelJson({ headers: [{ headers: [cabecalho] }] }),
    cabecalho,
  );
  assert.equal(cspDeVercelJson({ headers: [] }), undefined);
});

test('URL externa desconhecida é apontada', () => {
  const urls = [
    'http://www.w3.org/2000/svg',
    'https://react.dev/errors/418',
    'https://cdn.exemplo.com/x.js',
  ];
  assert.deepEqual(urlsDesconhecidas(urls), ['https://cdn.exemplo.com/x.js']);
});

test('aceita só a URL exata do erro MissingAPI do Dexie, não o tinyurl.com inteiro', () => {
  const recusadas = [
    'https://tinyurl.com/outra',
    'https://tinyurl.com/y2uuvskb/x',
    'http://tinyurl.com/y2uuvskb',
    'https://tinyurl.com/y2uuvskb?x=1',
    'https://tinyurl.com/y2uuvskbX',
    'https://TINYURL.com/y2uuvskb',
    'https://tinyurl.com.evil.com/y2uuvskb',
    'https://tinyurl-com/y2uuvskb',
    'https://evil.com/?u=https://tinyurl.com/y2uuvskb',
  ];
  assert.deepEqual(
    urlsDesconhecidas(['https://tinyurl.com/y2uuvskb', ...recusadas]),
    recusadas,
  );
});

test('aceita só as 7 URLs exatas que são texto da Reanimated e da worklets (RD-02), nunca o domínio', () => {
  const conhecidas = [
    'https://dev.to/li/how-to-requestpermission-for-devicemotion-and-deviceorientation-events-in-ios-13-46g2.',
    'https://docs.swmansion.com/react-native-reanimated/docs/debugging/logger-configuration',
    'https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/glossary/#animations-in-inline-styling',
    'https://docs.swmansion.com/react-native-reanimated/docs/guides/compatibility/#supported-react-native-worklets-versions',
    'https://docs.swmansion.com/react-native-worklets',
    'https://github.com/software-mansion/react-native-reanimated.git',
    'https://github.com/software-mansion/react-native-reanimated/issues',
  ];
  const recusadas = [
    ...conhecidas.flatMap((url) => [
      `${url}/x`,
      `${url}?registro=1`,
      url.replace('https:', 'http:'),
      url.replace(/^https:\/\/([^/]+)/, 'https://$1.exemplo.com'),
      `https://exemplo.com/?u=${url}`,
    ]),
    'https://dev.to/',
    'https://docs.swmansion.com/',
    'https://github.com/software-mansion/',
  ];
  assert.deepEqual(urlsDesconhecidas(conhecidas), []);
  assert.deepEqual(urlsDesconhecidas(recusadas), recusadas);
});

test('aceita só o endereço exato do CVV (D-09), sem caminho, parâmetro, subdomínio nem http', () => {
  const recusadas = [
    'https://cvv.org.br/pagina',
    'https://cvv.org.br?registro=1',
    'https://www.cvv.org.br',
    'https://cvv.org.br.exemplo.com',
    'http://cvv.org.br',
  ];
  assert.deepEqual(
    urlsDesconhecidas(['https://cvv.org.br', ...recusadas]),
    recusadas,
  );
});

test('aceita só a URL exata do erro PrematureCommit do Dexie, não o bit.ly inteiro', () => {
  const recusadas = [
    'http://bit.ly/outra',
    'http://bit.ly/2kdckMnX',
    'http://bit.ly/2kdckMn/x',
    'http://bit.ly/2kdckMn?x=1',
    'http://bit.ly.evil.com/2kdckMn',
    'https://bit.ly/2kdckMn',
    'HTTP://BIT.LY/2kdckMn',
    'http://bitXly/2kdckMn',
    'https://evil.com/?u=http://bit.ly/2kdckMn',
  ];
  assert.deepEqual(
    urlsDesconhecidas(['http://bit.ly/2kdckMn', ...recusadas]),
    recusadas,
  );
});

const vazio = "'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='";

test('style-src sempre tem o hash do texto vazio (react-native-stylesheet)', () => {
  const csp = montarCsp({ scripts: [], estilos: [] });
  assert.ok(csp.includes(`style-src 'self' ${vazio};`));
  assert.equal(hash(''), vazio);
});

test('hash tem vetor fixo e normaliza \\r\\n e \\r para \\n', () => {
  const esperado = "'sha256-fhj3NzEbLcOy8mndeDlrA1HxT7Zu+oefdoyyMYGIPHg='";
  for (const texto of ['a\nb', 'a\r\nb', 'a\rb']) {
    const csp = montarCsp({ scripts: [texto], estilos: [] });
    assert.ok(csp.includes(esperado), JSON.stringify(texto));
  }
  const csp = montarCsp({ scripts: ['var a=1;'], estilos: [] });
  assert.ok(
    csp.includes("'sha256-gaaMFNHZyRta8zB2VHkWLMP4tMxJ+d8v3dTW7nw2r6M='"),
  );
});

test('script vazio, multilinha, maiúsculo e com src', () => {
  const textos = textosInline(
    '<script></script><SCRIPT>a;\nb;</SCRIPT><script defer src="/x.js"></script>' +
      '<STYLE>p{}</STYLE>',
  );
  assert.deepEqual(textos.scripts, ['', 'a;\nb;']);
  assert.deepEqual(textos.estilos, ['p{}']);
});

test('URLs parecidas com as conhecidas, mas de outro dono, são apontadas', () => {
  const ruins = [
    'https://github.com.evil.com/expo/expo/issues',
    'https://react.dev@evil.com/errors/',
    'https://react.dev.evil.com/errors/1',
    'https://docs.expo.dev.evil.com/x',
    'wss://evil.com/socket',
    '//evil.com/a.js',
  ];
  assert.deepEqual(urlsDesconhecidas(ruins), ruins);
});

function criarDist() {
  const base = mkdtempSync(join(tmpdir(), 'dist-falso-'));
  const dist = join(base, 'dist');
  mkdirSync(join(dist, 'meu-diario'), { recursive: true });
  writeFileSync(
    join(dist, 'index.html'),
    `<html><head><script>var a=1;</script></head><body>${raizCheia}${bundle}</body></html>`,
  );
  writeFileSync(
    join(dist, 'meu-diario', 'x.html'),
    `<html><head><style>p{top:0}</style></head><body>${raizCheia}${bundle}</body></html>`,
  );
  writeFileSync(join(dist, 'sw.js'), 'self.addEventListener("fetch",()=>{});');
  const caminhoJson = join(base, 'vercel.json');
  writeFileSync(
    caminhoJson,
    JSON.stringify({
      headers: [
        {
          source: '/(.*)',
          headers: [{ key: 'Content-Security-Policy', value: 'antigo' }],
        },
        {
          source: '/sw.js',
          headers: [{ key: 'Cache-Control', value: 'no-cache' }],
        },
      ],
    }),
  );
  return { dist, caminhoJson };
}

test('o catálogo de desenvolvimento no dist reprova o build', () => {
  const { dist, caminhoJson } = criarDist();
  assert.equal(erroDeCatalogo(dist), undefined);
  mkdirSync(join(dist, '_expo'));
  writeFileSync(
    join(dist, '_expo', 'catalogo-abc.js'),
    `children:"${marcaDoCatalogo}"`,
  );
  assert.match(erroDeCatalogo(dist), /catálogo/);
  assert.ok(
    verificar(dist, caminhoJson).some((erro) => erro.includes('catálogo')),
  );
});

test('a marca do catálogo existe na seção, e só nela', () => {
  const pasta = new URL('../app/src/', import.meta.url);
  const comMarca = readdirSync(pasta, { recursive: true })
    .filter((arquivo) => /(?<!\.test)\.tsx?$/.test(arquivo))
    .filter((arquivo) =>
      readFileSync(new URL(arquivo, pasta), 'utf8').includes(marcaDoCatalogo),
    );
  assert.deepEqual(comMarca, [
    join('ui', 'catalogo', 'secao-de-movimento.tsx'),
  ]);
});

test('HTML sem o script do bundle falha, em qualquer pasta', () => {
  assert.equal(erroDeBundle(`<body>${bundle}</body>`), undefined);
  assert.match(erroDeBundle('<body><div id="root"></div></body>'), /bundle/);
  assert.match(
    erroDeBundle('<script src="https://cdn.exemplo.com/entry-a.js"></script>'),
    /bundle/,
  );
  const { dist } = criarDist();
  writeFileSync(
    join(dist, 'meu-diario', 'sem-bundle.html'),
    `<html><body>${raizCheia}</body></html>`,
  );
  const { erros } = cspDoDist(dist);
  assert.equal(erros.length, 1);
  assert.match(erros[0], /sem-bundle\.html: sem <script src=/);
});

test('#root vazio ou ausente falha, em qualquer pasta', () => {
  assert.equal(erroDeRaiz(`<body>${raizCheia}${bundle}</body>`), undefined);
  assert.match(
    erroDeRaiz('<body><div id="root"></div></body>'),
    /sem conteúdo/,
  );
  assert.match(
    erroDeRaiz(
      '<body><div id="root"><div class="a"> <div></div></div></div><script>var x="texto"</script></body>',
    ),
    /sem conteúdo/,
  );
  assert.match(erroDeRaiz('<body>Pilares</body>'), /sem <div id="root">/);
  const { dist } = criarDist();
  writeFileSync(
    join(dist, 'meu-diario', 'vazio.html'),
    `<html><body><div id="root"><div></div></div>${bundle}</body></html>`,
  );
  const { erros } = cspDoDist(dist);
  assert.equal(erros.length, 1);
  assert.match(erros[0], /vazio\.html: #root sem conteúdo/);
});

test('as 8 páginas do registro podem sair sem conteúdo estático; uma vizinha não', () => {
  const vazia = `<html><body><div id="root"></div>${bundle}</body></html>`;
  const { dist } = criarDist();
  for (const pasta of ['registro', '(areas)/registro']) {
    mkdirSync(join(dist, pasta), { recursive: true });
    writeFileSync(join(dist, pasta, 'index.html'), vazia);
    writeFileSync(join(dist, pasta, 'apagar.html'), vazia);
    writeFileSync(join(dist, pasta, 'retorno.html'), vazia);
    writeFileSync(join(dist, pasta, 'apagar-pedido.html'), vazia);
  }
  assert.deepEqual(cspDoDist(dist).erros, []);
  writeFileSync(join(dist, 'registro', 'outra.html'), vazia);
  const { erros } = cspDoDist(dist);
  assert.equal(erros.length, 1);
  assert.match(erros[0], /outra\.html: #root sem conteúdo/);
});

test('dist sem nenhum .html falha', () => {
  const base = mkdtempSync(join(tmpdir(), 'dist-vazio-'));
  const { erros } = cspDoDist(base);
  assert.match(erros[0], /nenhum \.html no dist/);
});

test('o HTML de subpasta entra no hash', () => {
  const { dist } = criarDist();
  const { csp, erros } = cspDoDist(dist);
  assert.deepEqual(erros, []);
  assert.ok(csp.includes(hash('p{top:0}')));
  assert.ok(csp.includes(hash('var a=1;')));
});

test('URL externa em .js, .css e //host é apontada', () => {
  const { dist } = criarDist();
  writeFileSync(join(dist, 'a.js'), 'x("https://cdn.exemplo.com/a.js")');
  writeFileSync(
    join(dist, 'b.css'),
    '@import url(https://cdn.exemplo.com/b.css);',
  );
  writeFileSync(join(dist, 'c.js'), 'x("//cdn2.exemplo.com/c.js")');
  assert.deepEqual(urlsDesconhecidas(urlsDoDist(dist)), [
    '//cdn2.exemplo.com/c.js',
    'https://cdn.exemplo.com/a.js',
    'https://cdn.exemplo.com/b.css',
  ]);
});

test('style= ou on*= inline falha, com o trecho no erro', () => {
  const { dist, caminhoJson } = criarDist();
  writeFileSync(
    join(dist, 'meu-diario', 'y.html'),
    `${raizCheia}<a onclick="x()">t</a>${bundle}`,
  );
  const erros = verificar(dist, caminhoJson, true);
  assert.equal(erros.length, 1);
  assert.match(
    erros[0],
    /y\.html: atributo style ou on\* inline: <a onclick="x\(\)">/,
  );
});

test('verificar: vercel.json divergente falha; --escrever corrige', () => {
  const { dist, caminhoJson } = criarDist();
  const erros = verificar(dist, caminhoJson);
  assert.equal(erros.length, 1);
  assert.match(erros[0], /não bate/);
  assert.deepEqual(verificar(dist, caminhoJson, true), []);
  const gravado = JSON.parse(readFileSync(caminhoJson, 'utf8'));
  assert.equal(cspDeVercelJson(gravado).value, cspDoDist(dist).csp);
  assert.deepEqual(verificar(dist, caminhoJson), []);
});

test('verificar: URL externa no dist falha', () => {
  const { dist, caminhoJson } = criarDist();
  verificar(dist, caminhoJson, true);
  writeFileSync(join(dist, 'a.js'), 'x("https://cdn.exemplo.com/a.js")');
  assert.deepEqual(verificar(dist, caminhoJson), [
    'URL externa no dist: https://cdn.exemplo.com/a.js',
  ]);
});

test('páginas sem conteúdo estático por decisão não falham; as outras sim', () => {
  const { dist } = criarDist();
  const vazia = `<html><body><div id="root"></div>${bundle}</body></html>`;
  writeFileSync(join(dist, '+not-found.html'), vazia);
  writeFileSync(join(dist, 'catalogo.html'), vazia);
  assert.deepEqual(cspDoDist(dist).erros, []);
  writeFileSync(join(dist, 'outra-pagina.html'), vazia);
  const { erros } = cspDoDist(dist);
  assert.equal(erros.length, 1);
  assert.match(erros[0], /outra-pagina\.html: #root sem conteúdo/);
});

test('sw.js ausente falha', () => {
  const { dist } = criarDist();
  rmSync(join(dist, 'sw.js'));
  assert.match(errosDoSw(dist)[0], /sw\.js ausente/);
});

test('sw.js com /api/ ou URL externa falha; limpo passa', () => {
  const { dist } = criarDist();
  assert.deepEqual(errosDoSw(dist), []);
  writeFileSync(join(dist, 'sw.js'), 'x.startsWith("/api/")');
  assert.deepEqual(errosDoSw(dist), ['sw.js referencia /api/']);
  writeFileSync(
    join(dist, 'sw.js'),
    'importScripts("https://cdn.exemplo.com/a.js")',
  );
  assert.deepEqual(errosDoSw(dist), ['sw.js referencia URL externa']);
  writeFileSync(join(dist, 'sw.js'), 'fetch("//cdn.exemplo.com/a.js")');
  assert.deepEqual(errosDoSw(dist), ['sw.js referencia URL externa']);
});

test('verificar: sw.js ausente falha', () => {
  const { dist, caminhoJson } = criarDist();
  verificar(dist, caminhoJson, true);
  rmSync(join(dist, 'sw.js'));
  assert.match(verificar(dist, caminhoJson)[0], /sw\.js ausente/);
});

test('vercel.json sem Cache-Control: no-cache para /sw.js falha', () => {
  const jsonValido = {
    headers: [
      {
        source: '/sw.js',
        headers: [{ key: 'Cache-Control', value: 'no-cache' }],
      },
    ],
  };
  assert.equal(erroDeCacheDoSw(jsonValido), undefined);
  const ruins = [
    {},
    { headers: [] },
    { headers: [{ source: '/sw.js', headers: [] }] },
    {
      headers: [
        {
          source: '/sw.js',
          headers: [{ key: 'Cache-Control', value: 'max-age=3600' }],
        },
      ],
    },
    {
      headers: [
        {
          source: '/fontes/(.*)',
          headers: [{ key: 'Cache-Control', value: 'no-cache' }],
        },
      ],
    },
  ];
  for (const json of ruins) assert.match(erroDeCacheDoSw(json), /\/sw\.js/);
});

test('verificar: vercel.json sem o cabeçalho do /sw.js falha', () => {
  const { dist, caminhoJson } = criarDist();
  const json = JSON.parse(readFileSync(caminhoJson, 'utf8'));
  json.headers = json.headers.filter((regra) => regra.source !== '/sw.js');
  writeFileSync(caminhoJson, JSON.stringify(json));
  verificar(dist, caminhoJson, true);
  assert.deepEqual(verificar(dist, caminhoJson), [
    'vercel.json sem Cache-Control: no-cache para /sw.js',
  ]);
});

test('as rotas atrás do portão das boas-vindas (PU-01) saem sem conteúdo estático', () => {
  const rotas = [
    'index',
    'escolhas-e-retornos',
    'evolucao',
    'mais',
    'leituras',
    'modo-vitrine',
    'novo-registro',
    'pilares',
    'meu-diario/calendario',
    'meu-diario/evolucao',
    'meu-diario/index',
    'meu-diario/linha-do-tempo',
  ];
  for (const rota of rotas) {
    assert.ok(paginasSemConteudoEstatico.includes(`${rota}.html`), rota);
    if (rota !== 'index')
      assert.ok(
        paginasSemConteudoEstatico.includes(`(areas)/${rota}.html`),
        rota,
      );
  }
});

test('as rotas de Privacidade e dados e de registro seguem na lista sem conteúdo estático', () => {
  const rotas = [
    'privacidade-e-dados/index',
    'privacidade-e-dados/exportar',
    'privacidade-e-dados/importar',
    'privacidade-e-dados/instalar',
    'privacidade-e-dados/apagar',
    'registro/index',
    'registro/apagar',
    'registro/apagar-pedido',
    'registro/retorno',
  ];
  for (const rota of rotas) {
    assert.ok(paginasSemConteudoEstatico.includes(`${rota}.html`), rota);
    assert.ok(
      paginasSemConteudoEstatico.includes(`(areas)/${rota}.html`),
      rota,
    );
  }
});
