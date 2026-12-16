import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { AvisoDeApoio } from '../aviso-de-apoio';
import { ProvedorDeTema } from '../tema';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// Sem mock do expo-router: o Link real desenha o <a> com href, target e rel.
it('com o Link real, os dois links saem com href, target e rel certos', async () => {
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const react = createRoot(raiz);
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <AvisoDeApoio />
      </ProvedorDeTema>,
    );
  });
  const ligar = raiz.querySelector('a[aria-label="Ligar para o CVV, 188"]');
  const site = raiz.querySelector(
    'a[aria-label="Site do CVV, cvv.org.br, abre em outra aba"]',
  );
  expect(ligar?.getAttribute('href')).toBe('tel:188');
  expect(ligar?.getAttribute('target')).toBeNull();
  expect(site?.getAttribute('href')).toBe('https://cvv.org.br');
  expect(site?.getAttribute('target')).toBe('_blank');
  expect(site?.getAttribute('rel')).toBe('noopener noreferrer');
  // Nada do registro vai junto: sem parâmetro nem fragmento.
  expect(ligar?.getAttribute('href')).not.toMatch(/[?#]/);
  expect(site?.getAttribute('href')).not.toMatch(/[?#]/);
  await act(async () => react.unmount());
  raiz.remove();
});
