import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { repositorioEmMemoria } from '../../registro/testes/repositorio-em-memoria';
import {
  avisarRegistroGuardado,
  lerVolta,
  semVolta,
} from '../../diario/volta-ao-diario';
import { FluxoDoRegistro } from '../../registro/fluxo-do-registro';
import { ProvedorDeTema } from '../../../ui/tema';
import { FluxoDoRetorno } from '../../retorno/fluxo-do-retorno';
import { TelaRegistroAberto } from '../../registro-aberto/tela-registro-aberto';
import {
  registro,
  repositorioFalso,
} from '../../registro-aberto/testes/fixtures';
import {
  PRAZO_ESCONDIDA_EM_MS,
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
const mockRoteador = { replace: jest.fn(), push: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({
  // Mesmo objeto a cada chamada: os efeitos que dependem dele não repetem.
  useRouter: () => mockRoteador,
  useNavigation: () => ({ isFocused: () => true }),
  useFocusEffect: (efeito: () => void) =>
    jest.requireActual('react').useEffect(efeito, []),
  Link: ({ children, href }: { children: never; href: unknown }) =>
    jest.requireActual('react').cloneElement(children, {
      href: JSON.stringify(href),
    }),
  usePathname: () => '/meu-diario',
  useRootNavigationState: () => ({ key: 'raiz' }),
  useSegments: () => [],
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
const idDoRegistro = '0192f3a4-7b1c-7d2e-8f3a-5b6c7d8e9f01';
const textoDoRegistro = 'Texto do registro aberto.';
const textoDoRetorno = 'Rascunho do retorno aberto.';
const escolhaDoRetorno = registro({
  id: idDoRegistro,
  tipo: 'escolha',
  texto: 'Escolha que pede retorno.',
  prazo_retorno: '7_dias',
  data_retorno: '2026-11-29',
  pilares: [{ pilar: 'trabalho', parte: 'trabalho.carreira' }],
  quando: [2026, 11, 22, 9, 0],
});
const fluxoDoRetorno = {
  ...repositorio,
  buscarRegistro: memoria.buscarRegistro,
  guardarRegistro: memoria.guardarRegistro,
  listarRegistros: async () => [escolhaDoRetorno],
  listarMarcas: async () => [],
};

// Fora do componente: um repositório novo a cada desenho refaria a leitura.
const fonteDoRegistroAberto = repositorioFalso([
  registro({
    id: idDoRegistro,
    tipo: 'vivencia',
    texto: textoDoRegistro,
    pilares: [{ pilar: 'trabalho', parte: 'trabalho.carreira' }],
  }),
]);

type Filho = 'fluxo' | 'registro-aberto' | 'retorno';

function Raiz({ filho = 'fluxo' }: { filho?: Filho }) {
  useDiarioApagadoEmOutraAba(repositorio);
  return (
    <ProvedorDeTema>
      <div data-testid="conteudo">
        <PortaoDasBoasVindas repositorio={repositorio}>
          {filho === 'fluxo' ? (
            <FluxoDoRegistro
              repositorio={fluxo}
              aoFechar={() => {}}
              aoVoltarAoDiario={() => {}}
            />
          ) : filho === 'retorno' ? (
            <FluxoDoRetorno id={idDoRegistro} repositorio={fluxoDoRetorno} />
          ) : (
            <TelaRegistroAberto
              id={idDoRegistro}
              origem="/meu-diario"
              repositorio={fonteDoRegistroAberto}
            />
          )}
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
      // "Reduzir movimento" ligado: os passos do registro trocam na hora.
      matches: consulta.includes('light') || consulta.includes('reduce'),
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
const esperar = () =>
  act(async () => {
    await new Promise((resolver) => setTimeout(resolver, 0));
  });

async function escreverRascunho(texto = textoDoRascunho) {
  await act(async () => {
    const definir = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      'value',
    )!.set!;
    definir.call(area(), texto);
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
    avisarRegistroGuardado('guardado');
    await act(async () => receberAviso!());
    expect(lerVolta([])).toBe(semVolta);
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
    expect(document.documentElement.style.visibility).toBe('');
    expect(area()!.value).toBe(textoDoRascunho);
  });

  it('pageshow com persisted: a página fica escondida, na hora, até a comparação terminar', async () => {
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
    expect(document.documentElement.style.visibility).toBe('hidden');
    await act(async () => terminar());
    await esperar();
    expect(document.documentElement.style.visibility).toBe('');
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
    expect(document.documentElement.style.visibility).toBe('');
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
    expect(document.documentElement.style.visibility).toBe('');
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

describe('aviso recebido com outras telas abertas', () => {
  const trocarPara = async (filho: Filho) => {
    await act(async () => react.render(<Raiz filho={filho} />));
    await esperar();
  };

  it('registro aberto: o texto some da tela', async () => {
    await trocarPara('registro-aberto');
    expect(document.body.textContent).toContain(textoDoRegistro);
    await act(async () => receberAviso!());
    expect(lerFase()).toBe('mostrar');
    expect(document.body.textContent).not.toContain(textoDoRegistro);
  });

  it('rascunho de retorno: o texto some da tela', async () => {
    await trocarPara('retorno');
    await escreverRascunho(textoDoRetorno);
    expect(area()!.value).toBe(textoDoRetorno);
    await act(async () => receberAviso!());
    expect(lerFase()).toBe('mostrar');
    expect(area()).toBeNull();
    expect(document.body.textContent).not.toContain(textoDoRetorno);
    expect(document.body.textContent).not.toContain(
      'Escolha que pede retorno.',
    );
  });
});

describe('prazo e foco na volta da memória do navegador', () => {
  const pageshowPersistido = async () => {
    await act(async () => {
      const evento = new Event('pageshow') as Event & { persisted: boolean };
      evento.persisted = true;
      window.dispatchEvent(evento);
    });
  };
  let focar: jest.SpyInstance | undefined;
  const visibilidade = () => document.documentElement.style.visibility;
  afterEach(() => {
    jest.useRealTimers();
    focar?.mockRestore();
    focar = undefined;
  });

  it('leitura que nunca termina: a página reaparece como estava no prazo', async () => {
    await escreverRascunho();
    jest.useFakeTimers();
    repositorio.lerIdentificadorDoDiario.mockImplementationOnce(
      () => new Promise<string | null>(() => {}),
    );
    await pageshowPersistido();
    expect(visibilidade()).toBe('hidden');
    await act(async () => {
      await jest.advanceTimersByTimeAsync(PRAZO_ESCONDIDA_EM_MS - 1);
    });
    expect(visibilidade()).toBe('hidden');
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1);
    });
    expect(visibilidade()).toBe('');
    expect(area()!.value).toBe(textoDoRascunho);
    expect(lerFase()).toBe('passar');
  });

  it('leitura que termina depois do prazo: a página reaparece e, se mudou, vai às boas-vindas', async () => {
    await escreverRascunho();
    jest.useFakeTimers();
    let terminar!: (valor: string | null) => void;
    repositorio.lerIdentificadorDoDiario.mockImplementationOnce(
      () =>
        new Promise<string | null>((resolver) => {
          terminar = resolver;
        }),
    );
    await pageshowPersistido();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(PRAZO_ESCONDIDA_EM_MS);
    });
    expect(visibilidade()).toBe('');
    expect(lerFase()).toBe('passar');
    await act(async () => terminar('diario-b'));
    expect(lerFase()).toBe('mostrar');
    expect(visibilidade()).toBe('');
    expect(document.body.textContent).not.toContain(textoDoRascunho);
  });

  it('diário igual: o foco volta ao elemento de antes, sem rolar a página', async () => {
    focar = jest.spyOn(HTMLElement.prototype, 'focus');
    area()!.focus();
    const campo = area()!;
    focar.mockClear();
    let terminar!: (valor: string | null) => void;
    repositorio.lerIdentificadorDoDiario.mockImplementationOnce(
      () =>
        new Promise<string | null>((resolver) => {
          terminar = resolver;
        }),
    );
    await pageshowPersistido();
    campo.blur();
    await act(async () => terminar('diario-a'));
    expect(document.activeElement).toBe(campo);
    expect(focar).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('diário trocado: a aba não devolve o foco ao elemento antigo', async () => {
    focar = jest.spyOn(HTMLElement.prototype, 'focus');
    area()!.focus();
    focar.mockClear();
    identificador = 'diario-b';
    await voltarDaMemoria(true);
    expect(lerFase()).toBe('mostrar');
    expect(focar).not.toHaveBeenCalledWith({ preventScroll: true });
  });
});

describe('adoções e conferências fora de ordem', () => {
  it('adoção velha que termina depois não sobrescreve a nova', async () => {
    let terminarVelha!: (valor: string | null) => void;
    repositorio.lerIdentificadorDoDiario.mockImplementationOnce(
      () =>
        new Promise<string | null>((resolver) => {
          terminarVelha = resolver;
        }),
    );
    const velha = adotarIdentificadorAtual(repositorio);
    identificador = 'diario-novo';
    await act(async () => {
      await adotarIdentificadorAtual(repositorio);
    });
    await act(async () => {
      terminarVelha('diario-velho');
      await velha;
    });
    await ficarVisivel();
    expect(lerFase()).toBe('passar');
  });

  it('conferência em andamento quando a aba apaga: não avisa a própria aba', async () => {
    let terminarConferencia!: (valor: string | null) => void;
    repositorio.lerIdentificadorDoDiario.mockImplementationOnce(
      () =>
        new Promise<string | null>((resolver) => {
          terminarConferencia = resolver;
        }),
    );
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    identificador = 'diario-novo';
    await act(async () => {
      await adotarIdentificadorAtual(repositorio);
    });
    await act(async () => terminarConferencia('diario-novo'));
    await esperar();
    expect(lerFase()).toBe('passar');
  });
});
