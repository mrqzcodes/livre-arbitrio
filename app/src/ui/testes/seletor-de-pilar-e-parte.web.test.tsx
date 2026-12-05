import userEvent from '@testing-library/user-event';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  SeletorDePilarEParte,
  type ParteMarcada,
} from '../seletor-de-pilar-e-parte';
import { ProvedorDeTema } from '../tema';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: HTMLElement;
let react: Root;

beforeEach(() => {
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});

afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
});

function Controlado() {
  const [valor, definir] = useState<ParteMarcada[]>([]);
  return <SeletorDePilarEParte valor={valor} aoMudar={definir} />;
}

async function montar() {
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <Controlado />
      </ProvedorDeTema>,
    );
  });
}

const textoFocado = () =>
  (document.activeElement as HTMLElement | null)?.textContent ?? '';
const atributoFocado = (nome: string) =>
  document.activeElement?.getAttribute(nome);

describe('teclado na web', () => {
  it('Tab vai de pilar em pilar; Enter abre; Tab entra nas partes; Espaço marca e desmarca', async () => {
    const usuario = userEvent.setup();
    await montar();
    await act(async () => usuario.tab());
    expect(textoFocado()).toContain('Relacionamento');
    await act(async () => usuario.tab());
    expect(textoFocado()).toContain('Trabalho');
    await act(async () => usuario.keyboard('{Enter}'));
    expect(atributoFocado('aria-expanded')).toBe('true');
    await act(async () => usuario.tab());
    expect(atributoFocado('role')).toBe('checkbox');
    expect(textoFocado()).toContain('Carreira');
    await act(async () => usuario.tab());
    expect(textoFocado()).toContain('Expectativas');
    await act(async () => usuario.keyboard(' '));
    expect(atributoFocado('aria-checked')).toBe('true');
    await act(async () => usuario.keyboard(' '));
    expect(atributoFocado('aria-checked')).toBe('false');
    await act(async () => usuario.tab());
    await act(async () => usuario.tab());
    expect(atributoFocado('role')).toBe('button');
    expect(textoFocado()).toContain('Estudos');
  });

  it('Espaço no cabeçalho do pilar abre e fecha', async () => {
    const usuario = userEvent.setup();
    await montar();
    await act(async () => usuario.tab());
    await act(async () => usuario.keyboard(' '));
    expect(atributoFocado('aria-expanded')).toBe('true');
    expect(raiz.querySelectorAll('[role="checkbox"]').length).toBe(3);
    await act(async () => usuario.keyboard(' '));
    expect(atributoFocado('aria-expanded')).toBe('false');
  });
});
