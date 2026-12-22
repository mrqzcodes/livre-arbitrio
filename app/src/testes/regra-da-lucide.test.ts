/// <reference types="node" />
import { spawnSync } from 'child_process';
import path from 'path';

const raiz = path.resolve(__dirname, '../../..');
const eslint = path.join(raiz, 'node_modules/eslint/bin/eslint.js');

// Roda o ESLint de verdade, como em regra-de-cor.test.ts.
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
    (mensagem) => mensagem.ruleId === 'no-restricted-imports',
  );
}

describe('regra de lint contra o índice da Lucide', () => {
  it.each([
    'app/src/ui/componente.tsx',
    'app/src/telas/tela.tsx',
    'app/src/dados/modulo.ts',
  ])('barra o índice do pacote em %s', (arquivo) => {
    expect(
      erros("export { Sun } from 'lucide-react-native';", arquivo),
    ).not.toHaveLength(0);
    expect(
      erros("import { Sun } from 'lucide-react-native';\nSun;", arquivo),
    ).not.toHaveLength(0);
  });

  it('deixa passar o arquivo de cada ícone', () => {
    expect(
      erros(
        "import Sol from 'lucide-react-native/icons/sun';\nSol;",
        'app/src/ui/componente.tsx',
      ),
    ).toHaveLength(0);
  });
});
