import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    return /\.tsx?$/.test(nome) && !caminho.includes('testes') ? [caminho] : [];
  });
}

// D-09: o aviso só aparece em "Registro guardado" e no registro aberto; não na
// revisão, na linha do tempo, no calendário nem na Evolução.
it('só as duas telas do D-09 usam o aviso de apoio', () => {
  const raiz = join(__dirname, '..', '..');
  const usam = arquivos(raiz)
    .filter((caminho) => readFileSync(caminho, 'utf8').includes('AvisoDeApoio'))
    .map((caminho) => relative(raiz, caminho).replaceAll('\\', '/'))
    .sort();
  expect(usam).toEqual([
    'telas/registro-aberto/tela-registro-aberto.tsx',
    'telas/registro/tela-registro-guardado.tsx',
    'ui/aviso-de-apoio.tsx',
  ]);
});
