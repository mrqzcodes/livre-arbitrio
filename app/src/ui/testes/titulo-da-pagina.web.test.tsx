import { renderToStaticMarkup } from 'react-dom/server';
import Raiz from '../../app/+html';
import { caminhosDasFontes, cssDasFontes } from '../fontes';

jest.mock('expo-router/html', () => ({
  ScrollViewStyleReset: () => null,
  useServerDocumentContext: () => ({
    htmlAttributes: {},
    bodyAttributes: {},
    headNodes: [],
    bodyNodes: [],
  }),
}));

describe('documento HTML', () => {
  it('a aba do navegador diz "Livre Arbítrio" em todas as páginas (WCAG 2.4.2)', () => {
    const html = renderToStaticMarkup(<Raiz>{null}</Raiz>);
    expect(html).toContain('<title>Livre Arbítrio</title>');
  });

  it('pré-carrega só a Source Serif 4 romana, com a URL do @font-face e crossorigin', () => {
    const html = renderToStaticMarkup(<Raiz>{null}</Raiz>);
    const precargas = html.match(/<link rel="preload"[^>]*>/g) ?? [];
    expect(precargas).toHaveLength(1);
    expect(precargas[0]).toContain(
      `href="${caminhosDasFontes.serifadaNormal}"`,
    );
    expect(cssDasFontes).toContain(
      `url('${caminhosDasFontes.serifadaNormal}')`,
    );
    expect(precargas[0]).toMatch(/as="font"/);
    expect(precargas[0]).toMatch(/type="font\/woff2"/);
    expect(precargas[0]).toMatch(/crossorigin/i);
  });
});
