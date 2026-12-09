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
      const c = caches.get(nome);
      return { put: async (k, v) => c.set(k, v), match: async (k) => c.get(k) };
    },
    keys: async () => [...caches.keys()],
    delete: async (n) => caches.delete(n),
  };
  const pedidos = [];
  const requisicoes = [];
  const contexto = {
    self: {
      location: { origin: origem },
      addEventListener: (t, f) => (ouvintes[t] = f),
    },
    caches: fabrica,
    URL,
    Request: class {
      constructor(u, opcoes) {
        this.url = u;
        this.opcoes = opcoes;
      }
    },
    Response: { error: () => 'erro' },
    fetch: async (p) => {
      pedidos.push(p.url ?? p);
      requisicoes.push(p);
      return { ok: true, redirected: false, corpo: p.url ?? p };
    },
  };
  vm.runInNewContext(sw, contexto);
  const disparar = async (tipo, extra = {}) => {
    let promessa;
    await ouvintes[tipo]({
      waitUntil: (p) => (promessa = p),
      respondWith: (p) => (promessa = p),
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
  const n = pedidos.length;
  const pedido = (url, extra = {}) => ({
    request: { url, method: 'GET', mode: 'no-cors', ...extra },
  });
  const r = await disparar('fetch', pedido('https://app.test/meu-diario/x/'));
  assert.equal(r.corpo, '/meu-diario/x');
  assert.equal(pedidos.length, n);
  for (const e of [
    pedido('https://app.test/api/analise'),
    pedido('https://app.test/', { method: 'POST' }),
    pedido('https://outro.test/_expo/static/js/a.js'),
    pedido('https://app.test/qualquer', { mode: 'cors' }),
  ]) {
    let respondeu = false;
    await rodar(sw).disparar('fetch', {
      ...e,
      respondWith: () => (respondeu = true),
    });
    assert.equal(respondeu, false);
  }
  for (const [, c] of caches)
    assert.ok(![...c.keys()].some((k) => k.startsWith('/api')));
});

test('navegação fora da lista: rede; sem rede, a página inicial', async () => {
  const sw = gerar(criarDist());
  const r = rodar(sw);
  await r.disparar('install');
  r.contexto.fetch = async () => {
    throw new Error('offline');
  };
  const res = await r.disparar('fetch', {
    request: {
      url: 'https://app.test/rota-nova',
      method: 'GET',
      mode: 'navigate',
    },
  });
  assert.equal(res.corpo, '/');
});

test('ativar apaga só os caches antigos do app', async () => {
  const sw = gerar(criarDist());
  const r = rodar(sw);
  await (await r.contexto.caches.open('la-antigo')).put('/', 1);
  await (await r.contexto.caches.open('outro')).put('/', 1);
  await r.disparar('install');
  await r.disparar('activate');
  assert.ok(!r.caches.has('la-antigo'));
  assert.ok(r.caches.has('outro'));
  assert.equal(r.caches.size, 2);
});

const navegar = (url) => ({
  request: { url, method: 'GET', mode: 'navigate' },
});

async function responde(r, e) {
  let respondeu = false;
  let promessa;
  await r.disparar('fetch', {
    ...e,
    respondWith: (p) => {
      respondeu = true;
      promessa = p;
    },
  });
  return { respondeu, res: await promessa };
}

test('instalação falha se um arquivo não vem (versão não fica pela metade)', async () => {
  const sw = gerar(criarDist());
  const r = rodar(sw);
  r.contexto.fetch = async () => ({ ok: false });
  await assert.rejects(r.disparar('install'));
  assert.equal(r.caches.size, 0);
});

test('um único arquivo falhando apaga o cache da versão', async () => {
  const r = rodar(gerar(criarDist()));
  r.contexto.fetch = async (p) => ({ ok: p.url !== '/meu-diario/x' });
  await assert.rejects(r.disparar('install'));
  assert.equal(r.caches.size, 0);
});

test('resposta redirecionada falha a instalação', async () => {
  const r = rodar(gerar(criarDist()));
  r.contexto.fetch = async () => ({ ok: true, redirected: true });
  await assert.rejects(r.disparar('install'));
  assert.equal(r.caches.size, 0);
});

test('a instalação pede cada arquivo com cache: reload', async () => {
  const r = rodar(gerar(criarDist()));
  await r.disparar('install');
  assert.equal(r.requisicoes.length, 4);
  for (const q of r.requisicoes)
    assert.equal(JSON.stringify(q.opcoes), '{"cache":"reload"}');
});

test('/+not-found e .routes.json não entram na lista do sw.js', () => {
  const sw = gerar(criarDist());
  assert.ok(!sw.includes('not-found'));
  assert.ok(!sw.includes('routes.json'));
});

test('caminho da lista fora do cache vai à rede', async () => {
  const r = rodar(gerar(criarDist()));
  const { respondeu, res } = await responde(r, {
    request: {
      url: 'https://app.test/meu-diario/x',
      method: 'GET',
      mode: 'cors',
    },
  });
  assert.equal(respondeu, true);
  assert.equal(res.corpo, 'https://app.test/meu-diario/x');
});

test('navegação online fora da lista vai à rede', async () => {
  const r = rodar(gerar(criarDist()));
  await r.disparar('install');
  const { res } = await responde(r, navegar('https://app.test/rota-nova'));
  assert.equal(res.corpo, 'https://app.test/rota-nova');
});

test('navegação offline a caminho da lista vem do cache', async () => {
  const r = rodar(gerar(criarDist()));
  await r.disparar('install');
  r.contexto.fetch = async () => {
    throw new Error('offline');
  };
  const { res } = await responde(r, navegar('https://app.test/meu-diario'));
  assert.equal(res.corpo, '/meu-diario');
});

test('navegação a /api/x offline não é interceptada', async () => {
  const r = rodar(gerar(criarDist()));
  await r.disparar('install');
  r.contexto.fetch = async () => {
    throw new Error('offline');
  };
  for (const u of ['https://app.test/api/x', 'https://app.test/api']) {
    const { respondeu } = await responde(r, navegar(u));
    assert.equal(respondeu, false);
  }
});

test('query string usa a chave do caminho e não cria chave nova', async () => {
  const r = rodar(gerar(criarDist()));
  await r.disparar('install');
  const [nome] = r.caches.keys();
  const antes = [...r.caches.get(nome).keys()].sort();
  const { res } = await responde(r, {
    request: {
      url: 'https://app.test/meu-diario/x?a=1',
      method: 'GET',
      mode: 'cors',
    },
  });
  assert.equal(res.corpo, '/meu-diario/x');
  assert.deepEqual([...r.caches.get(nome).keys()].sort(), antes);
});
