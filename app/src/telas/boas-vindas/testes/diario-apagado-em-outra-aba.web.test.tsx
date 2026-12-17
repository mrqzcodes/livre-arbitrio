import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { repositorioEmMemoria } from '../../registro/testes/repositorio-em-memoria';
import { FluxoDoRegistro } from '../../registro/fluxo-do-registro';
import { ProvedorDeTema } from '../../../ui/tema';
import {
  adotarIdentificadorAtual,
  reiniciarDiarioApagadoEmOutraAba,
  useDiarioApagadoEmOutraAba,
} from '../diario-apagado-em-outra-aba';
import { definirFase, lerFase, reiniciarBoasVindas } from '../estado';
import { PortaoDasBoasVindas } from '../portao';
import { textos } from '../textos';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let receberAviso: (() => void) | undefined;
const mockCancelar = jest.fn();
jest.mock('../../../dados/aviso-entre-abas', () => ({
  observarDiarioApagado: (ouvinte: () => void) => {
    receberAviso = ouvinte;
    return mockCancelar;
  },
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn() }),
  usePathname: () => '/meu-diario',
  useRootNavigationState: () => ({ key: 'raiz' }),
}));
jest.mock('../../../ui/largura-da-janela', () => ({
  useLarguraDaJanela: () => 390,
}));

let raiz: HTMLElement;
let react: Root;
let identificador: string | null;
let falhaNaLeitura: boolean;
const repositorio = {
  lerIdentificadorDoDiario: jest.fn(async () => {
    if (falhaNaLeitura) throw new Error('x');
    return identificador;
  }),
  lerPreferencia: jest.fn(async () => true),
  gravarPreferencia: jest.fn(async () => {}),
};
const memoria = repositorioEmMemoria();
const fluxo = { ...memoria, ...repositorio };
const textoDoRascunho = 'Texto do rascunho aberto.';

// Faz o papel do layout: o hook observa e esconde o conteúdo ao conferir.
function Raiz() {
  const conferindo = useDiarioApagadoEmOutraAba(repositorio);
  return (
    <ProvedorDeTema>
      <div data-testid="conteudo" hidden={conferindo}>
        <PortaoDasBoasVindas repositorio={repositorio}>
          <FluxoDoRegistro repositorio={fluxo} aoVoltarAoDiario={() => {}} />
        </PortaoDasBoasVindas>
      </div>
    </ProvedorDeTema>
  );
}

function simularEsquema() {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (consulta: string) => ({
      matches: consulta.includes('light'),
      media: consulta,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

beforeEach(async () => {
  simularEsquema();
  receberAviso = undefined;
  identificador = 'diario-a';
  falhaNaLeitura = false;
  reiniciarBoasVindas();
  reiniciarDiarioApagadoEmOutraAba();
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
  await act(async () => react.render(<Raiz />));
  await act(async () => {
    await new Promise((resolver) => setTimeout(resolver, 0));
  });
});
afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
});

const area = () => document.querySelector('textarea');
const conteudo = () =>
  document.querySelector<HTMLElement>('[data-testid="conteudo"]')!;
const esperar = () =>
  act(async () => {
    await new Promise((resolver) => setTimeout(resolver, 0));
  });

async function escreverRascunho() {
  await act(async () => {
    const definir = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      'value',
    )!.set!;
    definir.call(area(), textoDoRascunho);
    area()!.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function voltarDaMemoria(persisted: boolean) {
  await act(async () => {
    const evento = new Event('pageshow') as Event & { persisted: boolean };
    evento.persisted = persisted;
    window.dispatchEvent(evento);
  });
  await esperar();
}

async function ficarVisivel() {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    value: 'visible',
  });
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await esperar();
}

describe('aviso recebido', () => {
  it('troca o rascunho aberto pelas boas-vindas com o aviso, e ele não volta depois de Começar', async () => {
    await escreverRascunho();
    expect(area()!.value).toBe(textoDoRascunho);
    await act(async () => receberAviso!());
    expect(lerFase()).toBe('mostrar');
    expect(area()).toBeNull();
    expect(document.body.textContent).not.toContain(textoDoRascunho);
    await act(async () => {
      await new Promise((resolver) => setTimeout(resolver, 300));
    });
    expect(document.body.textContent).toContain(textos.apagado);
    const comecar = Array.from(
      document.querySelectorAll<HTMLElement>('[role="button"]'),
    ).find((botao) => botao.textContent === textos.botao)!;
    await act(async () => userEvent.setup().click(comecar));
    await esperar();
    expect(lerFase()).toBe('passar');
    expect(area()!.value).toBe('');
  });

  it('observa antes de ler o banco e cancela ao sair', async () => {
    expect(receberAviso).toBeDefined();
    await act(async () => react.unmount());
    expect(mockCancelar).toHaveBeenCalled();
    react = createRoot(raiz);
  });
});

describe('aviso perdido', () => {
  it('pageshow com persisted e identificador igual: a aba segue como estava', async () => {
    await escreverRascunho();
    await voltarDaMemoria(true);
    expect(lerFase()).toBe('passar');
    expect(conteudo().hidden).toBe(false);
    expect(area()!.value).toBe(textoDoRascunho);
  });

  it('pageshow com persisted: o conteúdo fica escondido até a comparação terminar', async () => {
    let terminar!: () => void;
    repositorio.lerIdentificadorDoDiario.mockImplementationOnce(
      () =>
        new Promise<string | null>((resolver) => {
          terminar = () => resolver('diario-a');
        }),
    );
    await act(async () => {
      const evento = new Event('pageshow') as Event & { persisted: boolean };
      evento.persisted = true;
      window.dispatchEvent(evento);
    });
    expect(conteudo().hidden).toBe(true);
    await act(async () => terminar());
    await esperar();
    expect(conteudo().hidden).toBe(false);
  });

  it('pageshow sem persisted não faz nada', async () => {
    identificador = 'diario-b';
    await voltarDaMemoria(false);
    expect(lerFase()).toBe('passar');
  });

  it('pageshow com persisted e identificador trocado: boas-vindas com o aviso', async () => {
    await escreverRascunho();
    identificador = 'diario-b';
    await voltarDaMemoria(true);
    expect(lerFase()).toBe('mostrar');
    expect(document.body.textContent).not.toContain(textoDoRascunho);
    expect(conteudo().hidden).toBe(false);
    await act(async () => {
      await new Promise((resolver) => setTimeout(resolver, 300));
    });
    expect(document.body.textContent).toContain(textos.apagado);
  });

  it('aba que volta a ficar visível: igual mantém, trocado avisa uma vez só', async () => {
    await escreverRascunho();
    await ficarVisivel();
    expect(lerFase()).toBe('passar');
    expect(area()!.value).toBe(textoDoRascunho);
    identificador = 'diario-b';
    await ficarVisivel();
    expect(lerFase()).toBe('mostrar');
    definirFase('passar');
    await ficarVisivel();
    expect(lerFase()).toBe('passar');
  });

  it('falha ao ler o identificador na volta: a aba segue como estava', async () => {
    await escreverRascunho();
    falhaNaLeitura = true;
    await voltarDaMemoria(true);
    expect(lerFase()).toBe('passar');
    expect(area()!.value).toBe(textoDoRascunho);
    expect(conteudo().hidden).toBe(false);
  });
});

describe('a aba que apagou', () => {
  it('o identificador novo dela não dispara o aviso depois', async () => {
    identificador = 'diario-novo';
    await act(async () => {
      await adotarIdentificadorAtual(repositorio);
    });
    await ficarVisivel();
    await voltarDaMemoria(true);
    expect(lerFase()).toBe('passar');
  });
});
