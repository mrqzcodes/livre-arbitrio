import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { GrupoDeOpcoesUnicas } from '../selecao';
import { ProvedorDeTema, TemaFixo } from '../tema';
import { alvoMinimo, cores } from '../tokens';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let recipiente: HTMLElement;
let raiz: Root;

beforeEach(() => {
  recipiente = document.body.appendChild(document.createElement('div'));
  raiz = createRoot(recipiente);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  recipiente.remove();
});

function Vistas() {
  const [vista, definirVista] = useState<'lista' | 'calendario'>('lista');
  return (
    <GrupoDeOpcoesUnicas
      nome="Vista"
      opcoes={[
        { valor: 'lista', rotulo: 'Lista' },
        { valor: 'calendario', rotulo: 'Calendário' },
      ]}
      valor={vista}
      aoMudar={definirVista}
      noTrilho
    />
  );
}

const opcao = (nome: string) =>
  document.querySelector<HTMLElement>(`[role="radio"][aria-label="${nome}"]`)!;
const indicador = () =>
  document.querySelector<HTMLElement>('[data-testid="indicador-do-trilho"]')!;
const emRgb = (hexadecimal: string) => {
  const amostra = document.createElement('i');
  amostra.style.color = hexadecimal;
  return amostra.style.color;
};

describe.each(['claro', 'escuro'] as const)(
  'troca de vista no trilho, tema %s',
  (tema) => {
    it('cores dos tokens, indicador fora do leitor de tela e nenhuma violação do axe', async () => {
      await act(async () =>
        raiz.render(
          <ProvedorDeTema>
            <TemaFixo nome={tema}>
              <Vistas />
            </TemaFixo>
          </ProvedorDeTema>,
        ),
      );
      const grupo = document.querySelector<HTMLElement>('[role="radiogroup"]')!;
      expect(getComputedStyle(grupo).backgroundColor).toBe(
        emRgb(cores[tema].painel),
      );
      expect(getComputedStyle(indicador()).backgroundColor).toBe(
        emRgb(cores[tema].selecionada),
      );
      expect(indicador().closest('[aria-hidden="true"]')).not.toBeNull();
      expect(getComputedStyle(opcao('Lista')).minHeight).toBe(
        `${alvoMinimo}px`,
      );
      const resultado = await axe.run(recipiente, {
        rules: {
          'color-contrast': { enabled: false },
          region: { enabled: false },
        },
      });
      expect(resultado.violations).toEqual([]);
    });
  },
);

it('as setas trocam a vista, levam o foco e o indicador, com uma parada de Tab', async () => {
  const teclado = userEvent.setup();
  await act(async () =>
    raiz.render(
      <ProvedorDeTema>
        <Vistas />
      </ProvedorDeTema>,
    ),
  );
  await act(async () => teclado.tab());
  expect(document.activeElement).toBe(opcao('Lista'));
  await act(async () => teclado.keyboard('{ArrowRight}'));
  expect(document.activeElement).toBe(opcao('Calendário'));
  expect(opcao('Calendário').getAttribute('aria-checked')).toBe('true');
  expect(opcao('Lista').getAttribute('aria-checked')).toBe('false');
  expect([opcao('Lista').tabIndex, opcao('Calendário').tabIndex]).toEqual([
    -1, 0,
  ]);
  for (
    let vez = 0;
    vez < 100 && indicador().style.transform !== 'translateX(100%)';
    vez++
  )
    await act(async () => {
      await new Promise((seguir) => setTimeout(seguir, 20));
    });
  expect(indicador().style.transform).toBe('translateX(100%)');
  await act(async () => teclado.keyboard('{ArrowRight}'));
  expect(document.activeElement).toBe(opcao('Lista'));
});
