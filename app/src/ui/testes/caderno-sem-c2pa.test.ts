import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = join(__dirname, '..', '..', '..', '..');
const nomes = ['caderno-claro.svg', 'caderno-escuro.svg'];

const ler = (caminho: string) => readFileSync(caminho, 'utf8');
const semC2pa = (svg: string) =>
  svg
    .replace(/<metadata>[\s\S]*?<\/metadata>/, '')
    .replace(/ xmlns:c2pa="[^"]*"/g, '');
const desenho = (svg: string) => svg.match(/<(path|g|svg)\b[^>]*>/g) ?? [];

describe.each(nomes)('%s no app', (nome) => {
  const noApp = ler(join(raiz, 'app', 'public', 'caderno', nome));
  const original = ler(join(raiz, 'docs', 'desenhos', 'D-01', nome));

  it('não tem metadados nem referência a c2pa', () => {
    expect(noApp).not.toMatch(/c2pa/i);
    expect(noApp).not.toMatch(/<metadata/i);
  });

  it('o desenho (caminhos, cores e atributos) é idêntico ao original do D-01', () => {
    expect(noApp).toBe(semC2pa(original));
    expect(desenho(noApp)).toEqual(desenho(semC2pa(original)));
    expect(desenho(noApp).length).toBeGreaterThan(5);
  });
});
