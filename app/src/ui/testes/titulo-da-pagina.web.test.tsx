import { renderToStaticMarkup } from 'react-dom/server';
import Raiz from '../../app/+html';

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
});
