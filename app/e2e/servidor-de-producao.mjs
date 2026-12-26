// Serve app/dist como a Vercel: cleanUrls, o 404.html com status 404 para um
// endereço que não existe e os cabeçalhos do vercel.json, inclusive a CSP. Só
// para o Playwright (QA-01); lê o vercel.json a cada subida, então a CSP testada
// é sempre a publicada.
// shortcut: não imita rewrites nem Range; sobe só no localhost, quando o
// Playwright precisar de /api, trocar por um servidor de verdade.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..', '..');
const pastaDoSite = join(raiz, process.env.PASTA_DO_SITE ?? 'app/dist');
const porta = Number(process.env.PORTA_E2E ?? 4173);

const regrasDeCabecalho = JSON.parse(
  readFileSync(join(raiz, 'vercel.json'), 'utf8'),
).headers.map((regra) => ({
  padrao: new RegExp(`^${regra.source}$`),
  cabecalhos: regra.headers,
}));

const tiposDeConteudo = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function arquivoDaRota(caminho) {
  const limpo = normalize(decodeURIComponent(caminho)).replace(
    /^(\.\.[/\\])+/,
    '',
  );
  const candidatos = [limpo, `${limpo}.html`, join(limpo, 'index.html')];
  for (const candidato of candidatos) {
    const completo = join(pastaDoSite, candidato);
    if (
      completo.startsWith(pastaDoSite + sep) &&
      existsSync(completo) &&
      statSync(completo).isFile()
    ) {
      return completo;
    }
  }
  return undefined;
}

createServer((requisicao, resposta) => {
  let caminho;
  let arquivo;
  try {
    caminho = new URL(requisicao.url, 'http://localhost').pathname;
    arquivo = arquivoDaRota(caminho);
  } catch {
    // Endereço malformado (/%zz, //): responde 400 sem derrubar o servidor.
    resposta.statusCode = 400;
    resposta.end();
    return;
  }
  const achado = arquivo ?? arquivoDaRota('/404.html');
  for (const regra of regrasDeCabecalho) {
    if (!regra.padrao.test(caminho)) continue;
    for (const { key, value } of regra.cabecalhos) {
      resposta.setHeader(key, value);
    }
  }
  resposta.statusCode = arquivo ? 200 : 404;
  resposta.setHeader(
    'Content-Type',
    tiposDeConteudo[extname(achado ?? '')] ?? 'application/octet-stream',
  );
  resposta.end(achado && readFileSync(achado));
}).listen(porta, '127.0.0.1');
