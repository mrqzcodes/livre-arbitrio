import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react-native';
import { cssDasFontes, caminhosDasFontes } from '../fontes';
import { cssDoTema, scriptDoTema } from '../tema-inicial';
import { ProvedorDeTema } from '../tema';
import { TituloDaArea } from '../titulo-da-area';
import { familiaDeFonte } from '../tokens';

const pastaPublica = join(__dirname, '..', '..', '..', 'public');
const arquivoHtml = join(__dirname, '..', '..', 'app', '+html.tsx');

// O primeiro render do react-native é lento em disco frio.
jest.setTimeout(30000);

describe('fontes dentro do app', () => {
  const gerados = [cssDasFontes, cssDoTema, scriptDoTema].join('\n');

  it('nada gerado referencia domínios do Google', () => {
    expect(gerados).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com/);
    expect(readFileSync(arquivoHtml, 'utf8')).not.toMatch(/googleapis|gstatic/);
  });

  // BUG-01: sem headNodes e bodyNodes o HTML sai sem o bundle e sem os estilos.
  it('o +html.tsx escreve os nós de cabeça e de corpo do Expo Router', () => {
    const fonte = readFileSync(arquivoHtml, 'utf8');
    expect(fonte).toMatch(/useServerDocumentContext\(\)/);
    expect(fonte).toMatch(/\{headNodes\}\s*<\/head>/);
    expect(fonte).toMatch(/\{children\}\s*\{bodyNodes\}\s*<\/body>/);
  });

  it('todo url() do @font-face é caminho da própria origem e o arquivo existe', () => {
    const urls = [...cssDasFontes.matchAll(/url\('([^']+)'\)/g)].map(
      (m) => m[1] ?? '',
    );
    expect(urls).toHaveLength(3);
    for (const url of urls) {
      expect(url).toMatch(/^\/fontes\/[\w.-]+\.woff2$/);
      expect(existsSync(join(pastaPublica, url))).toBe(true);
    }
    expect(urls.sort()).toEqual(Object.values(caminhosDasFontes).sort());
  });

  it('declara serifada normal e itálica e sem serifa, com eixo de peso', () => {
    expect(cssDasFontes).toContain(
      "font-family:'Source Serif 4';font-style:normal",
    );
    expect(cssDasFontes).toContain(
      "font-family:'Source Serif 4';font-style:italic",
    );
    expect(cssDasFontes).toContain(
      "font-family:'Source Sans 3';font-style:normal",
    );
    expect(cssDasFontes).toContain('font-weight:200 900');
  });

  it('liga os tamanhos ópticos', () => {
    expect(cssDasFontes).toContain('font-optical-sizing:auto');
  });

  it('licença OFL fica ao lado dos arquivos', () => {
    for (const nome of ['OFL-source-serif-4.md', 'OFL-source-sans-3.md']) {
      expect(
        readFileSync(join(pastaPublica, 'fontes', nome), 'utf8'),
      ).toContain('SIL Open Font License');
    }
  });

  it('tokens têm fallback', () => {
    expect(familiaDeFonte.serifada).toMatch(/Georgia, serif$/);
    expect(familiaDeFonte.semSerifa).toMatch(/system-ui, sans-serif$/);
  });

  it('título usa a serifada e mantém acentos e cedilha', async () => {
    await render(
      <ProvedorDeTema>
        <TituloDaArea titulo="Ação, emoção, não é terapia" />
      </ProvedorDeTema>,
    );
    const titulo = screen.getByRole('heading', {
      name: 'Ação, emoção, não é terapia',
    });
    expect(titulo.props.style).toEqual(
      expect.objectContaining({ fontFamily: familiaDeFonte.serifada }),
    );
  });
});
