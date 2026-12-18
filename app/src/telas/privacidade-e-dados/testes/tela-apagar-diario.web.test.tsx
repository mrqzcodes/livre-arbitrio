import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { reiniciarPreferenciaEmMemoria } from '../../../ui/preferencia-de-tema';
import { ProvedorDeTema } from '../../../ui/tema';
import {
  haAvisoDeApagado,
  reiniciarBoasVindas,
} from '../../boas-vindas/estado';
import { textos } from '../textos';
import { TelaApagarDiario } from '../tela-apagar-diario';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const mockRoteador = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => {
  const { createElement } = jest.requireActual('react');
  return {
    useRouter: () => mockRoteador,
    usePathname: () => '/privacidade-e-dados/apagar',
    Link: ({ href, children }: { href: string; children: string }) =>
      createElement('a', { href }, children),
  };
});
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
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

let raiz: HTMLElement;
let react: Root;
const apagarDiario = jest.fn(async () => {});

async function montar(esquema: 'light' | 'dark') {
  simularEsquema(esquema);
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <TelaApagarDiario
          repositorio={{
            apagarDiario,
            lerIdentificadorDoDiario: async () => null,
          }}
        />
      </ProvedorDeTema>,
    );
  });
}

beforeEach(() => {
  localStorage.clear();
  reiniciarPreferenciaEmMemoria();
  reiniciarBoasVindas();
  apagarDiario.mockClear();
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});
afterEach(async () => {
  apagarDiario.mockReset();
  await act(async () => react.unmount());
  raiz.remove();
});

const campo = () => raiz.querySelector('input') as HTMLInputElement;
const botao = (nome: string) =>
  Array.from(raiz.querySelectorAll('[role="button"]')).find((elemento) =>
    elemento.textContent?.includes(nome),
  ) as HTMLElement;

async function violacoes() {
  const resultado = await axe.run(raiz, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return resultado.violations.map(
    (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
  );
}

describe.each(['light', 'dark'] as const)(
  'Apagar o diário no tema %s',
  (tema) => {
    it('sem erro: sem violações do axe e atributos do campo', async () => {
      await montar(tema);
      expect(await violacoes()).toEqual([]);
      expect(campo().getAttribute('autocomplete')).toBe('off');
      expect(campo().getAttribute('autocapitalize')).toBe('characters');
      expect(campo().getAttribute('spellcheck')).toBe('false');
      expect(campo().getAttribute('aria-invalid')).toBe('false');
    });

    it('com erro: sem violações, aria-invalid, descrição e foco no campo', async () => {
      await montar(tema);
      botao(textos.apagarDiario).focus();
      await act(async () => userEvent.click(botao(textos.apagarDiario)));
      expect(apagarDiario).not.toHaveBeenCalled();
      expect(campo().getAttribute('aria-invalid')).toBe('true');
      const id = campo().getAttribute('aria-describedby') as string;
      expect(document.getElementById(id)?.textContent).toBe(textos.erroDoCampo);
      expect(document.activeElement).toBe(campo());
      expect(await violacoes()).toEqual([]);
    });
  },
);

describe.each(['light', 'dark'] as const)(
  'Falha ao apagar o diário no tema %s',
  (esquema) => {
    it('alerta próprio, palavra mantida, foco no botão, sem violações e nova falha anunciada de novo', async () => {
      apagarDiario.mockRejectedValue(new Error('x'));
      await montar(esquema);
      await act(async () => userEvent.type(campo(), 'apagar'));
      const botaoApagar = botao(textos.apagarDiario);
      botaoApagar.focus();
      await act(async () => userEvent.click(botaoApagar));
      const primeiro = raiz.querySelector('[role="alert"]');
      expect(primeiro?.textContent).toBe(textos.erroAoApagar);
      expect(raiz.textContent).not.toContain(textos.erroDoCampo);
      expect(campo().value).toBe('apagar');
      expect(campo().getAttribute('aria-invalid')).toBe('false');
      expect(document.activeElement).toBe(botaoApagar);
      expect(await violacoes()).toEqual([]);
      await act(async () => userEvent.click(botaoApagar));
      const segundo = raiz.querySelector('[role="alert"]');
      expect(segundo?.textContent).toBe(textos.erroAoApagar);
      expect(segundo).not.toBe(primeiro);
      expect(raiz.querySelectorAll('[role="alert"]')).toHaveLength(1);
      expect(apagarDiario).toHaveBeenCalledTimes(2);
      expect(haAvisoDeApagado()).toBe(false);
    });
  },
);

describe('Apagar o diário no navegador', () => {
  it('Enter no campo passa pela checagem; com a palavra, apaga', async () => {
    await montar('light');
    campo().focus();
    await act(async () => userEvent.keyboard('{Enter}'));
    expect(apagarDiario).not.toHaveBeenCalled();
    expect(raiz.textContent).toContain(textos.erroDoCampo);
    await act(async () => userEvent.keyboard(' apagar '));
    await act(async () => userEvent.keyboard('{Enter}'));
    expect(apagarDiario).toHaveBeenCalledTimes(1);
    expect(haAvisoDeApagado()).toBe(true);
  });

  it('o erro é um alerta inserido de novo a cada tentativa', async () => {
    await montar('light');
    campo().focus();
    await act(async () => userEvent.keyboard('{Enter}'));
    const primeiro = raiz.querySelector('[role="alert"]');
    expect(primeiro?.textContent).toBe(textos.erroDoCampo);
    expect(document.activeElement).toBe(campo());
    await act(async () => userEvent.keyboard('{Enter}'));
    const segundo = raiz.querySelector('[role="alert"]');
    expect(segundo?.textContent).toBe(textos.erroDoCampo);
    expect(segundo).not.toBe(primeiro);
    expect(raiz.querySelectorAll('[role="alert"]').length).toBe(1);
    expect(
      document.getElementById(
        campo().getAttribute('aria-describedby') as string,
      ),
    ).toBe(segundo);
  });

  it('lista com papéis e o marcador escondido do leitor de tela', async () => {
    await montar('light');
    expect(
      raiz.querySelectorAll('[role="list"] > [role="listitem"]').length,
    ).toBe(4);
    const marcadores = raiz.querySelectorAll(
      '[role="listitem"] [aria-hidden="true"]',
    );
    expect(marcadores.length).toBe(4);
  });

  it('o botão Apagar o diário nunca fica desativado', async () => {
    await montar('light');
    expect(botao(textos.apagarDiario).getAttribute('aria-disabled')).not.toBe(
      'true',
    );
  });
});
