import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import { ProvedorDeTema } from '../../../ui/tema';
import { registroEm } from '../../diario/testes/fixtures';
import { TelaPilares } from '../tela-pilares';
import type { RepositorioDosPilares } from '../use-pilares-visiveis';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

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
    ouvinte([registroEm(2026, 11, 20, 9, 0, { peso_final: 85 })]);
    return () => {};
  },
};
const repositorio = {
  lerPreferencia: async () => ['estudos', 'lazer'],
  gravarPreferencia: async () => {},
} as unknown as RepositorioDosPilares;

describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
  beforeEach(() => simularEsquema(esquema));

  it('Pilares com ligados (com e sem registros) e desligados, sem violações', async () => {
    const raiz = document.createElement('div');
    document.body.appendChild(raiz);
    const react = createRoot(raiz);
    await act(async () => {
      react.render(
        <ProvedorDeTema>
          <TelaPilares fonte={fonte} repositorio={repositorio} />
        </ProvedorDeTema>,
      );
    });
    expect(raiz.textContent).toContain('Nenhum registro neste pilar.');
    expect(raiz.textContent).toContain('Leve 85%');
    const interruptor = raiz.querySelector(
      '[role="switch"][aria-label="Mostrar baterias de Lazer"]',
    );
    expect(interruptor?.getAttribute('aria-checked')).toBe('true');
    // O contraste vem dos pares de tokens (contraste.test.ts).
    const resultado = await axe.run(raiz, {
      rules: {
        'color-contrast': { enabled: false },
        region: { enabled: false },
      },
    });
    expect(
      resultado.violations.map(
        (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
      ),
    ).toEqual([]);
    // Teclado: Enter e Espaço alternam (Enter, Espaço, Espaço: desligado).
    const usuario = userEvent.setup();
    await act(async () => (interruptor as HTMLElement).focus());
    await act(async () => usuario.keyboard('{Enter}'));
    await act(async () => usuario.keyboard(' '));
    await act(async () => usuario.keyboard(' '));
    expect(
      raiz
        .querySelector('[aria-label="Mostrar baterias de Lazer"]')
        ?.getAttribute('aria-checked'),
    ).toBe('false');
    await act(async () => react.unmount());
    raiz.remove();
  });
});
