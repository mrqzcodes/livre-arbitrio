import { readFileSync } from 'node:fs';
import { get } from 'node:http';
import { expect, test } from './apoio.mjs';

const cspDoVercel = JSON.parse(
  readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'),
).headers[0].headers.find(({ key }) => key === 'Content-Security-Policy').value;

// O cliente do Playwright reescreve endereços estranhos; o http cru, não.
function statusDoCaminho(baseURL, caminho) {
  const { hostname, port } = new URL(baseURL);
  return new Promise((resolver, rejeitar) => {
    get({ hostname, port, path: caminho }, (resposta) => {
      resposta.resume();
      resolver(resposta.statusCode);
    }).on('error', rejeitar);
  });
}

test('a raiz traz a mesma CSP do vercel.json', async ({ request }) => {
  const resposta = await request.get('/');
  expect(resposta.headers()['content-security-policy']).toBe(cspDoVercel);
});

test('script inline sem hash é bloqueado e entra nos problemas do console', async ({
  page: pagina,
  problemasDoConsole,
}) => {
  await pagina.goto('/');
  const diretivaViolada = await pagina.evaluate(
    () =>
      new Promise((resolver) => {
        document.addEventListener('securitypolicyviolation', (evento) =>
          resolver(evento.effectiveDirective),
        );
        const script = document.createElement('script');
        script.textContent = 'window.executou = true';
        document.head.append(script);
      }),
  );
  expect(diretivaViolada).toBe('script-src-elem');
  expect(await pagina.evaluate(() => window.executou)).toBeUndefined();
  await expect
    .poll(() => problemasDoConsole.join('\n'))
    .toContain('Content Security Policy');
  problemasDoConsole.length = 0; // provocado de propósito
});

test('endereço malformado responde 400 e o servidor segue de pé', async ({
  baseURL,
}) => {
  expect(await statusDoCaminho(baseURL, '/%zz')).toBe(400);
  expect(await statusDoCaminho(baseURL, '//')).toBe(400);
  expect(await statusDoCaminho(baseURL, '/')).toBe(200);
});
