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
jest.mock('expo-router', () => ({
  useRouter: () => mockRoteador,
  usePathname: () => '/privacidade-e-dados/apagar',
}));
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
        <TelaApagarDiario repositorio={{ apagarDiario }} />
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
  await act(async () => react.unmount());
  raiz.remove();
});

const campo = () => raiz.querySelector('input') as HTMLInputElement;
const botao = (nome: string) =>
  Array.from(raiz.querySelectorAll('[role="button"]')).find((e) =>
    e.textContent?.includes(nome),
  ) as HTMLElement;

async function violacoes() {
  const resultado = await axe.run(raiz, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  return resultado.violations.map((v) => `${v.id}: ${v.nodes.length}`);
}

describe.each(['light', 'dark'] as const)('Apagar o diário no tema %s', (e) => {
  it('sem erro: sem violações do axe e atributos do campo', async () => {
    await montar(e);
    expect(await violacoes()).toEqual([]);
    expect(campo().getAttribute('autocomplete')).toBe('off');
    expect(campo().getAttribute('autocapitalize')).toBe('characters');
    expect(campo().getAttribute('spellcheck')).toBe('false');
    expect(campo().getAttribute('aria-invalid')).toBe('false');
  });

  it('com erro: sem violações, aria-invalid, descrição e foco no campo', async () => {
    await montar(e);
    botao(textos.apagarDiario).focus();
    await act(async () => userEvent.click(botao(textos.apagarDiario)));
    expect(apagarDiario).not.toHaveBeenCalled();
    expect(campo().getAttribute('aria-invalid')).toBe('true');
    const id = campo().getAttribute('aria-describedby') as string;
    expect(document.getElementById(id)?.textContent).toBe(textos.erroDoCampo);
    expect(document.activeElement).toBe(campo());
    expect(await violacoes()).toEqual([]);
  });
});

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

  it('o botão Apagar o diário nunca fica desativado', async () => {
    await montar('light');
    expect(botao(textos.apagarDiario).getAttribute('aria-disabled')).not.toBe(
      'true',
    );
  });
});
