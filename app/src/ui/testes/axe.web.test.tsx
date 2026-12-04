import axe from 'axe-core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { CatalogoDeComponentes } from '../catalogo-de-componentes';
import { DialogoDeConfirmacao } from '../dialogo-de-confirmacao';
import { SeletorDePilarEParte } from '../seletor-de-pilar-e-parte';
import { ProvedorDeTema } from '../tema';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// O jsdom não tem matchMedia; o useColorScheme da web lê dele.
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

async function montar(elemento: React.ReactElement) {
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const react = createRoot(raiz);
  await act(async () => {
    react.render(<ProvedorDeTema>{elemento}</ProvedorDeTema>);
  });
  return {
    raiz,
    desmontar: async () => {
      await act(async () => react.unmount());
      raiz.remove();
    },
  };
}

// O contraste é conferido pelos pares de tokens (contraste.test.ts); o jsdom
// não calcula cor renderizada.
async function violacoes(contexto: Element) {
  const resultado = await axe.run(contexto, {
    rules: {
      'color-contrast': { enabled: false },
      // Regra de página inteira; o catálogo é montado fora de uma página.
      region: { enabled: false },
    },
  });
  return resultado.violations.map((v) => `${v.id}: ${v.nodes.length}`);
}

describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
  beforeEach(() => simularEsquema(esquema));

  it('catálogo sem violações', async () => {
    const { raiz, desmontar } = await montar(<CatalogoDeComponentes />);
    // O axe precisa ter visto o catálogo de verdade.
    expect(raiz.querySelectorAll('[role="button"]').length).toBeGreaterThan(20);
    expect(raiz.querySelectorAll('[role="switch"]').length).toBeGreaterThan(0);
    expect(raiz.querySelectorAll('[role="checkbox"]').length).toBeGreaterThan(
      0,
    );
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });

  it('seletor de pilar e parte, com pilar aberto e parte marcada, sem violações', async () => {
    const { raiz, desmontar } = await montar(
      <SeletorDePilarEParte
        valor={[{ pilar: 'fe', parte: 'fe.pratica' }]}
        aoMudar={() => {}}
      />,
    );
    expect(raiz.querySelectorAll('[role="checkbox"]').length).toBe(3);
    expect(raiz.querySelectorAll('[aria-expanded="true"]').length).toBe(1);
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });

  it('diálogo aberto sem violações', async () => {
    const { desmontar } = await montar(
      <DialogoDeConfirmacao
        visivel
        titulo="Título"
        texto="Texto"
        rotuloDeConfirmar="Apagar"
        rotuloDeCancelar="Cancelar"
        varianteDeConfirmar="apagar"
        aoConfirmar={() => {}}
        aoCancelar={() => {}}
      />,
    );
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    expect(await violacoes(document.body)).toEqual([]);
    await desmontar();
  });
});
