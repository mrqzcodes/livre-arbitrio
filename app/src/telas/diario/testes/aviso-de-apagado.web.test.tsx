import axe from 'axe-core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import { ProvedorDeTema } from '../../../ui/tema';
import {
  definirAvisoDeApagado,
  limparAvisoDeApagado,
} from '../aviso-de-apagado';
import { TelaDoDiario } from '../tela-do-diario';
import { registroEm } from './fixtures';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {} }),
  Link: ({ children }: { children: unknown }) => children,
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

function simularEsquema(esquema: 'light' | 'dark') {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (consulta: string) => ({
      matches: consulta.includes(esquema),
      media: consulta,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

const fonte: FonteDeRegistros = {
  observarRegistros: (ouvinte) => {
    ouvinte([registroEm(2026, 11, 20, 9, 20, { id: 'a' })]);
    return () => {};
  },
};

async function montar() {
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const react = createRoot(raiz);
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <TelaDoDiario
          vista="lista"
          origem="/meu-diario/linha-do-tempo"
          fonte={fonte}
        />
      </ProvedorDeTema>,
    );
  });
  return {
    raiz,
    desmontar: async () => {
      await act(async () => react.unmount());
      raiz.remove();
    },
  };
}

afterEach(() => limparAvisoDeApagado());

describe.each(['light', 'dark'] as const)(
  'painel de apagado, tema %s',
  (tema) => {
    beforeEach(() => simularEsquema(tema));

    it('o painel é status, não recebe o foco, e o foco vai ao título sem rolar', async () => {
      const focar = jest.spyOn(HTMLElement.prototype, 'focus');
      definirAvisoDeApagado('Escolha e retorno apagados.');
      const { raiz, desmontar } = await montar();
      const painel = raiz.querySelector('[role="status"]') as HTMLElement;
      expect(painel.textContent).toBe('Escolha e retorno apagados.');
      const titulo = raiz.querySelector('h1') as HTMLElement;
      expect(titulo.textContent).toBe('Meu diário');
      expect(document.activeElement).toBe(titulo);
      expect(painel.contains(document.activeElement)).toBe(false);
      expect(painel.getAttribute('tabindex')).toBeNull();
      expect(focar).toHaveBeenCalledWith({ preventScroll: true });
      const resultado = await axe.run(raiz, {
        rules: {
          'color-contrast': { enabled: false },
          region: { enabled: false },
        },
      });
      expect(resultado.violations.map((violacao) => violacao.id)).toEqual([]);
      await desmontar();
      focar.mockRestore();
    });

    it('sem aviso, o foco não vai ao título', async () => {
      const { raiz, desmontar } = await montar();
      expect(raiz.querySelector('[role="status"]')).toBeNull();
      expect(document.activeElement).not.toBe(raiz.querySelector('h1'));
      await desmontar();
    });
  },
);
