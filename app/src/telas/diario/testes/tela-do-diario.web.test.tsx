import axe from 'axe-core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { TelaDoDiario } from '../tela-do-diario';
import { muitosRegistros, registroEm } from './fixtures';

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

async function montar(registros: RegistroCompleto[]) {
  const fonte: FonteDeRegistros = {
    observarRegistros: (ouvinte) => {
      ouvinte(registros);
      return () => {};
    },
  };
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const react = createRoot(raiz);
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <TelaDoDiario vista="lista" origem="/meu-diario" fonte={fonte} />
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

// O contraste vem dos pares de tokens (contraste.test.ts); o jsdom não calcula
// cor renderizada.
async function violacoes(contexto: Element) {
  const resultado = await axe.run(contexto, {
    rules: {
      'color-contrast': { enabled: false },
      region: { enabled: false },
    },
  });
  return resultado.violations.map(
    (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
  );
}

describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
  beforeEach(() => simularEsquema(esquema));

  it('Lista com registros, com e sem anotação, sem violações', async () => {
    const hoje = new Date();
    const { raiz, desmontar } = await montar([
      registroEm(
        hoje.getFullYear(),
        hoje.getMonth() + 1,
        hoje.getDate(),
        9,
        20,
        {
          id: 'a',
          texto: 'Fiz uma pausa para caminhar.',
        },
      ),
      registroEm(
        hoje.getFullYear(),
        hoje.getMonth() + 1,
        hoje.getDate(),
        10,
        0,
        {
          id: 'b',
          texto: '',
          tipo: 'escolha',
        },
      ),
    ]);
    expect(raiz.textContent).toContain('Nenhuma anotação feita no registro');
    expect(raiz.querySelectorAll('[role="img"]').length).toBeGreaterThanOrEqual(
      2,
    );
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });

  it('sem registros (baterias sem valor) sem violações', async () => {
    const { raiz, desmontar } = await montar([]);
    expect(raiz.textContent).toContain('Nenhum registro guardado ainda.');
    expect(raiz.textContent).toContain(
      'Os registros aparecem aqui, do mais recente para o mais antigo.',
    );
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });

  it('com 5.000 registros só uma janela entra no DOM', async () => {
    const { raiz, desmontar } = await montar(muitosRegistros(5000));
    const linhas = raiz.querySelectorAll('[role="link"]').length;
    expect(linhas).toBeGreaterThan(2);
    expect(linhas).toBeLessThan(100);
    expect(raiz.textContent).not.toContain('Registro 4999');
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });
});
