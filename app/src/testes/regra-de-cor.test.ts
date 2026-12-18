/// <reference types="node" />
// Os casos abaixo são texto de cor de propósito: é a regra sendo testada.
/* eslint-disable no-restricted-syntax */
import { spawnSync } from 'child_process';
import path from 'path';

const raiz = path.resolve(__dirname, '../../..');
const eslint = path.join(raiz, 'node_modules/eslint/bin/eslint.js');

// Roda o ESLint de verdade, com a configuração do repositório. Não usa a API
// ESLint.lintText porque ela carrega a configuração (ESM) com import dinâmico,
// que o Jest não permite sem --experimental-vm-modules.
function erros(codigo: string, arquivo: string) {
  const resultadoDoEslint = spawnSync(
    process.execPath,
    [
      eslint,
      '--stdin',
      '--stdin-filename',
      path.join(raiz, arquivo),
      '-f',
      'json',
    ],
    { cwd: raiz, input: codigo, encoding: 'utf8' },
  );
  const [resultado] = JSON.parse(resultadoDoEslint.stdout) as [
    { messages: { ruleId: string | null }[] },
  ];
  return resultado.messages.filter(
    (mensagem) => mensagem.ruleId === 'no-restricted-syntax',
  );
}

const componente = 'app/src/ui/componente.tsx';

describe('regra de lint contra cor literal', () => {
  it.each([
    ['hex de 6 dígitos', "export const a = '#A34F40';"],
    ['hex de 3 dígitos', "export const a = '#fff';"],
    ['rgb em texto', "export const a = 'rgb(0, 0, 0)';"],
    ['hsla em texto', "export const a = 'hsla(10, 20%, 30%, 0.5)';"],
    ['rgb em template com valor', 'export const a = `rgb(${x})`;'],
    ['hsla em template com valor', 'export const a = `hsla(${x})`;'],
  ])('barra %s', (_nome, codigo) => {
    expect(erros(codigo, componente)).not.toHaveLength(0);
  });

  it.each([
    ['texto com # e dígitos', 'export const a = `Registro #123`;'],
    ['rota com âncora', 'export const a = `/pagina#feed`;'],
    ['texto comum', "export const a = 'Meu diário';"],
    ['cor vinda do tema', 'export const a = cores.texto;'],
  ])('deixa passar %s', (_nome, codigo) => {
    expect(erros(codigo, componente)).toHaveLength(0);
  });

  it('deixa passar cor literal no arquivo de tokens', () => {
    expect(
      erros("export const a = '#FCFAF5';", 'app/src/ui/tokens.ts'),
    ).toHaveLength(0);
  });
});
