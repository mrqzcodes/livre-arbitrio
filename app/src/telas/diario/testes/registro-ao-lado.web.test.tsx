import axe from 'axe-core';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { useFocoDeQuemSome } from '../../../ui/foco-ao-voltar';
import { ProvedorDeTema } from '../../../ui/tema';
import { duracao } from '../../../ui/tokens';
import { registro } from '../../registro-aberto/testes/fixtures';
import { esquecerAbertura } from '../abertura';
import {
  AvisoDeApagado,
  definirAvisoDeApagado,
  limparAvisoDeApagado,
} from '../aviso-de-apagado';
import type { RegistroAoLado } from '../rotas-do-diario';
import { TelaDoDiario } from '../tela-do-diario';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// Lista e registro lado a lado (RD-09). Endereço e histórico estão em
// src/testes/lista-e-registro.test.tsx; medidas, curva, rolagem e foco de verdade,
// em app/e2e/lista-e-registro.spec.mjs.
let mockLargura = 1280;
jest.mock('../../../ui/largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura,
}));
let mockReduzido = false;
jest.mock('../../../ui/movimento', () => ({
  ...jest.requireActual('../../../ui/movimento'),
  useMovimentoReduzido: () => mockReduzido,
}));
const mockTrocarEndereco = jest.fn();
// Um Link por linha desenhada: conta quantas se redesenham.
const mockLinks = jest.fn();
jest.mock('expo-router', () => {
  const { cloneElement, createElement } = jest.requireActual('react');
  const roteador = {
    push: () => {},
    navigate: () => {},
    replace: (destino: string) => mockTrocarEndereco(destino),
  };
  return {
    useRouter: () => roteador,
    Link: ({
      children,
      href,
      push,
    }: {
      children: never;
      href: string | { pathname: string; params: { id: string } };
      push?: boolean;
    }) => {
      // Os do aviso de apoio: um telefone ou um site, com texto dentro.
      if (typeof href === 'string')
        return createElement('a', { href }, children);
      mockLinks(href.params.id, push);
      return cloneElement(children, {
        href: `${href.pathname}?id=${href.params.id}`,
      });
    },
  };
});
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));

const HOJE = new Date(2026, 10, 21, 12, 0);
const vivencia = registro({
  id: 'vivencia',
  texto: 'Almocei com calma.',
  quando: [2026, 11, 20, 12, 30],
});
const escolha = registro({
  id: 'escolha',
  tipo: 'escolha',
  texto: 'Decidi caminhar.',
  prazo_retorno: '7_dias',
  data_retorno: '2026-11-26',
  alerta_apoio: true,
  quando: [2026, 11, 19, 9, 20],
});
const retorno = registro({
  id: 'retorno',
  tipo: 'retorno',
  escolha_id: 'escolha',
  texto: 'Caminhei.',
  quando: [2026, 11, 18, 9, 20],
});
const todos = [vivencia, escolha, retorno];

let recipiente: HTMLElement;
let raiz: Root;
let gravados: RegistroCompleto[];
let ouvintes: Set<(lidos: RegistroCompleto[]) => void>;
const observarRegistros = jest.fn(
  (ouvinte: (lidos: RegistroCompleto[]) => void) => {
    ouvintes.add(ouvinte);
    ouvinte(gravados);
    return () => ouvintes.delete(ouvinte);
  },
);
const fonte = { observarRegistros };
const listarMarcas = jest.fn(async () => []);
const fonteDoPedido = { listarMarcas } as never;
const gravar = (registros: RegistroCompleto[]) =>
  act(async () => {
    gravados = registros;
    ouvintes.forEach((ouvinte) => ouvinte(registros));
  });

beforeEach(() => {
  jest.useFakeTimers({ now: HOJE });
  jest.clearAllMocks();
  mockLargura = 1280;
  mockReduzido = false;
  esquecerAbertura();
  limparAvisoDeApagado();
  gravados = todos;
  ouvintes = new Set();
  recipiente = document.body.appendChild(document.createElement('div'));
  raiz = createRoot(recipiente);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  recipiente.remove();
  jest.useRealTimers();
});

// Como no layout raiz.
const Raiz = ({ children }: { children: ReactNode }) => {
  useFocoDeQuemSome();
  return <ProvedorDeTema>{children}</ProvedorDeTema>;
};
type Tela = {
  escolhido?: string;
  vista?: 'lista' | 'calendario';
  coberto?: boolean;
};
const montar = ({ escolhido, vista = 'lista', coberto }: Tela = {}) => {
  const aoLado: RegistroAoLado | undefined = escolhido
    ? { id: escolhido, via: undefined }
    : undefined;
  return act(async () =>
    raiz.render(
      <Raiz>
        <TelaDoDiario
          vista={vista}
          origem="/meu-diario"
          aoLado={aoLado}
          coberto={coberto}
          fonte={fonte}
          fonteDoPedido={fonteDoPedido}
          hoje={HOJE}
        />
        <AvisoDeApagado />
      </Raiz>,
    ),
  );
};
// O relógio é falso: só anda aqui, e não com a velocidade da máquina.
const passar = (tempo: number) =>
  act(async () => jest.advanceTimersByTime(tempo));
const coluna = () =>
  document.querySelector<HTMLElement>('[data-testid="registro-ao-lado"]');
const tipoAoLado = () => coluna()?.querySelector('h2')?.textContent;
const linha = (id: string) =>
  document.querySelector<HTMLElement>(
    `[data-testid="lista-do-diario"] a[href="/registro?id=${id}"]`,
  );
const atuais = () =>
  Array.from(document.querySelectorAll('a[aria-current]')).map((atual) =>
    atual.getAttribute('href'),
  );
const partes = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>(
      '[data-testid="registro-que-entra"]',
    ),
  ).map(({ style: { opacity, transform } }) => ({ opacity, transform }));
const noLugar = { opacity: '1', transform: '' };

describe('o que a terceira coluna mostra', () => {
  it('sem registro escolhido, o primeiro da lista, que fica marcado nela', async () => {
    await montar();
    expect(tipoAoLado()).toBe('Vivência');
    expect(coluna()?.textContent).toContain('Almocei com calma.');
    expect(atuais()).toEqual(['/registro?id=vivencia']);
    expect(mockTrocarEndereco).not.toHaveBeenCalled();
  });

  it('com o diário vazio, nada: nem coluna, nem texto novo', async () => {
    gravados = [];
    await montar();
    expect(coluna()).toBeNull();
    expect(document.body.textContent).toContain(
      'Os registros aparecem aqui, do mais recente para o mais antigo.',
    );
  });

  it('no Calendário e abaixo de 1.200 px, não há coluna nem marca', async () => {
    await montar({ vista: 'calendario' });
    expect(coluna()).toBeNull();
    mockLargura = 1199;
    await montar();
    expect(linha('vivencia')).not.toBeNull();
    expect(coluna()).toBeNull();
    expect(atuais()).toEqual([]);
    mockLargura = 1200;
    await montar();
    expect(tipoAoLado()).toBe('Vivência');
  });

  it('o registro escolhido, com as ações de hoje, sem "Voltar" e sem editar', async () => {
    await montar({ escolhido: 'escolha' });
    expect(tipoAoLado()).toBe('Escolha');
    expect(atuais()).toEqual(['/registro?id=escolha']);
    expect(coluna()?.textContent).toContain('Decidi caminhar.');
    expect(
      Array.from(coluna()!.querySelectorAll('[role="button"], button')).map(
        (botao) => botao.textContent,
      ),
    ).toEqual(['Apagar registro']);
    expect(coluna()?.textContent).not.toMatch(/voltar|editar/i);
    expect(coluna()?.querySelector('input, textarea')).toBeNull();
  });

  it('"Pedido de retorno apagado." aparece uma vez, com o foco no título ao lado, até trocar de registro', async () => {
    definirAvisoDeApagado('Pedido de retorno apagado.');
    await montar({ escolhido: 'escolha' });
    const avisos = () =>
      Array.from(document.querySelectorAll('[role="status"]')).map(
        (aviso) => aviso.textContent,
      );
    expect(avisos()).toEqual(['Pedido de retorno apagado.']);
    expect(coluna()?.textContent).not.toContain('Pedido de retorno apagado.');
    expect(document.activeElement).toBe(coluna()?.querySelector('h2'));
    await montar({ escolhido: 'retorno' });
    await passar(duracao.registroAoLado + 50);
    expect(avisos()).toEqual(['']);
    await montar({ escolhido: 'escolha' });
    expect(avisos()).toEqual(['']);
  });
});

describe('registro que não existe mais', () => {
  it('endereço de um que não existe: mostra o primeiro e troca o endereço pelo da lista', async () => {
    await montar({ escolhido: 'outro' });
    expect(tipoAoLado()).toBe('Vivência');
    expect(mockTrocarEndereco).toHaveBeenCalledTimes(1);
    expect(mockTrocarEndereco).toHaveBeenCalledWith('/meu-diario');
  });

  it('apagado em outra aba: o texto sai da página na hora, e o primeiro entra', async () => {
    await montar({ escolhido: 'escolha' });
    expect(mockTrocarEndereco).not.toHaveBeenCalled();
    await gravar([vivencia, retorno]);
    expect(document.body.textContent).not.toContain('Decidi caminhar.');
    expect(tipoAoLado()).toBe('Vivência');
    expect(mockTrocarEndereco).toHaveBeenCalledWith('/meu-diario');
  });

  it('o último do diário, apagado em outra aba: a coluna fica vazia', async () => {
    gravados = [vivencia];
    await montar();
    await gravar([]);
    expect(coluna()).toBeNull();
    expect(document.body.textContent).not.toContain('Almocei com calma.');
  });

  it('atrás da folha, o texto também sai na hora, mas o endereço é o da folha e não muda', async () => {
    await montar({ escolhido: 'escolha' });
    await montar({ escolhido: 'escolha', coberto: true });
    await gravar([vivencia, retorno]);
    expect(document.body.textContent).not.toContain('Decidi caminhar.');
    expect(mockTrocarEndereco).not.toHaveBeenCalled();
    await montar({ escolhido: 'escolha' });
    expect(mockTrocarEndereco).toHaveBeenCalledWith('/meu-diario');
  });

  it('com a lista à vista, um registro novo entra na hora e não troca o que está ao lado', async () => {
    const novo = registro({
      id: 'novo',
      tipo: 'escolha',
      texto: 'Li um capítulo.',
      quando: [2026, 11, 21, 8, 0],
    });
    await montar({ escolhido: 'retorno' });
    await gravar([novo, ...todos]);
    expect(linha('novo')).not.toBeNull();
    expect(tipoAoLado()).toBe('Retorno');
  });
});

describe('trocar de registro', () => {
  it('não remonta a lista, não lê o diário de novo e só redesenha a linha que deixa e a que ganha a marca', async () => {
    await montar();
    await passar(5000);
    const lista = document.querySelector('[data-testid="lista-do-diario"]');
    const antes = todos.map(({ registro: { id } }) => linha(id));
    const leituras = observarRegistros.mock.calls.length;
    const leiturasDasMarcas = listarMarcas.mock.calls.length;
    mockLinks.mockClear();

    await montar({ escolhido: 'retorno' });
    expect(tipoAoLado()).toBe('Retorno');
    expect(document.querySelector('[data-testid="lista-do-diario"]')).toBe(
      lista,
    );
    expect(todos.map(({ registro: { id } }) => linha(id))).toEqual(antes);
    expect(observarRegistros).toHaveBeenCalledTimes(leituras);
    expect(listarMarcas).toHaveBeenCalledTimes(leiturasDasMarcas);
    // O terceiro é o cartão da escolha, no registro que abriu. Cada um que se abre é um
    // passo do histórico.
    expect(mockLinks.mock.calls).toEqual(
      expect.arrayContaining([
        ['vivencia', true],
        ['retorno', true],
        ['escolha', true],
      ]),
    );
    expect(mockLinks).toHaveBeenCalledTimes(3);
  });

  it('o primeiro já nasce no lugar; o escolhido entra da direita e assenta', async () => {
    await montar();
    expect(partes()).toEqual([noLugar, noLugar]);
    await montar({ escolhido: 'retorno' });
    for (const { opacity, transform } of partes()) {
      expect(Number(opacity)).toBeLessThan(1);
      expect(transform).toMatch(/^translateX\((1[0-2]|\d)(\.\d+)?px\)$/);
    }
    await passar(400);
    expect(partes()).toEqual([noLugar, noLugar]);
  });

  it('com "reduzir movimento", o registro aparece na hora, também se a preferência mudar no meio', async () => {
    await montar();
    await montar({ escolhido: 'retorno' });
    expect(partes()).not.toEqual([noLugar, noLugar]);
    mockReduzido = true;
    await montar({ escolhido: 'retorno' });
    await passar(20);
    expect(partes()).toEqual([noLugar, noLugar]);
    await montar({ escolhido: 'escolha' });
    expect(partes()).toEqual([noLugar, noLugar]);
  });
});

describe('foco, quando o registro ao lado troca', () => {
  const focado = () => document.activeElement?.textContent;
  const focarOApagar = () => {
    const apagar = Array.from(coluna()!.querySelectorAll('button')).at(-1)!;
    expect(apagar.textContent).toBe('Apagar registro');
    act(() => apagar.focus());
    return apagar;
  };

  it('de dentro da coluna, vai ao título do registro que entra', async () => {
    await montar({ escolhido: 'escolha' });
    focarOApagar();
    await montar({ escolhido: 'retorno' });
    expect(focado()).toBe('Retorno');
    expect(document.activeElement?.tagName).toBe('H2');
    await montar({ escolhido: 'escolha' });
    expect(focado()).toBe('Escolha');
  });

  it('também com a pessoa em outra aba, onde ele foi apagado; sem outro registro, vai ao título da página', async () => {
    await montar();
    // Ao trocar de aba, o controle recebe `blur`, mas continua com o foco da página.
    const apagar = focarOApagar();
    act(() => {
      apagar.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    });
    expect(document.activeElement).toBe(apagar);
    await gravar([escolha]);
    expect(focado()).toBe('Escolha');
    await gravar([]);
    await passar(100);
    expect(focado()).toBe('Meu diário');
  });

  it('de fora da coluna, fica onde está, mesmo que já tenha passado por ela', async () => {
    await montar({ escolhido: 'escolha' });
    focarOApagar();
    act(() => linha('retorno')!.focus());
    await montar({ escolhido: 'retorno' });
    expect(document.activeElement).toBe(linha('retorno'));
    act(() => linha('retorno')!.blur());
    await montar({ escolhido: 'escolha' });
    expect(document.activeElement).toBe(document.body);
  });

  it('o controle focado some sem o registro trocar: vai ao título dele; de volta à lista, fica onde está', async () => {
    gravados = [vivencia, escolha];
    await montar({ escolhido: 'escolha' });
    const responder = Array.from(coluna()!.querySelectorAll('a')).find(
      ({ textContent }) => textContent === 'Responder antes do prazo',
    )!;
    act(() => responder.focus());
    // O retorno, guardado em outra aba, tira o link da tela.
    await gravar(todos);
    expect(responder.isConnected).toBe(false);
    expect(focado()).toBe('Escolha');
    expect(document.activeElement?.tagName).toBe('H2');
    act(() => linha('retorno')!.focus());
    await montar({ escolhido: 'retorno' });
    expect(document.activeElement).toBe(linha('retorno'));
  });
});

describe('o clique na linha do registro já aberto', () => {
  const clicar = (tecla?: string) => {
    const clique = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      ...(tecla ? { [tecla]: true } : {}),
    });
    act(() => void linha('escolha')!.dispatchEvent(clique));
    return clique;
  };

  it('não navega', async () => {
    await montar({ escolhido: 'escolha' });
    expect(clicar().defaultPrevented).toBe(true);
  });

  it.each(['altKey', 'ctrlKey', 'metaKey', 'shiftKey'])(
    'com %s, fica com o navegador',
    async (tecla) => {
      await montar({ escolhido: 'escolha' });
      expect(clicar(tecla).defaultPrevented).toBe(false);
    },
  );
});

describe('leitor de tela', () => {
  it('um só h1, o do diário; o registro é um h2, com as seções em h3', async () => {
    await montar({ escolhido: 'escolha' });
    const titulos = (nivel: string, dentro: ParentNode = document) =>
      Array.from(dentro.querySelectorAll(nivel)).map(
        (titulo) => titulo.textContent,
      );
    expect(titulos('h1')).toEqual(['Meu diário']);
    expect(titulos('h2', coluna()!)).toEqual(['Escolha']);
    expect(titulos('h3', coluna()!)).toEqual(
      expect.arrayContaining(['Peso deste registro', 'Retorno desta escolha']),
    );
    expect(titulos('h4, h5, h6')).toEqual([]);
  });

  it('a coluna é uma região com o nome do registro', async () => {
    await montar({ escolhido: 'escolha' });
    expect(coluna()?.getAttribute('role')).toBe('region');
    expect(
      document.getElementById(coluna()!.getAttribute('aria-labelledby')!)
        ?.textContent,
    ).toBe('Escolha');
  });

  it('a troca só anuncia o tipo, o dia e a hora, pela mesma área que já estava na tela', async () => {
    await montar();
    const anuncio = () => coluna()?.querySelector('[aria-live="polite"]');
    const antes = anuncio();
    expect(antes).not.toBeNull();
    await montar({ escolhido: 'escolha' });
    expect(anuncio()).toBe(antes);
    expect(anuncio()?.textContent).toBe(
      'EscolhaQuinta-feira, 19 de novembro de 2026 · 09h20',
    );
    expect(document.querySelectorAll('[aria-live]')).toHaveLength(1);
  });

  it('com o foco no título, a área se cala: ele já é lido ali. Sem ele, volta a anunciar', async () => {
    await montar({ escolhido: 'escolha' });
    const area = coluna()!.querySelector('[aria-live]')!;
    act(() => coluna()!.querySelector('button')!.focus());
    expect(area.getAttribute('aria-live')).toBe('polite');
    await montar({ escolhido: 'retorno' });
    expect(document.activeElement).toBe(area.querySelector('h2'));
    expect(area.textContent).toContain('Retorno');
    expect(area.getAttribute('aria-live')).toBe('off');

    // Já antes da troca: o leitor de tela pode ignorar o texto que entra numa área
    // calada.
    act(() => linha('vivencia')!.focus());
    expect(area.getAttribute('aria-live')).toBe('polite');
    await montar({ escolhido: 'vivencia' });
    expect(area.isConnected).toBe(true);
    expect(area.textContent).toContain('Vivência');
    expect(area.getAttribute('aria-live')).toBe('polite');
  });
});

describe.each(['light', 'dark'])('tema %s', (esquema) => {
  beforeEach(() => {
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
  });

  it('o atual tem o fundo do painel, e o axe não acha violação', async () => {
    await montar({ escolhido: 'escolha' });
    const fundos = (id: string) =>
      Array.from(linha(id)!.querySelectorAll('*')).map(
        (parte) => getComputedStyle(parte).backgroundColor,
      );
    // A cor do tema chega por variável (tema.tsx).
    const painel = 'var(--la-painel)';
    expect(fundos('escolha')).toContain(painel);
    expect(fundos('vivencia')).not.toContain(painel);
    await passar(5000);
    jest.useRealTimers();
    // O contraste vem dos pares de tokens (contraste.test.ts); o jsdom não calcula
    // cor renderizada.
    const { violations } = await axe.run(recipiente, {
      rules: {
        'color-contrast': { enabled: false },
        region: { enabled: false },
      },
    });
    expect(
      violations.map(
        ({ id, nodes }) => `${id}: ${nodes.map((no) => no.html).join()}`,
      ),
    ).toEqual([]);
  });
});
