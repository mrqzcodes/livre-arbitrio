import userEvent from '@testing-library/user-event';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  IntensidadeDasEmocoes,
  SeletorDeEmocoes,
  type EmocaoMarcada,
} from '../seletor-de-emocoes';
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
  const [valor, definir] = useState<EmocaoMarcada[]>([]);
  return (
    <>
      <SeletorDeEmocoes valor={valor} aoMudar={definir} />
      <IntensidadeDasEmocoes valor={valor} aoMudar={definir} />
    </>
  );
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
  it('Tab percorre as emoções na ordem; Espaço e Enter marcam e desmarcam', async () => {
    const usuario = userEvent.setup();
    await montar();
    await act(async () => usuario.tab());
    expect(textoFocado()).toBe('Alegria');
    expect(atributoFocado('role')).toBe('button');
    await act(async () => usuario.tab());
    expect(textoFocado()).toBe('Calma');
    await act(async () => usuario.keyboard(' '));
    expect(atributoFocado('aria-pressed')).toBe('true');
    await act(async () => usuario.keyboard('{Enter}'));
    expect(atributoFocado('aria-pressed')).toBe('false');
    await act(async () => usuario.keyboard(' '));
    expect(atributoFocado('aria-pressed')).toBe('true');
  });

  it('a linha de intensidade entra na ordem de Tab depois das emoções; Espaço marca e limpa', async () => {
    const usuario = userEvent.setup();
    await montar();
    await act(async () => usuario.tab());
    await act(async () => usuario.tab());
    await act(async () => usuario.keyboard(' '));
    for (let indice = 0; indice < 20; indice++)
      await act(async () => usuario.tab());
    expect(textoFocado()).toBe('Neutro');
    await act(async () => usuario.tab());
    expect(textoFocado()).toBe('Baixa');
    await act(async () => usuario.tab());
    expect(textoFocado()).toBe('Média');
    await act(async () => usuario.keyboard(' '));
    expect(atributoFocado('aria-pressed')).toBe('true');
    expect(raiz.querySelector('[aria-label="Intensidade de calma"]')).not.toBe(
      null,
    );
    await act(async () => usuario.keyboard(' '));
    expect(atributoFocado('aria-pressed')).toBe('false');
  });
});
