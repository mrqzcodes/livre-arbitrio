import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { ListaDeAreas } from '../lista-de-areas';
import { ProvedorDeTema } from '../tema';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  return {
    usePathname: () => '/meu-diario',
    Link: ({
      href,
      children,
    }: {
      href: string;
      children: React.ReactElement<{ onPress?: () => void }>;
    }) => React.cloneElement(children, { href }),
  };
});

let raiz: HTMLElement;
let react: Root;
const pedir = jest.fn(async () => {});

beforeEach(async () => {
  pedir.mockClear();
  document.documentElement.requestFullscreen = pedir;
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <ListaDeAreas />
      </ProvedorDeTema>,
    );
  });
});

afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
  delete (document.documentElement as { requestFullscreen?: unknown })
    .requestFullscreen;
});

const item = (nome: string) =>
  Array.from(document.querySelectorAll<HTMLElement>('a')).find(
    (ancora) => ancora.textContent === nome,
  ) as HTMLElement;

describe('tela cheia no menu', () => {
  it('tocar em Modo vitrine pede a tela cheia uma vez', async () => {
    await act(async () => userEvent.setup().click(item('Modo vitrine')));
    expect(pedir).toHaveBeenCalledTimes(1);
  });

  it('tocar em outra área não pede', async () => {
    await act(async () => userEvent.setup().click(item('Pilares')));
    expect(pedir).not.toHaveBeenCalled();
  });
});
