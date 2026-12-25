import axe from 'axe-core';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { gravarPreferencia } from '../../../ui/preferencia-de-tema';
import { ProvedorDeTema } from '../../../ui/tema';
import { cores } from '../../../ui/tokens';
import { registroEm } from '../../diario/testes/fixtures';
import { VistoQueSeDesenha } from '../movimento-do-guardado';
import { TelaRegistroGuardado } from '../tela-registro-guardado';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// Duração e curva são conferidas no navegador, em app/e2e/volta-ao-diario.spec.mjs.
let mockReduzido = false;
jest.mock('../../../ui/movimento', () => ({
  ...jest.requireActual('../../../ui/movimento'),
  useMovimentoReduzido: () => mockReduzido,
}));

let recipiente: HTMLElement;
let raiz: Root;
beforeEach(() => {
  mockReduzido = false;
  recipiente = document.body.appendChild(document.createElement('div'));
  raiz = createRoot(recipiente);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  recipiente.remove();
});

const montar = () =>
  act(async () =>
    raiz.render(
      <ProvedorDeTema>
        <div role="main">
          <VistoQueSeDesenha />
          <h1>Registro guardado</h1>
          <TelaRegistroGuardado
            registro={registroEm(2026, 11, 20, 9, 0, { peso_final: 62 })}
            aoVoltarAoDiario={() => {}}
          />
        </div>
      </ProvedorDeTema>,
    ),
  );
const porId = (id: string) =>
  document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
const traco = () => {
  const desenho = porId('visto').querySelector('path')!;
  return Number.parseFloat(
    desenho.style.strokeDashoffset ||
      desenho.getAttribute('stroke-dashoffset') ||
      'NaN',
  );
};
const cobertura = () => porId('cobertura-da-barra').style.transform;
const esperarAte = async (pronto: () => boolean) => {
  for (let vez = 0; vez < 200 && !pronto(); vez++)
    await act(async () => {
      await new Promise((seguir) => setTimeout(seguir, 20));
    });
  expect(pronto()).toBe(true);
};
const assentado = () => traco() === 0 && cobertura() === 'translateX(100%)';

describe('Registro guardado', () => {
  it('o visto se desenha e a barra se abre, com o peso já escrito', async () => {
    await montar();
    expect(traco()).toBeGreaterThan(0);
    expect(cobertura()).not.toBe('translateX(100%)');
    expect(recipiente.textContent).toContain('Leve 62%Pesado 38%');
    await esperarAte(assentado);
  });

  it('com "reduzir movimento", os dois já nascem no fim', async () => {
    mockReduzido = true;
    await montar();
    expect(assentado()).toBe(true);
  });

  it('ligar "reduzir movimento" no meio leva os dois ao fim', async () => {
    await montar();
    expect(assentado()).toBe(false);
    mockReduzido = true;
    await montar();
    await act(async () => {
      await new Promise((seguir) => setTimeout(seguir, 50));
    });
    expect(assentado()).toBe(true);
  });

  it.each(['claro', 'escuro'] as const)(
    'no tema %s, o desenho fica fora do leitor de tela e o axe não acusa nada',
    async (tema) => {
      gravarPreferencia(tema);
      await montar();
      const desenho = porId('visto').querySelector('svg')!;
      expect(desenho.getAttribute('stroke')).toBe(cores[tema].liquidoLeve);
      expect(porId('visto').getAttribute('aria-hidden')).toBe('true');
      expect(
        porId('cobertura-da-barra').closest('[aria-hidden="true"]'),
      ).not.toBeNull();
      const { violations } = await axe.run(recipiente);
      expect(violations.map(({ id }) => id)).toEqual([]);
    },
  );
});
