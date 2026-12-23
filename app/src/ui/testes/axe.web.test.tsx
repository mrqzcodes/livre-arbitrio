import axe from 'axe-core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { CampoDeTexto } from '../campo-de-texto';
import { CatalogoDeComponentes } from '../catalogo-de-componentes';
import { DialogoDeConfirmacao } from '../dialogo-de-confirmacao';
import { IntensidadeDasEmocoes, SeletorDeEmocoes } from '../seletor-de-emocoes';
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
  return resultado.violations.map(
    (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
  );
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
    // Itens da VF-10: bateria cartão, 0%, 1% e 100%, botão ocupado, erro.
    const texto = raiz.textContent ?? '';
    ['Leve 0%', 'Leve 1%', 'Leve 100%', 'Pesado 100%'].forEach((nome) =>
      expect(texto).toContain(nome),
    );
    expect(
      raiz.querySelectorAll('[role="button"][aria-disabled="true"]').length,
    ).toBeGreaterThan(0);
    expect(
      raiz.querySelector('[id="mensagem-de-erro-de-demonstracao"]'),
    ).not.toBeNull();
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
    await act(async () =>
      Array.from(raiz.querySelectorAll<HTMLElement>('[aria-expanded]'))
        .find((botao) => botao.textContent === 'Fé: Prática')!
        .click(),
    );
    expect(raiz.querySelectorAll('[role="checkbox"]').length).toBe(3);
    expect(raiz.querySelectorAll('[aria-expanded="true"]').length).toBe(1);
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });

  it('seletor de emoções e intensidade, com emoções marcadas, sem violações', async () => {
    const valor = [
      { emocao: 'calma', intensidade: 'media' },
      { emocao: 'cansaco' },
    ];
    const { raiz, desmontar } = await montar(
      <>
        <SeletorDeEmocoes valor={valor} aoMudar={() => {}} />
        <IntensidadeDasEmocoes valor={valor} aoMudar={() => {}} />
      </>,
    );
    expect(raiz.querySelectorAll('[aria-pressed="true"]').length).toBe(3);
    expect(raiz.querySelectorAll('[role="group"]').length).toBe(5);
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
    expect(document.querySelector('[role="alertdialog"]')).not.toBeNull();
    expect(await violacoes(document.body)).toEqual([]);
    await desmontar();
  });

  it('campo com erro, ajuda, contador e várias linhas sem violações', async () => {
    const { raiz, desmontar } = await montar(
      <CampoDeTexto
        rotulo="Descrição"
        valor="texto"
        aoMudar={() => {}}
        ajuda="Ajuda"
        comLimite
        linhas={3}
        erro="Erro."
      />,
    );
    const campo = raiz.querySelector('textarea') as HTMLElement;
    expect(campo.getAttribute('aria-invalid')).toBe('true');
    const ids = (campo.getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids).toHaveLength(3);
    ids.forEach((id) =>
      expect(raiz.querySelector(`[id="${id}"]`)).not.toBeNull(),
    );
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });
});
