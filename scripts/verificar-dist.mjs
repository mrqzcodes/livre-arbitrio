// Confere app/dist depois do build (F0-10):
// 1. a CSP de vercel.json libera exatamente os textos inline do HTML gerado,
//    por hash sha256 calculado aqui, nunca à mão;
// 2. o bundle não referencia URL externa fora da lista conhecida;
// 3. o sw.js existe e não cita /api/ nem URL externa (F0-09);
// 4. o vercel.json manda Cache-Control: no-cache para /sw.js;
// 5. o catálogo de desenvolvimento não foi junto (RD-01).
// Uso: node scripts/verificar-dist.mjs [--escrever]
// --escrever grava a CSP recalculada em vercel.json; sem ele, só confere.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..');

// O navegador hasheia o texto com quebras de linha normalizadas para \n.
const sha256 = (texto) =>
  `'sha256-${createHash('sha256')
    .update(texto.replace(/\r\n?/g, '\n'), 'utf8')
    .digest('base64')}'`;

// O react-native-web cria <style id="react-native-stylesheet"> vazio e insere
// as regras por insertRule. Sem este hash (texto vazio) o navegador pode
// bloquear o elemento e o app ficar sem estilo.
const hashEstiloVazio = "'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='";

export function textosInline(html) {
  const scripts = [
    ...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi),
  ];
  const estilos = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)];
  return {
    scripts: scripts.map((correspondencia) => correspondencia[1]),
    estilos: estilos.map((correspondencia) => correspondencia[1]),
    // style="..." e onclick="..." não cabem em hash: a CSP os bloquearia.
    atributosInline: [
      ...html.matchAll(/<[a-z][^>]*\s(?:style|on[a-z]+)=[^>]*>/gi),
    ].map((correspondencia) => correspondencia[0].slice(0, 80)),
  };
}

// Todo HTML precisa carregar o bundle da mesma origem; sem isso o app não roda
// no navegador (BUG-01).
export const padraoBundle =
  /<script\b[^>]*\ssrc="\/_expo\/static\/js\/web\/entry-[^"]+\.js"[^>]*>/i;

export function erroDeBundle(html) {
  return padraoBundle.test(html)
    ? undefined
    : 'sem <script src="/_expo/static/js/web/entry-...js"> do bundle';
}

// O HTML estático de cada rota precisa trazer o conteúdo da tela: o #root não
// pode sair vazio (BUG-01).
// Páginas que, por decisão, saem sem conteúdo estático: a de endereço que não
// existe, desenhada só no cliente (PU-04), e a cópia dela que a Vercel serve com
// status 404 (script build de app/package.json); mapa interno do Expo Router; e a
// rota do catálogo, que em produção só redireciona (F0-06).
export const paginasSemConteudoEstatico = [
  '+not-found.html',
  '404.html',
  '_sitemap.html',
  'catalogo.html',
  // Registro aberto e confirmação de apagar (MD-02): o conteúdo vem do
  // IndexedDB, só no cliente. Sem registro lido, a página não tem texto.
  'registro/index.html',
  'registro/apagar.html',
  '(areas)/registro/index.html',
  '(areas)/registro/apagar.html',
  // Apagar o pedido de retorno (ER-03): o conteúdo vem do IndexedDB.
  'registro/apagar-pedido.html',
  '(areas)/registro/apagar-pedido.html',
  // Responder o retorno (ER-02): o conteúdo vem da escolha lida no IndexedDB.
  'registro/retorno.html',
  '(areas)/registro/retorno.html',
  // Privacidade e dados e as páginas de dentro (PD-01): o conteúdo só sai no
  // cliente, porque o foco no título e o tema levam atributo style, que a CSP
  // do HTML estático não aceita.
  'privacidade-e-dados/index.html',
  'privacidade-e-dados/exportar.html',
  'privacidade-e-dados/importar.html',
  'privacidade-e-dados/instalar.html',
  'privacidade-e-dados/apagar.html',
  '(areas)/privacidade-e-dados/index.html',
  '(areas)/privacidade-e-dados/exportar.html',
  '(areas)/privacidade-e-dados/importar.html',
  '(areas)/privacidade-e-dados/instalar.html',
  '(areas)/privacidade-e-dados/apagar.html',
  // Portão das boas-vindas (PU-01): no HTML estático e na hidratação a marca de
  // vista ainda não foi lida no IndexedDB, e o portão não desenha nada (nem a
  // área pedida) até a leitura, para não piscar. Vale para toda rota da área.
  'index.html',
  'escolhas-e-retornos.html',
  '(areas)/escolhas-e-retornos.html',
  'evolucao.html',
  '(areas)/evolucao.html',
  'mais.html',
  '(areas)/mais.html',
  'leituras.html',
  '(areas)/leituras.html',
  'modo-vitrine.html',
  '(areas)/modo-vitrine.html',
  'novo-registro.html',
  '(areas)/novo-registro.html',
  'pilares.html',
  '(areas)/pilares.html',
  'meu-diario/calendario.html',
  '(areas)/meu-diario/calendario.html',
  'meu-diario/evolucao.html',
  '(areas)/meu-diario/evolucao.html',
  'meu-diario/index.html',
  '(areas)/meu-diario/index.html',
  'meu-diario/linha-do-tempo.html',
  '(areas)/meu-diario/linha-do-tempo.html',
];

export function erroDeRaiz(html) {
  const abertura = /<div\b[^>]*\sid="root"[^>]*>/i.exec(html);
  if (!abertura) return 'sem <div id="root">';
  const resto = html
    .slice(abertura.index + abertura[0].length)
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  const fim = resto.search(/<\/body>/i);
  const texto = (fim < 0 ? resto : resto.slice(0, fim))
    .replace(/<[^>]*>/g, '')
    .trim();
  return texto ? undefined : '#root sem conteúdo (HTML estático vazio)';
}

export function montarCsp({ scripts, estilos }) {
  const unicos = (textos) => [...new Set(textos.map(sha256))];
  return [
    "default-src 'self'",
    ["script-src 'self'", ...unicos(scripts).sort()].join(' '),
    [
      "style-src 'self'",
      ...[...new Set([...unicos(estilos), hashEstiloVazio])].sort(),
    ].join(' '),
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
}

function arquivos(pasta, extensao) {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((entrada) => {
    const caminho = join(pasta, entrada.name);
    if (entrada.isDirectory()) return arquivos(caminho, extensao);
    return caminho.endsWith(extensao) ? [caminho] : [];
  });
}

export function cspDoDist(dist) {
  const todos = { scripts: [], estilos: [] };
  const erros = [];
  const paginas = arquivos(dist, '.html');
  if (paginas.length === 0) erros.push(`${dist}: nenhum .html no dist`);
  for (const arquivo of paginas) {
    const conteudo = readFileSync(arquivo, 'utf8');
    const semConteudo = paginasSemConteudoEstatico.includes(
      relative(dist, arquivo),
    )
      ? undefined
      : erroDeRaiz(conteudo);
    if (semConteudo) erros.push(`${arquivo}: ${semConteudo}`);
    const semBundle = erroDeBundle(conteudo);
    if (semBundle) erros.push(`${arquivo}: ${semBundle}`);
    const textos = textosInline(conteudo);
    todos.scripts.push(...textos.scripts);
    todos.estilos.push(...textos.estilos);
    for (const trecho of textos.atributosInline) {
      erros.push(`${arquivo}: atributo style ou on* inline: ${trecho}`);
    }
  }
  return { csp: montarCsp(todos), erros };
}

export function cspDeVercelJson(json) {
  for (const regra of json.headers ?? []) {
    const cabecalho = regra.headers.find(
      (candidato) => candidato.key === 'Content-Security-Policy',
    );
    if (cabecalho) return cabecalho;
  }
  return undefined;
}

// URLs que aparecem no bundle e são só texto: namespaces XML/SVG, links de
// documentação em mensagens de erro, base fictícia do parser de URL.
export const urlsConhecidas = [
  /^http:\/\/www\.w3\.org\/(1998\/Math\/MathML|1999\/xlink|2000\/svg|XML\/1998\/namespace)$/,
  /^http:\/\/hostname\//,
  /^https:\/\/docs\.expo\.dev\//,
  /^https:\/\/github\.com\/(expo\/expo\/issues|gre\/bezier-easing|react-native-community\/cli\/)/,
  /^https:\/\/react\.dev\/errors\//,
  /^https:\/\/tinyurl\.com\/y2uuvskb$/, // mensagem de erro do Dexie (MissingAPI)
  /^http:\/\/bit\.ly\/2kdckMn$/, // mensagem de erro do Dexie (PrematureCommit)
  /^http:\/\/(www\.adobe\.com|scripts\.sil\.org)\//, // licenças das fontes (.md)
  /^https:\/\/cvv\.org\.br$/, // link que a pessoa abre (D-09); o app não carrega nada dele
  // Só texto da Reanimated e da worklets (RD-02): mensagens de aviso e de erro, e
  // o package.json das duas. O app não carrega nada destes endereços.
  /^https:\/\/dev\.to\/li\/how-to-requestpermission-for-devicemotion-and-deviceorientation-events-in-ios-13-46g2\.$/, // o ponto é o fim da frase
  /^https:\/\/docs\.swmansion\.com\/react-native-reanimated\/docs\/debugging\/logger-configuration$/,
  /^https:\/\/docs\.swmansion\.com\/react-native-reanimated\/docs\/fundamentals\/glossary\/#animations-in-inline-styling$/,
  /^https:\/\/docs\.swmansion\.com\/react-native-reanimated\/docs\/guides\/compatibility\/#supported-react-native-worklets-versions$/,
  /^https:\/\/docs\.swmansion\.com\/react-native-worklets$/,
  /^https:\/\/github\.com\/software-mansion\/react-native-reanimated\.git$/,
  /^https:\/\/github\.com\/software-mansion\/react-native-reanimated\/issues$/,
];

// http(s)://, ws(s):// e //host (URL sem protocolo).
const padraoUrl =
  /(?:(?:https?|wss?):\/\/|(?<![:\w/])\/\/(?=[a-z0-9-]+\.[a-z]))[^"'\s<>`)\\]+/gi;

export function urlsDoDist(dist) {
  const achadas = new Set();
  for (const arquivo of arquivos(dist, '')) {
    const texto = readFileSync(arquivo).toString('latin1');
    for (const correspondencia of texto.matchAll(padraoUrl))
      achadas.add(correspondencia[0]);
  }
  return [...achadas].sort();
}

export function urlsDesconhecidas(urls) {
  return urls.filter(
    (url) => !urlsConhecidas.some((padrao) => padrao.test(url)),
  );
}

// Texto que só existe na seção "Movimento" do catálogo de desenvolvimento. Se
// aparecer no dist, o catálogo, e com ele a demonstração, foi publicado. Sem
// acento de propósito: o minificador escreve "ç" como \xe7 e a busca falharia.
export const marcaDoCatalogo = 'movimento-tela-de-tras';

export function erroDeCatalogo(dist) {
  return arquivos(dist, '.js').some((arquivo) =>
    readFileSync(arquivo, 'utf8').includes(marcaDoCatalogo),
  )
    ? 'o catálogo de desenvolvimento está no dist (app/src/app/catalogo.tsx)'
    : undefined;
}

// O service worker (F0-09) precisa existir e não pode citar /api/ nem URL
// externa: dado dinâmico nunca entra no cache.
export function errosDoSw(dist) {
  let sw;
  try {
    sw = readFileSync(join(dist, 'sw.js'), 'utf8');
  } catch {
    return ['sw.js ausente no dist. Rode: node scripts/gerar-sw.mjs'];
  }
  const erros = [];
  if (sw.includes('/api/')) erros.push('sw.js referencia /api/');
  if (/(?:https?|wss?):\/\/|(?<![:\w/])\/\/[a-z0-9-]+\./i.test(sw)) {
    erros.push('sw.js referencia URL externa');
  }
  return erros;
}

// O vercel.json precisa mandar Cache-Control: no-cache para /sw.js; sem isso o
// navegador pode ficar com um service worker velho (F0-09b).
export function erroDeCacheDoSw(json) {
  const regra = (json.headers ?? []).find(
    (candidata) => candidata.source === '/sw.js',
  );
  const cabecalho = regra?.headers.find(
    (candidato) => candidato.key === 'Cache-Control',
  );
  return cabecalho?.value === 'no-cache'
    ? undefined
    : 'vercel.json sem Cache-Control: no-cache para /sw.js';
}

// Devolve a lista de erros; com escrever, regrava a CSP em caminhoJson.
export function verificar(dist, caminhoJson, escrever = false) {
  const json = JSON.parse(readFileSync(caminhoJson, 'utf8'));
  const { csp, erros } = cspDoDist(dist);
  const atual = cspDeVercelJson(json);
  if (!atual) {
    erros.push('vercel.json sem cabeçalho Content-Security-Policy');
  } else if (escrever) {
    atual.value = csp;
    writeFileSync(caminhoJson, `${JSON.stringify(json, null, 2)}\n`);
  } else if (atual.value !== csp) {
    erros.push(
      'CSP de vercel.json não bate com os textos inline do build. Rode: node scripts/verificar-dist.mjs --escrever',
    );
  }
  for (const url of urlsDesconhecidas(urlsDoDist(dist))) {
    erros.push(`URL externa no dist: ${url}`);
  }
  const comCatalogo = erroDeCatalogo(dist);
  if (comCatalogo) erros.push(comCatalogo);
  erros.push(...errosDoSw(dist));
  const semCache = erroDeCacheDoSw(json);
  if (semCache) erros.push(semCache);
  return erros;
}

function principal() {
  const erros = verificar(
    join(raiz, 'app', 'dist'),
    join(raiz, 'vercel.json'),
    process.argv.includes('--escrever'),
  );
  if (erros.length > 0) {
    process.stderr.write(`${erros.join('\n')}\n`);
    process.exit(1);
  }
  process.stdout.write(
    'dist ok: CSP bate com o build e sem URL externa nova.\n',
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal();
