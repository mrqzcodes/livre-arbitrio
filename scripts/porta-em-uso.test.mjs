import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { portaEmUso } from './porta-em-uso.mjs';

test('portaEmUso: true com servidor na porta, false depois de fechado', async () => {
  const servidor = createServer((_requisicao, resposta) => resposta.end());
  await new Promise((pronto) => servidor.listen(0, '127.0.0.1', pronto));
  const { port: porta } = servidor.address();
  assert.equal(await portaEmUso(porta), true);
  await new Promise((pronto) => servidor.close(pronto));
  assert.equal(await portaEmUso(porta), false);
});
