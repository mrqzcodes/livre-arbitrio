import axe from 'axe-core';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import { ProvedorDeTema } from '../../../ui/tema';
import { avisoEmPopUp, cores, duracao } from '../../../ui/tokens';
import { simularFocoVisivel } from '../../../ui/testes/modalidade-de-entrada';
import {
  AvisoDeApagado,
  definirAvisoDeApagado,
  limparAvisoDeApagado,
} from '../aviso-de-apagado';
import { TelaDoDiario } from '../tela-do-diario';
import { registroEm } from './fixtures';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// O pop-up de apagado (VF-25). Lugar na tela, barra, rolagem e foco no navegador de
// verdade estão em app/e2e/aviso-de-apagado.spec.mjs.
let mockReduzido = false;
jest.mock('../../../ui/movimento', () => ({
  ...jest.requireActual('../../../ui/movimento'),
  useMovimentoReduzido: () => mockReduzido,
}));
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

const fonte: FonteDeRegistros = {
  observarRegistros: (ouvinte) => {
    ouvinte([registroEm(2026, 11, 20, 9, 20, { id: 'a' })]);
    return () => {};
  },
};

let recipiente: HTMLElement;
let raiz: Root;
let restaurarFoco: () => void;

beforeEach(() => {
  jest.useFakeTimers();
  simularEsquema('light');
  mockReduzido = false;
  restaurarFoco = simularFocoVisivel();
  recipiente = document.body.appendChild(document.createElement('div'));
  raiz = createRoot(recipiente);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  recipiente.remove();
  limparAvisoDeApagado();
  restaurarFoco();
  jest.useRealTimers();
});

const montar = (comODiario = false) =>
  act(async () =>
    raiz.render(
      <ProvedorDeTema>
        {comODiario ? (
          <TelaDoDiario
            vista="lista"
            origem="/meu-diario/linha-do-tempo"
            fonte={fonte}
          />
        ) : null}
        <AvisoDeApagado />
      </ProvedorDeTema>,
    ),
  );
const avisar = (texto: string) => act(async () => definirAvisoDeApagado(texto));
const esperar = (milissegundos: number) =>
  act(async () => jest.advanceTimersByTime(milissegundos));
// O movimento de entrada ou de saída inteiro. A saída só começa depois que o tempo na
// tela acaba e o React redesenha: é sempre uma espera à parte.
const assentar = () => esperar(duracao.registroAoLado + 50);
const regiao = () =>
  recipiente.querySelector<HTMLElement>('[role="status"]') as HTMLElement;
const popUp = () =>
  recipiente.querySelector<HTMLElement>('[data-testid="aviso-de-apagado"]');
// O React ouve o par pointerover/pointerout para o enter e o leave.
const ponteiro = (evento: 'pointerover' | 'pointerout', tipo: string) =>
  act(async () => {
    const doPonteiro = new MouseEvent(evento, {
      bubbles: true,
      relatedTarget: document.body,
    });
    Object.defineProperty(doPonteiro, 'pointerType', { value: tipo });
    popUp()!.dispatchEvent(doPonteiro);
  });

describe.each(['light', 'dark'] as const)('pop-up de apagado, %s', (tema) => {
  beforeEach(() => simularEsquema(tema));

  it('entra na região que já existia, sem o foco e sem violação do axe', async () => {
    await montar();
    const antes = regiao();
    expect(antes.textContent).toBe('');
    await avisar('Escolha e retorno apagados.');
    expect(regiao()).toBe(antes);
    expect(antes.textContent).toBe('Escolha e retorno apagados.');
    expect(document.activeElement).toBe(document.body);
    await assentar();
    const paleta = cores[tema === 'light' ? 'claro' : 'escuro'];
    const cor = document.createElement('i');
    cor.style.borderColor = paleta.bordaDaOpcao;
    expect(popUp()!.style.borderTopColor).toBe(cor.style.borderTopColor);
    // O axe espera por temporizadores de verdade.
    jest.useRealTimers();
    const resultado = await axe.run(recipiente, {
      rules: {
        'color-contrast': { enabled: false },
        region: { enabled: false },
      },
    });
    expect(resultado.violations.map((violacao) => violacao.id)).toEqual([]);
  });
});

describe('tempo na tela', () => {
  it('some sozinho depois de 6 segundos e não deixa o texto na página', async () => {
    await montar();
    await avisar('Registro apagado.');
    expect(avisoEmPopUp.tempo).toBe(6000);
    await esperar(avisoEmPopUp.tempo - 1);
    expect(regiao().textContent).toBe('Registro apagado.');
    await esperar(1);
    await assentar();
    expect(popUp()).toBeNull();
    expect(document.body.textContent).not.toContain('apagado');
    expect(regiao()).toBeTruthy();
  });

  it('com o mouse em cima, o tempo para e depois segue de onde estava', async () => {
    await montar();
    await avisar('Registro apagado.');
    await esperar(4000);
    await ponteiro('pointerover', 'mouse');
    await esperar(60000);
    expect(popUp()).not.toBeNull();
    await ponteiro('pointerout', 'mouse');
    await esperar(1900);
    expect(popUp()).not.toBeNull();
    await esperar(100);
    await assentar();
    expect(popUp()).toBeNull();
  });

  it('o toque não é ponteiro parado em cima: o tempo segue', async () => {
    await montar();
    await avisar('Registro apagado.');
    await ponteiro('pointerover', 'touch');
    await esperar(avisoEmPopUp.tempo);
    await assentar();
    expect(popUp()).toBeNull();
  });

  it('com o foco do teclado nele, mostra o anel e o tempo para', async () => {
    await montar();
    await avisar('Registro apagado.');
    await esperar(5000);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    await act(async () => popUp()!.focus());
    expect(document.activeElement).toBe(popUp());
    expect(popUp()!.style.outlineStyle).toBe('solid');
    await esperar(60000);
    expect(popUp()).not.toBeNull();
    await act(async () => popUp()!.blur());
    expect(popUp()!.style.outlineStyle).not.toBe('solid');
    await esperar(1000);
    await assentar();
    expect(popUp()).toBeNull();
  });

  it('outro aviso, mesmo com o mesmo texto, toma o lugar do primeiro e recomeça o tempo', async () => {
    await montar();
    await avisar('Registro apagado.');
    await esperar(5000);
    const primeiro = popUp();
    await avisar('Registro apagado.');
    // Outro nó: para o leitor de tela, é um texto que chegou agora.
    expect(popUp()).not.toBe(primeiro);
    expect(regiao().textContent).toBe('Registro apagado.');
    await esperar(5900);
    expect(popUp()).not.toBeNull();
    await esperar(100);
    await assentar();
    expect(popUp()).toBeNull();
  });

  it('outro aviso enquanto o primeiro sai fica na tela', async () => {
    await montar();
    await avisar('Registro apagado.');
    await esperar(avisoEmPopUp.tempo + 50);
    expect(popUp()).not.toBeNull();
    await avisar('Escolha apagada.');
    await esperar(1000);
    expect(regiao().textContent).toBe('Escolha apagada.');
  });
});

describe('movimento', () => {
  it('sobe com fade e, no lugar, fica sem transform', async () => {
    await montar();
    await avisar('Registro apagado.');
    await esperar(32);
    expect(popUp()!.style.transform).toMatch(/translateY\([\d.]+px\)/);
    expect(Number(popUp()!.style.opacity)).toBeLessThan(1);
    await assentar();
    expect(popUp()!.style.transform).toBe('');
    expect(Number(popUp()!.style.opacity)).toBe(1);
  });

  it('com "reduzir movimento", aparece e some na hora, sem deslocamento', async () => {
    mockReduzido = true;
    await montar();
    await avisar('Registro apagado.');
    expect(popUp()!.style.transform).toBe('');
    expect(Number(popUp()!.style.opacity)).toBe(1);
    await esperar(avisoEmPopUp.tempo);
    expect(popUp()).toBeNull();
  });
});

describe('na volta ao diário', () => {
  it('o foco vai ao título sem rolar e continua nele quando o aviso some', async () => {
    const focar = jest.spyOn(HTMLElement.prototype, 'focus');
    definirAvisoDeApagado('Registro apagado.');
    await montar(true);
    const titulo = recipiente.querySelector('h1') as HTMLElement;
    expect(titulo.textContent).toBe('Meu diário');
    expect(document.activeElement).toBe(titulo);
    expect(focar).toHaveBeenCalledWith({ preventScroll: true });
    expect(focar).toHaveBeenCalledTimes(1);
    await esperar(avisoEmPopUp.tempo);
    await assentar();
    expect(popUp()).toBeNull();
    // Sem o tabindex, o navegador tiraria o foco do título.
    expect(titulo.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(titulo);
    expect(focar).toHaveBeenCalledTimes(1);
    focar.mockRestore();
  });

  it('sem aviso, o foco não vai ao título', async () => {
    await montar(true);
    expect(popUp()).toBeNull();
    expect(document.activeElement).toBe(document.body);
  });
});
