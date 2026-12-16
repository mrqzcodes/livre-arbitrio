import axe from 'axe-core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { registroEm } from '../../diario/testes/fixtures';
import { TelaEvolucao } from '../tela-evolucao';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {} }),
  usePathname: () => '/meu-diario/evolucao',
  Link: ({ children }: { children: unknown }) => children,
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

const dataDeHoje = new Date(2026, 10, 20, 12, 0);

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
        <TelaEvolucao fonte={fonte} hoje={dataDeHoje} />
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

const registro = (dia: number, peso: number, mes = 11) =>
  registroEm(2026, mes, dia, 10, 0, {
    peso_final: peso,
    tipo: 'escolha',
    emocoes: ['calma'],
  });

describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
  beforeEach(() => simularEsquema(esquema));

  it('com período anterior, sem violações', async () => {
    const { raiz, desmontar } = await montar([
      registro(16, 80),
      registro(10, 50),
    ]);
    expect(raiz.textContent).toContain('Leve nesta semana');
    expect(raiz.querySelector('[role="switch"]')).not.toBeNull();
    expect(
      raiz.querySelector('[role="switch"]')?.getAttribute('aria-describedby'),
    ).toBeTruthy();
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });

  it('sem período anterior, sem violações', async () => {
    const { raiz, desmontar } = await montar([registro(16, 80)]);
    expect(raiz.textContent).toContain(
      'Sem comparação: a semana anterior não tem registros.',
    );
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });

  it('período atual vazio, sem violações', async () => {
    const { raiz, desmontar } = await montar([]);
    expect(raiz.textContent).toContain('Nenhum registro nesta semana.');
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });
});
