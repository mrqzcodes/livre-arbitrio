import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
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

test('sw.js gerado não cita /api/ nem URL externa e não usa skipWaiting', () => {
  const sw = gerar(criarDist());
  assert.ok(!sw.includes('/api/'));
  assert.ok(!/https?:\/\//.test(sw));
  assert.ok(!sw.includes('skipWaiting'));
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
    delete: async (nome) => caches.delete(nome),
  };
  const pedidos = [];
  const requisicoes = [];
  const contexto = {
    self: {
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
  return { caches, pedidos, requisicoes, disparar, contexto };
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

test('ativar apaga só os caches antigos do app', async () => {
  const sw = gerar(criarDist());
  const ambiente = rodar(sw);
  await (await ambiente.contexto.caches.open('la-antigo')).put('/', 1);
  await (await ambiente.contexto.caches.open('outro')).put('/', 1);
  await ambiente.disparar('install');
  await ambiente.disparar('activate');
  assert.ok(!ambiente.caches.has('la-antigo'));
  assert.ok(ambiente.caches.has('outro'));
  assert.equal(ambiente.caches.size, 2);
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

test('/+not-found e .routes.json não entram na lista do sw.js', () => {
  const sw = gerar(criarDist());
  assert.ok(!sw.includes('not-found'));
  assert.ok(!sw.includes('routes.json'));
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
