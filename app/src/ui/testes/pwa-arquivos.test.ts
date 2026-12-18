import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cores } from '../tokens';

const raiz = join(__dirname, '..', '..', '..', '..');
const noApp = (nome: string) => join(raiz, 'app', 'public', 'icones', nome);
const noD01 = (nome: string) => join(raiz, 'docs', 'desenhos', 'D-01', nome);

const semC2pa = (svg: string) =>
  svg
    .replace(/<metadata>[\s\S]*?<\/metadata>/, '')
    .replace(/ xmlns:c2pa="[^"]*"/g, '');

// Pedaços (chunks) de um PNG: [tipo, bytes].
function pedacos(arquivo: Buffer): [string, Buffer][] {
  const saida: [string, Buffer][] = [];
  let posicao = 8;
  while (posicao < arquivo.length) {
    const tamanho = arquivo.readUInt32BE(posicao);
    saida.push([
      arquivo.subarray(posicao + 4, posicao + 8).toString('latin1'),
      arquivo.subarray(posicao + 8, posicao + 8 + tamanho),
    ]);
    posicao += 12 + tamanho;
  }
  return saida;
}

describe.each(['icone.svg', 'icone-adaptavel.svg', 'favicon.svg'])(
  '%s no app',
  (nome) => {
    const arquivo = readFileSync(noApp(nome), 'utf8');
    it('não tem metadados nem referência a c2pa', () => {
      expect(arquivo).not.toMatch(/c2pa/i);
      expect(arquivo).not.toMatch(/<metadata/i);
    });
    it('o desenho é idêntico ao original do D-01', () => {
      expect(arquivo).toBe(semC2pa(readFileSync(noD01(nome), 'utf8')));
    });
  },
);

describe.each([
  'icone-192.png',
  'icone-512.png',
  'icone-adaptavel-512.png',
  'apple-touch-icon-180.png',
])('%s no app', (nome) => {
  const copia = readFileSync(noApp(nome));
  const original = readFileSync(noD01(nome));
  it('não tem o pedaço C2PA (caBX) nem o texto c2pa', () => {
    expect(pedacos(copia).map(([tipo]) => tipo)).not.toContain('caBX');
    expect(copia.toString('latin1')).not.toMatch(/c2pa|jumb/i);
  });
  it('os pixels (IHDR e IDAT) são idênticos ao original', () => {
    const util = (arquivoPng: Buffer) =>
      pedacos(arquivoPng).filter(([tipo]) => tipo !== 'caBX');
    expect(util(copia)).toEqual(util(original));
  });
});

it('o favicon.ico é o original do D-01, sem c2pa', () => {
  const copia = readFileSync(noApp('favicon.ico'));
  expect(copia.equals(readFileSync(noD01('favicon.ico')))).toBe(true);
  expect(copia.toString('latin1')).not.toMatch(/c2pa|jumb/i);
});

describe('manifesto', () => {
  const manifesto = JSON.parse(
    readFileSync(join(raiz, 'app', 'public', 'manifest.webmanifest'), 'utf8'),
  );
  it('tem o nome, o nome curto e as cores do tema claro', () => {
    expect(manifesto.name).toBe('Livre Arbítrio');
    expect(manifesto.short_name).toBe('L.A');
    expect(manifesto.theme_color).toBe(cores.claro.fundo);
    expect(manifesto.background_color).toBe(cores.claro.fundo);
    expect(manifesto.display).toBe('standalone');
  });
  it('tem os ícones de 192, 512 e o adaptável, todos existentes', () => {
    const porFinalidade = (finalidade: string) =>
      manifesto.icons.filter(
        (icone: { purpose: string }) => icone.purpose === finalidade,
      );
    expect(
      porFinalidade('any').map((icone: { sizes: string }) => icone.sizes),
    ).toEqual(['192x192', '512x512']);
    expect(porFinalidade('maskable')).toHaveLength(1);
    for (const icone of manifesto.icons) {
      expect(() =>
        readFileSync(join(raiz, 'app', 'public', icone.src)),
      ).not.toThrow();
    }
  });
  it('o sizes de cada ícone bate com o tamanho real do PNG', () => {
    for (const icone of manifesto.icons) {
      const png = readFileSync(join(raiz, 'app', 'public', icone.src));
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(
        icone.sizes,
      );
    }
  });
});

it('o +html.tsx liga o manifesto, os dois favicons e o apple-touch-icon', () => {
  const html = readFileSync(
    join(raiz, 'app', 'src', 'app', '+html.tsx'),
    'utf8',
  );
  for (const href of [
    '/manifest.webmanifest',
    '/icones/favicon.svg',
    '/icones/favicon.ico',
    '/icones/apple-touch-icon-180.png',
  ]) {
    expect(html).toContain(`href="${href}"`);
  }
});
