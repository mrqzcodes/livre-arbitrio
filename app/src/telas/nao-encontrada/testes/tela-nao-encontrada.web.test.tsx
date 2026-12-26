import axe from 'axe-core';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  gravarPreferencia,
  reiniciarPreferenciaEmMemoria,
} from '../../../ui/preferencia-de-tema';
import { ProvedorDeTema } from '../../../ui/tema';
import { cores } from '../../../ui/tokens';
import { TelaNaoEncontrada } from '../tela-nao-encontrada';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
}));

let raiz: HTMLElement;
let react: Root;

beforeEach(() => {
  localStorage.clear();
  reiniciarPreferenciaEmMemoria();
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});
afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
});

describe.each(['claro', 'escuro'] as const)(
  'Página não encontrada no tema %s',
  (tema) => {
    beforeEach(async () => {
      gravarPreferencia(tema);
      await act(async () =>
        react.render(
          <ProvedorDeTema>
            <TelaNaoEncontrada />
          </ProvedorDeTema>,
        ),
      );
    });

    it('o h1 recebe o foco, na cor do tema, e a logo é decorativa', () => {
      const h1 = raiz.querySelector('h1')!;
      expect(document.activeElement).toBe(h1);
      const amostra = document.createElement('i');
      amostra.style.color = cores[tema].texto;
      expect(getComputedStyle(h1).color).toBe(amostra.style.color);
      const logos = Array.from(raiz.querySelectorAll('img'));
      expect(logos).toHaveLength(2);
      logos.forEach((logo) => {
        expect(logo.getAttribute('alt')).toBe('');
        expect(logo.getAttribute('width')).toBe('96');
      });
    });

    it('o botão troca o endereço por Meu diário', async () => {
      await act(async () => raiz.querySelector('button')!.click());
      expect(mockReplace).toHaveBeenCalledWith('/meu-diario');
    });

    it('sem violações do axe', async () => {
      const resultado = await axe.run(raiz, {
        rules: {
          'color-contrast': { enabled: false },
          region: { enabled: false },
        },
      });
      expect(resultado.violations.map((violacao) => violacao.id)).toEqual([]);
    });
  },
);
