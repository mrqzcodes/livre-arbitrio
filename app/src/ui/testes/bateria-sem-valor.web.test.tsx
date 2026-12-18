import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import axe from 'axe-core';
import { Bateria } from '../bateria';
import { ProvedorDeTema } from '../tema';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

function simularEsquema(escuro: boolean, reduzirMovimento: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (consulta: string) => ({
      matches: consulta.includes('dark')
        ? escuro
        : consulta.includes('reduced-motion')
          ? reduzirMovimento
          : false,
      media: consulta,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

const montadas: { react: Root; raiz: HTMLElement }[] = [];

afterEach(async () => {
  for (const montada of montadas.splice(0)) {
    await act(async () => montada.react.unmount());
    montada.raiz.remove();
  }
});

async function montar(
  elemento: React.ReactElement,
  escuro = false,
  reduzirMovimento = false,
) {
  simularEsquema(escuro, reduzirMovimento);
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const react = createRoot(raiz);
  montadas.push({ react, raiz });
  await act(async () => {
    react.render(<ProvedorDeTema>{elemento}</ProvedorDeTema>);
  });
  return raiz;
}

const tamanhos = ['grande', 'medio', 'compacto'] as const;

describe('bateria sem valor no web', () => {
  it.each(tamanhos)(
    '%s: sem líquido, sem onda e sem SVG; traço aria-hidden',
    async (tamanho) => {
      const raiz = await montar(
        <>
          <Bateria tipo="leve" percentual={null} tamanho={tamanho} />
          <Bateria tipo="pesado" percentual={null} tamanho={tamanho} />
        </>,
      );
      expect(raiz.querySelector('[data-testid="onda"]')).toBeNull();
      expect(raiz.querySelector('[data-testid="liquido"]')).toBeNull();
      expect(raiz.querySelector('svg')).toBeNull();
      expect(
        raiz.querySelector('[aria-label="Leve: sem registros"]'),
      ).not.toBeNull();
      expect(
        raiz.querySelector('[aria-label="Pesado: sem registros"]'),
      ).not.toBeNull();
      const tracos = Array.from(
        raiz.querySelectorAll('[aria-hidden="true"]'),
      ).filter((elemento) => elemento.textContent === 'Leve —');
      expect(tracos).toHaveLength(1);
    },
  );

  it.each(['grande', 'cartao', 'medio'] as const)(
    '%s: reflexo oculto para leitor de tela, com e sem valor (decisão 16)',
    async (tamanho) => {
      const raiz = await montar(
        <Bateria tipo="leve" percentual={null} tamanho={tamanho} />,
      );
      const reflexo = raiz.querySelector('[data-testid="reflexo"]');
      expect(reflexo).not.toBeNull();
      expect(reflexo?.closest('[aria-hidden="true"]')).not.toBeNull();
      const com = await montar(
        <Bateria tipo="leve" percentual={40} tamanho={tamanho} />,
      );
      const reflexoCom = com.querySelector('[data-testid="reflexo"]');
      expect(reflexoCom).not.toBeNull();
      expect(reflexoCom?.closest('[aria-hidden="true"]')).not.toBeNull();
      expect(com.querySelector('[aria-label="Leve 40%"]')).not.toBeNull();
    },
  );

  it('compacto com valor não tem reflexo (como no #148)', async () => {
    const com = await montar(
      <Bateria tipo="leve" percentual={40} tamanho="compacto" />,
    );
    expect(com.querySelector('[data-testid="reflexo"]')).toBeNull();
  });

  it.each([
    [false, false],
    [true, false],
    [false, true],
  ])(
    'com "reduzir movimento" ou sem, nada se move (escuro %s, reduzir %s)',
    async (escuro, reduzir) => {
      const raiz = await montar(
        <Bateria tipo="leve" percentual={null} tamanho="grande" />,
        escuro,
        reduzir,
      );
      expect(raiz.innerHTML).not.toContain('animation');
    },
  );

  it.each([false, true])(
    'sem violações do axe (tema escuro: %s)',
    async (escuro) => {
      const raiz = await montar(
        <>
          <Bateria tipo="leve" percentual={null} tamanho="grande" />
          <Bateria tipo="pesado" percentual={null} tamanho="compacto" />
        </>,
        escuro,
      );
      const resultadoDoAxe = await axe.run(raiz);
      expect(resultadoDoAxe.violations).toEqual([]);
    },
  );
});
