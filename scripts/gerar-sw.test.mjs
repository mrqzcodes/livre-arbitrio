import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import vm from 'node:vm';
import { caminhoPublico, gerar, listaDoDist } from './gerar-sw.mjs';

function criarDist() {
  const dist = mkdtempSync(join(tmpdir(), 'dist-sw-'));
  mkdirSync(join(dist, '_expo', 'static', 'js'), { recursive: true });
  mkdirSync(join(dist, 'meu-diario'));
  writeFileSync(join(dist, 'index.html'), '<html>i</html>');
  mkdirSync(join(dist, '(areas)'));
  writeFileSync(join(dist, '(areas)', 'x.html'), '<html>g</html>');
  writeFileSync(join(dist, 'meu-diario', 'x.html'), '<html>x</html>');
  writeFileSync(join(dist, 'meu-diario', 'index.html'), '<html>m</html>');
  writeFileSync(join(dist, '+not-found.html'), '<html>404</html>');
  writeFileSync(join(dist, '_expo', '.routes.json'), '{}');
  writeFileSync(join(dist, '_expo', 'static', 'js', 'a.js'), 'a');
  writeFileSync(join(dist, '_expo', 'static', 'js', 'a.js.map'), 'mapa');
  return dist;
}

test('caminhos públicos seguem o cleanUrls', () => {
  assert.equal(caminhoPublico('index.html'), '/');
  assert.equal(caminhoPublico('meu-diario/x.html'), '/meu-diario/x');
  assert.equal(caminhoPublico('meu-diario/index.html'), '/meu-diario');
  assert.equal(
    caminhoPublico('(areas)/meu-diario/index.html'),
    '/(areas)/meu-diario',
  );
  assert.equal(caminhoPublico('+not-found.html'), '/+not-found');
  assert.equal(caminhoPublico('_expo/a b.js'), '/_expo/a%20b.js');
});

test('lista sem sw.js nem .map, e a versão muda com o conteúdo', () => {
  const dist = criarDist();
  writeFileSync(join(dist, 'sw.js'), 'velho');
  const antes = listaDoDist(dist);
  assert.deepEqual(antes.caminhos, [
    '/_expo/static/js/a.js',
    '/',
    '/meu-diario',
    '/meu-diario/x',
  ]);
  writeFileSync(join(dist, '_expo', 'static', 'js', 'a.js'), 'b');
  assert.notEqual(listaDoDist(dist).versao, antes.versao);
});

test('sw.js gerado não cita /api/ nem URL externa e não toca no IndexedDB', () => {
  const sw = gerar(criarDist());
  assert.ok(!sw.includes('/api/'));
  assert.ok(!/https?:\/\//.test(sw));
  assert.ok(!/indexedDB|Clear-Site-Data/.test(sw));
});

// Roda o sw.js num sandbox com cache falso e confere o comportamento.
function rodar(sw, origem = 'https://app.test') {
  const ouvintes = {};
  const caches = new Map();
  const fabrica = {
    open: async (nome) => {
      if (!caches.has(nome)) caches.set(nome, new Map());
      const cache = caches.get(nome);
      return {
        put: async (chave, valor) => cache.set(chave, valor),
        match: async (chave) => cache.get(chave),
      };
    },
    keys: async () => [...caches.keys()],
    has: async (nome) => caches.has(nome),
    match: async (chave) =>
      [...caches.values()].find((cache) => cache.has(chave))?.get(chave),
    delete: async (nome) => caches.delete(nome),
  };
  const pedidos = [];
  const requisicoes = [];
  const janelas = [];
  const trocas = [];
  const contexto = {
    self: {
      skipWaiting: async () => trocas.push('skipWaiting'),
      clients: {
        // Como no navegador: sem includeUncontrolled, a janela sem worker some.
        matchAll: async (opcoes) =>
          janelas.filter(
            (janela) => opcoes?.includeUncontrolled || !janela.semWorker,
          ),
        claim: async () => trocas.push('claim'),
      },
      location: { origin: origem },
      addEventListener: (tipo, ouvinte) => (ouvintes[tipo] = ouvinte),
    },
    caches: fabrica,
    URL,
    Request: class {
      constructor(endereco, opcoes) {
        this.url = endereco;
        this.opcoes = opcoes;
      }
    },
    Response: { error: () => 'erro' },
    fetch: async (pedido) => {
      pedidos.push(pedido.url ?? pedido);
      requisicoes.push(pedido);
      return { ok: true, redirected: false, corpo: pedido.url ?? pedido };
    },
  };
  vm.runInNewContext(sw, contexto);
  const disparar = async (tipo, extra = {}) => {
    let promessa;
    await ouvintes[tipo]({
      waitUntil: (promessaDoEvento) => (promessa = promessaDoEvento),
      respondWith: (promessaDoEvento) => (promessa = promessaDoEvento),
      ...extra,
    });
    return promessa === undefined ? undefined : promessa;
  };
  return { caches, pedidos, requisicoes, disparar, contexto, janelas, trocas };
}

test('instala a lista, serve do cache e ignora /api/, POST e outra origem', async () => {
  const sw = gerar(criarDist());
  const { caches, pedidos, disparar } = rodar(sw);
  await disparar('install');
  const [nome] = caches.keys();
  assert.match(nome, /^la-[0-9a-f]{16}$/);
  assert.deepEqual([...caches.get(nome).keys()].sort(), [
    '/',
    '/_expo/static/js/a.js',
    '/meu-diario',
    '/meu-diario/x',
  ]);
  const totalDePedidos = pedidos.length;
  const pedido = (url, extra = {}) => ({
    request: { url, method: 'GET', mode: 'no-cors', ...extra },
  });
  const resposta = await disparar(
    'fetch',
    pedido('https://app.test/meu-diario/x/'),
  );
  assert.equal(resposta.corpo, '/meu-diario/x');
  assert.equal(pedidos.length, totalDePedidos);
  for (const pedidoIgnorado of [
    pedido('https://app.test/api/analise'),
    pedido('https://app.test/', { method: 'POST' }),
    pedido('https://outro.test/_expo/static/js/a.js'),
    pedido('https://app.test/qualquer', { mode: 'cors' }),
  ]) {
    let respondeu = false;
    await rodar(sw).disparar('fetch', {
      ...pedidoIgnorado,
      respondWith: () => (respondeu = true),
    });
    assert.equal(respondeu, false);
  }
  for (const [, cache] of caches)
    assert.ok(![...cache.keys()].some((chave) => chave.startsWith('/api')));
});

test('navegação fora da lista: rede; sem rede, a página inicial', async () => {
  const sw = gerar(criarDist());
  const ambiente = rodar(sw);
  await ambiente.disparar('install');
  ambiente.contexto.fetch = async () => {
    throw new Error('offline');
  };
  const resposta = await ambiente.disparar('fetch', {
    request: {
      url: 'https://app.test/rota-nova',
      method: 'GET',
      mode: 'navigate',
    },
  });
  assert.equal(resposta.corpo, '/');
});

async function comVersaoAnterior() {
  const ambiente = rodar(gerar(criarDist()));
  const anterior = await ambiente.contexto.caches.open('la-anterior');
  await anterior.put('/_expo/static/js/velho.js', { corpo: 'velho' });
  await (await ambiente.contexto.caches.open('outro')).put('/', 1);
  await ambiente.disparar('install');
  return ambiente;
}

// O `disparar` devolve o que o ouvinte passou por último a waitUntil ou
// respondWith; aqui interessa só o waitUntil da limpeza.
async function abrirJanela(ambiente, rota = '/') {
  let limpeza;
  await ambiente.disparar('fetch', {
    request: {
      url: `https://app.test${rota}`,
      method: 'GET',
      mode: 'navigate',
    },
    waitUntil: (promessa) => (limpeza = promessa),
    respondWith: () => {},
  });
  await limpeza;
}

test('assume assim que instala; instalação que falha não assume', async () => {
  const ambiente = await comVersaoAnterior();
  assert.deepEqual(ambiente.trocas, ['skipWaiting']);
  assert.ok(ambiente.caches.has('la-anterior'));
  const comFalha = rodar(gerar(criarDist()));
  comFalha.contexto.fetch = async () => ({ ok: false });
  await assert.rejects(comFalha.disparar('install'));
  assert.deepEqual(comFalha.trocas, []);
});

test('com janela aberta, o cache anterior fica e serve o arquivo que a publicação nova não tem', async () => {
  const ambiente = await comVersaoAnterior();
  ambiente.janelas.push({});
  await abrirJanela(ambiente);
  assert.ok(ambiente.caches.has('la-anterior'));
  ambiente.contexto.fetch = async () => ({ ok: false, corpo: '404' });
  const { resposta } = await responde(ambiente, {
    request: {
      url: 'https://app.test/_expo/static/js/velho.js',
      method: 'GET',
      mode: 'no-cors',
    },
  });
  assert.equal(resposta.corpo, 'velho');
});

test('abertura sem janela apaga só os caches do app anteriores a este', async () => {
  const ambiente = await comVersaoAnterior();
  await ambiente.contexto.caches.open('la-instalando');
  await abrirJanela(ambiente);
  assert.ok(!ambiente.caches.has('la-anterior'));
  assert.ok(ambiente.caches.has('la-instalando'));
  assert.ok(ambiente.caches.has('outro'));
  assert.equal(ambiente.caches.size, 3);
});

test('ao ativar, passa a controlar as abas abertas', async () => {
  const ambiente = rodar(gerar(criarDist()));
  await ambiente.disparar('activate');
  assert.deepEqual(ambiente.trocas, ['claim']);
});

test('instalação que falha não apaga o cache de mesmo nome que já existia', async () => {
  const ambiente = rodar(gerar(criarDist()));
  await ambiente.disparar('install');
  const [nome] = ambiente.caches.keys();
  ambiente.contexto.fetch = async () => ({ ok: false });
  await assert.rejects(ambiente.disparar('install'));
  assert.equal(ambiente.caches.get(nome)?.size, 4);
});

test('a aba ainda sem worker também segura o cache anterior', async () => {
  const ambiente = await comVersaoAnterior();
  ambiente.janelas.push({ semWorker: true });
  await abrirJanela(ambiente);
  assert.ok(ambiente.caches.has('la-anterior'));
});

test('sem o próprio cache na lista, a limpeza não apaga nada', async () => {
  const ambiente = await comVersaoAnterior();
  const [proprio] = [...ambiente.caches.keys()].slice(-1);
  ambiente.caches.delete(proprio);
  // Rota fora da lista: a resposta não reabre o cache.
  await abrirJanela(ambiente, '/rota-nova');
  assert.deepEqual([...ambiente.caches.keys()], ['la-anterior', 'outro']);
});

test('só navegação limpa os caches anteriores', async () => {
  const ambiente = await comVersaoAnterior();
  let esperou = false;
  await ambiente.disparar('fetch', {
    request: {
      url: 'https://app.test/_expo/static/js/a.js',
      method: 'GET',
      mode: 'no-cors',
    },
    waitUntil: () => (esperou = true),
    respondWith: () => {},
  });
  assert.equal(esperou, false);
  assert.ok(ambiente.caches.has('la-anterior'));
});

test('o arquivo de /assets/ de uma versão anterior vem do cache dela', async () => {
  const ambiente = await comVersaoAnterior();
  const anterior = await ambiente.contexto.caches.open('la-anterior');
  await anterior.put('/assets/velho.png', { corpo: 'imagem velha' });
  const { resposta } = await responde(ambiente, {
    request: {
      url: 'https://app.test/assets/velho.png',
      method: 'GET',
      mode: 'no-cors',
    },
  });
  assert.equal(resposta.corpo, 'imagem velha');
});

const navegar = (url) => ({
  request: { url, method: 'GET', mode: 'navigate' },
});

async function responde(ambiente, evento) {
  let respondeu = false;
  let promessa;
  await ambiente.disparar('fetch', {
    ...evento,
    respondWith: (promessaDoEvento) => {
      respondeu = true;
      promessa = promessaDoEvento;
    },
  });
  return { respondeu, resposta: await promessa };
}

test('instalação falha se um arquivo não vem (versão não fica pela metade)', async () => {
  const sw = gerar(criarDist());
  const ambiente = rodar(sw);
  ambiente.contexto.fetch = async () => ({ ok: false });
  await assert.rejects(ambiente.disparar('install'));
  assert.equal(ambiente.caches.size, 0);
});

test('um único arquivo falhando apaga o cache da versão', async () => {
  const ambiente = rodar(gerar(criarDist()));
  ambiente.contexto.fetch = async (pedidoRecebido) => ({
    ok: pedidoRecebido.url !== '/meu-diario/x',
  });
  await assert.rejects(ambiente.disparar('install'));
  assert.equal(ambiente.caches.size, 0);
});

test('resposta redirecionada falha a instalação', async () => {
  const ambiente = rodar(gerar(criarDist()));
  ambiente.contexto.fetch = async () => ({ ok: true, redirected: true });
  await assert.rejects(ambiente.disparar('install'));
  assert.equal(ambiente.caches.size, 0);
});

test('a instalação pede cada arquivo com cache: reload', async () => {
  const ambiente = rodar(gerar(criarDist()));
  await ambiente.disparar('install');
  assert.equal(ambiente.requisicoes.length, 4);
  for (const requisicao of ambiente.requisicoes)
    assert.equal(JSON.stringify(requisicao.opcoes), '{"cache":"reload"}');
});

test('as fontes, immutable no vercel.json, vêm do cache do navegador: não baixam duas vezes', async () => {
  const dist = criarDist();
  mkdirSync(join(dist, 'fontes'));
  writeFileSync(join(dist, 'fontes', 'Serifada.woff2'), 'x');
  const ambiente = rodar(gerar(dist));
  await ambiente.disparar('install');
  const daFonte = ambiente.requisicoes.find(
    ({ url }) => url === '/fontes/Serifada.woff2',
  );
  assert.equal(daFonte.opcoes.cache, 'default');
  const { headers } = JSON.parse(
    readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'),
  );
  const regra = headers.find(({ source }) => source.startsWith('/fontes/'));
  assert.match(regra.headers[0].value, /immutable/);
});

test('a fonte que vem errada da cópia do navegador é pedida de novo à rede antes de falhar', async () => {
  for (const errada of [
    { ok: false, redirected: false },
    { ok: true, redirected: true },
  ]) {
    const dist = criarDist();
    mkdirSync(join(dist, 'fontes'));
    writeFileSync(join(dist, 'fontes', 'Serifada.woff2'), 'x');
    const ambiente = rodar(gerar(dist));
    const daFonte = [];
    ambiente.contexto.fetch = async (pedido) => {
      if (pedido.url === '/fontes/Serifada.woff2') {
        daFonte.push(pedido.opcoes.cache);
        if (pedido.opcoes.cache === 'default') return errada;
      }
      return { ok: true, redirected: false, corpo: pedido.url };
    };
    await ambiente.disparar('install');
    assert.deepEqual(daFonte, ['default', 'reload']);
    const [cache] = ambiente.caches.values();
    assert.equal(
      cache.get('/fontes/Serifada.woff2').corpo,
      '/fontes/Serifada.woff2',
    );
  }
});

test('a fonte boa na cópia do navegador não é pedida de novo', async () => {
  const dist = criarDist();
  mkdirSync(join(dist, 'fontes'));
  writeFileSync(join(dist, 'fontes', 'Serifada.woff2'), 'x');
  const ambiente = rodar(gerar(dist));
  await ambiente.disparar('install');
  assert.equal(
    ambiente.pedidos.filter((url) => url === '/fontes/Serifada.woff2').length,
    1,
  );
});

test('a fonte que falha também na rede falha a instalação, sem cache pela metade', async () => {
  const dist = criarDist();
  mkdirSync(join(dist, 'fontes'));
  writeFileSync(join(dist, 'fontes', 'Serifada.woff2'), 'x');
  const ambiente = rodar(gerar(dist));
  const daFonte = [];
  ambiente.contexto.fetch = async (pedido) => {
    if (pedido.url !== '/fontes/Serifada.woff2')
      return { ok: true, redirected: false };
    daFonte.push(pedido.opcoes.cache);
    return { ok: false, redirected: false };
  };
  await assert.rejects(ambiente.disparar('install'));
  assert.deepEqual(daFonte, ['default', 'reload']);
  assert.equal(ambiente.caches.size, 0);
});

test('o arquivo que não é fonte não é pedido duas vezes', async () => {
  const ambiente = rodar(gerar(criarDist()));
  ambiente.contexto.fetch = async (pedido) => {
    ambiente.pedidos.push(pedido.url);
    return { ok: pedido.url !== '/meu-diario/x', redirected: false };
  };
  await assert.rejects(ambiente.disparar('install'));
  assert.equal(
    ambiente.pedidos.filter((url) => url === '/meu-diario/x').length,
    1,
  );
});

// O build copia as imagens do @react-navigation/elements (voltar, busca,
// fechar) para dentro de expo-router. O app não as mostra em tela nenhuma: as
// telas têm cabeçalho e botões próprios, com ícones da Lucide. Por isso ficam
// fora do cache, e as fontes e o entry-*.js, dentro.
test('as imagens de react-navigation que o build gera ficam fora do cache; as fontes em uso e o entry-*.js, dentro', () => {
  const dist = criarDist();
  const imagens = join(
    dist,
    'assets',
    '_node_modules',
    'expo-router',
    'assets',
    'react-navigation',
    'elements',
  );
  mkdirSync(imagens, { recursive: true });
  mkdirSync(join(dist, 'fontes'));
  mkdirSync(join(dist, '_expo', 'static', 'js', 'web'));
  const arquivos = [
    join(imagens, 'back-icon.35ba0eaec5a4f5ed12ca16fabeae451d.png'),
    join(imagens, 'clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@2x.png'),
    join(dist, 'fontes', 'SourceSerif4Variable-Roman.ttf.woff2'),
    join(dist, 'fontes', 'SourceSans3VF-Upright.ttf.woff2'),
    join(dist, '_expo', 'static', 'js', 'web', 'entry-7104afa1a8a8.js'),
  ];
  for (const arquivo of arquivos) writeFileSync(arquivo, 'x');
  const { caminhos } = listaDoDist(dist);
  for (const caminho of [
    '/fontes/SourceSerif4Variable-Roman.ttf.woff2',
    '/fontes/SourceSans3VF-Upright.ttf.woff2',
    '/_expo/static/js/web/entry-7104afa1a8a8.js',
  ])
    assert.ok(caminhos.includes(caminho), caminho);
  assert.deepEqual(
    caminhos.filter((caminho) => caminho.includes('react-navigation')),
    [],
  );
  gerar(dist);
  for (const arquivo of arquivos) assert.ok(existsSync(arquivo));
});

test('/+not-found, /404 e .routes.json não entram na lista do sw.js', () => {
  const dist = criarDist();
  const antes = listaDoDist(dist);
  // A Vercel responde /404 com status 404, e a instalação falharia.
  writeFileSync(join(dist, '404.html'), '<html>404</html>');
  assert.deepEqual(listaDoDist(dist), antes);
  const sw = gerar(dist);
  assert.ok(!sw.includes('not-found'));
  assert.ok(!sw.includes('routes.json'));
});

test('catálogo, mapa de rotas, imagens do expo-router e licenças ficam publicados, fora do cache', () => {
  const dist = criarDist();
  const antes = listaDoDist(dist);
  const imagens = join(
    dist,
    'assets',
    '_node_modules',
    'expo-router',
    'assets',
  );
  mkdirSync(imagens, { recursive: true });
  mkdirSync(join(dist, 'fontes'));
  mkdirSync(join(dist, 'icones'));
  const fora = [
    join(dist, 'catalogo.html'),
    join(dist, '_sitemap.html'),
    join(dist, '_expo', 'static', 'js', 'web', 'catalogo-d5b2.js'),
    join(imagens, 'sitemap.412d.png'),
    join(dist, 'fontes', 'OFL-source-serif-4.md'),
    join(dist, 'icones', 'LICENSE-lucide.txt'),
  ];
  mkdirSync(join(dist, '_expo', 'static', 'js', 'web'));
  for (const arquivo of fora) writeFileSync(arquivo, 'x');
  assert.deepEqual(listaDoDist(dist), antes);
  gerar(dist);
  for (const arquivo of fora) assert.ok(existsSync(arquivo));
  // A fonte e a rota com nome parecido continuam no cache.
  writeFileSync(join(dist, 'fontes', 'Serifada.woff2'), 'x');
  writeFileSync(join(dist, 'catalogo-novo.html'), 'x');
  const { caminhos } = listaDoDist(dist);
  assert.ok(caminhos.includes('/fontes/Serifada.woff2'));
  assert.ok(caminhos.includes('/catalogo-novo'));
});

test('a licença dos ícones publicada é a do pacote lucide-react-native, com a parte do Feather', () => {
  const publicada = readFileSync(
    new URL('../app/public/icones/LICENSE-lucide.txt', import.meta.url),
    'utf8',
  );
  const textoDoPacote = readFileSync(
    new URL('../node_modules/lucide-react-native/LICENSE', import.meta.url),
    'utf8',
  );
  assert.equal(publicada, textoDoPacote);
  assert.match(publicada, /ISC License/);
  assert.match(publicada, /Cole Bemis/);
});

test('caminho da lista fora do cache vai à rede', async () => {
  const ambiente = rodar(gerar(criarDist()));
  const { respondeu, resposta } = await responde(ambiente, {
    request: {
      url: 'https://app.test/meu-diario/x',
      method: 'GET',
      mode: 'cors',
    },
  });
  assert.equal(respondeu, true);
  assert.equal(resposta.corpo, 'https://app.test/meu-diario/x');
});

test('navegação online fora da lista vai à rede', async () => {
  const ambiente = rodar(gerar(criarDist()));
  await ambiente.disparar('install');
  const { resposta } = await responde(
    ambiente,
    navegar('https://app.test/rota-nova'),
  );
  assert.equal(resposta.corpo, 'https://app.test/rota-nova');
});

test('navegação offline a caminho da lista vem do cache', async () => {
  const ambiente = rodar(gerar(criarDist()));
  await ambiente.disparar('install');
  ambiente.contexto.fetch = async () => {
    throw new Error('offline');
  };
  const { resposta } = await responde(
    ambiente,
    navegar('https://app.test/meu-diario'),
  );
  assert.equal(resposta.corpo, '/meu-diario');
});

test('navegação a /api/x offline não é interceptada', async () => {
  const ambiente = rodar(gerar(criarDist()));
  await ambiente.disparar('install');
  ambiente.contexto.fetch = async () => {
    throw new Error('offline');
  };
  for (const endereco of ['https://app.test/api/x', 'https://app.test/api']) {
    const { respondeu } = await responde(ambiente, navegar(endereco));
    assert.equal(respondeu, false);
  }
});

test('query string usa a chave do caminho e não cria chave nova', async () => {
  const ambiente = rodar(gerar(criarDist()));
  await ambiente.disparar('install');
  const [nome] = ambiente.caches.keys();
  const antes = [...ambiente.caches.get(nome).keys()].sort();
  const { resposta } = await responde(ambiente, {
    request: {
      url: 'https://app.test/meu-diario/x?a=1',
      method: 'GET',
      mode: 'cors',
    },
  });
  assert.equal(resposta.corpo, '/meu-diario/x');
  assert.deepEqual([...ambiente.caches.get(nome).keys()].sort(), antes);
});
