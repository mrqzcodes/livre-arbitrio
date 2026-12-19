/** @jest-environment node */
// O HTML de cada página sai no Node, sem `window`, como no build do Expo.
import { join } from 'node:path';
import { ExpoRoot } from 'expo-router';
import requireContext from 'expo-router/build/testing-library/require-context-ponyfill';
import { renderToString } from 'react-dom/server';

const rotas = requireContext(
  join(__dirname, '..', '..', 'app'),
  true,
  /^(?!.*\+html).*\.tsx$/,
);
const paginas = rotas
  .keys()
  .filter((arquivo) => !arquivo.endsWith('_layout.tsx'))
  .map(
    (arquivo) =>
      '/' +
      arquivo
        .replace(/^\.\//, '')
        .replace(/\([^)]+\)\//g, '')
        .replace(/(^|\/)index\.tsx$/, '')
        .replace(/\.tsx$/, ''),
  );

// Todo componente com movimento (botão, opção, interruptor e diálogo) leva
// `style=`, que a CSP recusa: ele só pode aparecer no cliente.
it.each(paginas)('%s não traz estilo inline no HTML estático', (pagina) => {
  const html = renderToString(
    <ExpoRoot context={rotas} location={new URL(pagina, 'http://localhost')} />,
  );
  expect(html).not.toMatch(/\sstyle=/);
});
