import axe from 'axe-core';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Botao } from '../botao';
import { ProvedorDeTema } from '../tema';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: Root;
let contentor: HTMLDivElement;
let aoPressionar: jest.Mock;

function desenhar(propriedades: { ocupado?: boolean; desabilitado?: boolean }) {
  act(() => {
    raiz.render(
      <ProvedorDeTema>
        <Botao
          rotulo="Baixar arquivo"
          aoPressionar={aoPressionar}
          {...propriedades}
        />
      </ProvedorDeTema>,
    );
  });
}

function botaoNaTela() {
  return contentor.querySelector('[role="button"]') as HTMLElement;
}

beforeEach(() => {
  aoPressionar = jest.fn();
  contentor = document.createElement('div');
  document.body.appendChild(contentor);
  raiz = createRoot(contentor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contentor.remove();
});

function teclar(botao: HTMLElement, tecla: string) {
  act(() => {
    botao.dispatchEvent(
      new KeyboardEvent('keydown', { key: tecla, bubbles: true }),
    );
    botao.dispatchEvent(
      new KeyboardEvent('keyup', { key: tecla, bubbles: true }),
    );
  });
}

describe('Botao ocupado na web', () => {
  it('emite aria-disabled, sem o atributo disabled, e mantém o foco', () => {
    desenhar({});
    const botao = botaoNaTela();
    expect(botao.getAttribute('aria-disabled')).not.toBe('true');
    act(() => botao.focus());
    expect(document.activeElement).toBe(botao);

    desenhar({ ocupado: true });
    expect(botao.getAttribute('aria-disabled')).toBe('true');
    expect(botao.hasAttribute('disabled')).toBe(false);
    expect(botao.tabIndex).toBe(0);
    expect(document.activeElement).toBe(botao);

    desenhar({ ocupado: false });
    expect(botao.getAttribute('aria-disabled')).not.toBe('true');
    expect(document.activeElement).toBe(botao);
  });

  it('ignora clique, Enter e Espaço enquanto ocupado e volta a responder depois', async () => {
    desenhar({ ocupado: true });
    const botao = botaoNaTela();
    act(() => botao.focus());
    act(() => botao.click());
    teclar(botao, 'Enter');
    teclar(botao, ' ');
    expect(aoPressionar).not.toHaveBeenCalled();

    desenhar({ ocupado: false });
    act(() => botao.click());
    expect(aoPressionar).toHaveBeenCalledTimes(1);
  });

  it('desabilitado de verdade segue fora da ordem do teclado', () => {
    desenhar({ desabilitado: true });
    const botao = botaoNaTela();
    expect(botao.getAttribute('aria-disabled')).toBe('true');
    expect(botao.tabIndex).toBe(-1);
    act(() => botao.click());
    expect(aoPressionar).not.toHaveBeenCalled();
  });

  it('não tem violação do axe ocupado', async () => {
    desenhar({ ocupado: true });
    const resultado = await axe.run(contentor);
    expect(resultado.violations).toEqual([]);
  });
});
