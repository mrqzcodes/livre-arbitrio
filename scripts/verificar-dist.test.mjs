import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import {
  cspDeVercelJson,
  montarCsp,
  textosInline,
  urlsDesconhecidas,
} from './verificar-dist.mjs';

const hash = (t) =>
  `'sha256-${createHash('sha256').update(t).digest('base64')}'`;

const html =
  '<html><head><script>var a=1;</script><script src="/x.js" defer></script>' +
  '<style id="r">p{margin:0}</style><style>b{top:0}</style></head><body></body></html>';

test('extrai só os scripts e estilos inline', () => {
  const t = textosInline(html);
  assert.deepEqual(t.scripts, ['var a=1;']);
  assert.deepEqual(t.estilos, ['p{margin:0}', 'b{top:0}']);
  assert.equal(t.atributosInline, false);
});

test('detecta style e on* inline', () => {
  assert.equal(textosInline('<div style="top:0"></div>').atributosInline, true);
  assert.equal(textosInline('<a onclick="x()"></a>').atributosInline, true);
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
  const t = textosInline(html);
  const csp = montarCsp({
    scripts: [...t.scripts, ...t.scripts],
    estilos: t.estilos,
  });
  assert.equal(csp.split(hash('var a=1;')).length, 2);
});

test('acha o cabeçalho de CSP no vercel.json', () => {
  const h = { key: 'Content-Security-Policy', value: 'x' };
  assert.equal(cspDeVercelJson({ headers: [{ headers: [h] }] }), h);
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
