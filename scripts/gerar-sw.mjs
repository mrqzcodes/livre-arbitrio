// Gera app/dist/sw.js depois do `expo export` (F0-09).
// O service worker guarda só os arquivos estáticos do build, para o app abrir
// sem internet depois da primeira visita. Só responde por caminhos da lista
// gerada aqui: nada dinâmico entra no cache.
// Atualização (F0-09c): o worker novo assume assim que termina de instalar
// (skipWaiting) e passa a controlar as abas abertas (clients.claim), sem
// recarregar nenhuma. A recarga que descobre a publicação ainda mostra a versão
// antiga; a nova entra na abertura ou recarga depois que ela foi baixada. Isso
// vale também sobre o worker anterior à F0-09c.
// Aba aberta segue com o código antigo até recarregar e pede arquivos que a
// publicação nova já não tem; por isso o cache anterior fica, e só é apagado
// numa abertura sem nenhuma janela do app aberta. A aba da primeira visita,
// ainda sem worker, precisa do clients.claim() para chegar a esse cache.
//
// Correção urgente de um sw.js com defeito (o navegador pode servir o worker
// antigo até a próxima abertura). Publique um sw.js de emergência, sempre com
// Cache-Control: no-cache, numa destas duas formas:
// 1. o sw.js corrigido, que assume sozinho as abas abertas (skipWaiting e
//    clients.claim). A aba aberta segue com o código antigo até recarregar,
//    mesmo numa correção urgente;
// 2. skipWaiting() no install e, no activate, apagar os caches la-*
//    (caches.keys + caches.delete) e chamar self.registration.unregister(): o
//    app volta a funcionar só pela rede.
// NUNCA use o cabeçalho Clear-Site-Data: "storage": ele apaga o IndexedDB, ou
// seja, o diário da pessoa. Também não há aviso de "versão nova" na interface.
// Uso: node scripts/gerar-sw.mjs
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(fileURLToPath(import.meta.url), '..', '..');

export const PREFIXO_DO_CACHE = 'la-';

function arquivos(pasta) {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((entrada) => {
    const caminho = join(pasta, entrada.name);
    return entrada.isDirectory() ? arquivos(caminho) : [caminho];
  });
}

// Caminho que o navegador pede. Com cleanUrls, a Vercel serve foo.html em /foo
// e responde 308 em /foo.html; resposta redirecionada não serve a navegação,
// então a lista usa o caminho limpo.
export function caminhoPublico(arquivoRelativo) {
  const url = arquivoRelativo.split(sep).join('/');
  const limpo = url
    .replace(/\.html$/, '')
    .replace(/(^|\/)index$/, '')
    .replace(/\/$/, '');
  // O URL normaliza como o navegador (espaço vira %20; + e parênteses ficam).
  return new URL(`/${limpo}`, 'https://x.invalid').pathname;
}

// Publicados, mas fora do cache: a pessoa nunca usa, e cada um pesaria na
// primeira visita. O catálogo só existe em desenvolvimento; o mapa de rotas e
// as imagens são do expo-router; as licenças das fontes e dos ícones só precisam estar no
// site.
const foraDoCache = [
  /^catalogo\.html$/,
  /^_expo\/static\/js\/web\/catalogo-[^/]+\.js$/,
  /^_sitemap\.html$/,
  /^assets\/_node_modules\/expo-router\//,
  /^fontes\/OFL-[^/]+\.md$/,
  /^icones\/LICENSE-[^/]+\.txt$/,
];

// Arquivos do build que o service worker guarda, e a versão do conjunto
// (hash do nome e do conteúdo de cada um).
export function listaDoDist(dist) {
  const hash = createHash('sha256');
  const caminhos = [];
  const ordenados = arquivos(dist)
    .map((caminhoAbsoluto) => relative(dist, caminhoAbsoluto))
    .filter(
      (caminhoRelativo) =>
        caminhoRelativo !== 'sw.js' &&
        !caminhoRelativo.endsWith('.map') &&
        // Secundários: a instalação não pode travar por eles (a página 404 e
        // o mapa de rotas do Expo não são necessários para abrir offline).
        caminhoRelativo !== '+not-found.html' &&
        caminhoRelativo !== '404.html' &&
        basename(caminhoRelativo) !== '.routes.json' &&
        !caminhoRelativo.startsWith(
          '(',
        ) /* grupo de rotas do Expo Router: cópia sem URL própria */ &&
        !foraDoCache.some((padrao) =>
          padrao.test(caminhoRelativo.split(sep).join('/')),
        ),
    )
    .sort();
  for (const caminhoRelativo of ordenados) {
    const publico = caminhoPublico(caminhoRelativo);
    caminhos.push(publico);
    hash
      .update(`${publico}\n`)
      .update(readFileSync(join(dist, caminhoRelativo)));
  }
  return { caminhos, versao: hash.digest('hex').slice(0, 16) };
}

export function montarSw({ caminhos, versao }) {
  return `// Gerado por scripts/gerar-sw.mjs. Não editar.
const CACHE = ${JSON.stringify(`${PREFIXO_DO_CACHE}${versao}`)};
const PREFIXO = ${JSON.stringify(PREFIXO_DO_CACHE)};
const ARQUIVOS = ${JSON.stringify(caminhos)};
const GUARDADOS = new Set(ARQUIVOS);

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    // O cache pode já existir (mesmo conteúdo com sw.js novo, ou volta a uma
    // versão anterior): uma falha só apaga o que esta instalação criou.
    caches.has(CACHE).then((jaExistia) =>
      caches
        .open(CACHE)
        .then((cache) =>
          Promise.all(
            ARQUIVOS.map((caminho) => {
              const pedir = (modo) => fetch(new Request(caminho, { cache: modo }));
              const serve = (resposta) => resposta.ok && !resposta.redirected;
              // As fontes são immutable no vercel.json: a que a página acabou de
              // baixar serve, sem baixar de novo. Se a cópia do navegador não
              // serve (um erro guardado por até um ano), pede de novo à rede.
              const resposta = /^\\/fontes\\//.test(caminho)
                ? pedir('default').then((daCopia) =>
                    serve(daCopia) ? daCopia : pedir('reload'),
                  )
                : pedir('reload');
              return resposta.then((recebida) => {
                if (!serve(recebida)) throw new Error('falha');
                return cache.put(caminho, recebida);
              });
            }),
          ),
        )
        .then(() => self.skipWaiting())
        .catch((erro) =>
          // Nenhum cache novo fica pela metade.
          (jaExistia ? Promise.resolve() : caches.delete(CACHE)).then(() => {
            throw erro;
          }),
        ),
    ),
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(self.clients.claim());
});

// Só sem nenhuma janela aberta é certo que ninguém mais usa uma versão anterior.
// Apaga só os caches criados antes deste: um mais novo está sendo instalado.
// shortcut: quem só recarrega a mesma aba acumula um cache por publicação até a
// próxima abertura; se pesar, a página precisa informar a versão que roda.
function limparAntigos() {
  return self.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then((janelas) => {
      if (janelas.length > 0) return undefined;
      return caches.keys().then((nomes) =>
        Promise.all(
          nomes
            .slice(0, Math.max(nomes.indexOf(CACHE), 0))
            .filter((nome) => nome.startsWith(PREFIXO))
            .map((nome) => caches.delete(nome)),
        ),
      );
    });
}

function caminhoDe(url) {
  const caminho = url.pathname;
  return caminho.length > 1 && caminho.endsWith('/')
    ? caminho.slice(0, -1)
    : caminho;
}

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET') return;
  const url = new URL(pedido.url);
  if (url.origin !== self.location.origin) return;
  const caminho = caminhoDe(url);
  if (caminho.split('/')[1] === 'api') return;
  const doCache = (chave) => caches.open(CACHE).then((cache) => cache.match(chave));
  if (pedido.mode === 'navigate') evento.waitUntil(limparAntigos());
  if (GUARDADOS.has(caminho)) {
    evento.respondWith(
      doCache(caminho).then((achado) => achado || fetch(pedido)),
    );
  } else if (pedido.mode === 'navigate') {
    // Rota fora da lista: rede primeiro; sem rede, a página inicial do app.
    evento.respondWith(
      fetch(pedido).catch(() =>
        doCache('/').then((achado) => achado || Response.error()),
      ),
    );
  } else if (/^\\/(_expo|assets)\\//.test(caminho)) {
    // Arquivo com hash de uma versão anterior, pedido por uma aba aberta antes
    // da troca: está no cache antigo e já não existe no servidor.
    evento.respondWith(
      caches.match(caminho).then((achado) => achado || fetch(pedido)),
    );
  }
});
`;
}

export function gerar(dist) {
  const sw = montarSw(listaDoDist(dist));
  writeFileSync(join(dist, 'sw.js'), sw);
  return sw;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  gerar(join(raiz, 'app', 'dist'));
  process.stdout.write('sw.js gerado em app/dist.\n');
}
