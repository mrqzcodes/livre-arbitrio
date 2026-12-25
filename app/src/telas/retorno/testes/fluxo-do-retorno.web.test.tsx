import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { MarcaDaEscolha } from '../../../dados/repositorio';
import { DiarioApagadoErro } from '../../../dados/repositorio';
import {
  mostrarDiarioApagadoEmOutraAba,
  reiniciarDiarioApagadoEmOutraAba,
} from '../../boas-vindas/diario-apagado-em-outra-aba';
import {
  haAvisoDeApagado,
  lerFase,
  reiniciarBoasVindas,
} from '../../boas-vindas/estado';
import { ProvedorDeTema } from '../../../ui/tema';
import { montarRegistroAberto } from '../../registro-aberto/montar-registro-aberto';
import { RegistroNaLinha } from '../../diario/registro-na-linha';
import { registro } from '../../registro-aberto/testes/fixtures';
import {
  FluxoDoRegistro,
  rascunhoVazio,
} from '../../registro/fluxo-do-registro';
import {
  apagarTodosOsRascunhos,
  guardarRascunho,
  lerRascunho,
} from '../../registro/rascunhos';
import { repositorioEmMemoria } from '../../registro/testes/repositorio-em-memoria';
import { FluxoDoRetorno } from '../fluxo-do-retorno';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const mockLargura = jest.fn<number, []>();
jest.mock('../../../ui/largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura(),
}));
const mockReplace = jest.fn();
const mockVoltar = jest.fn();
const mockNaFrente = jest.fn<boolean, []>();
jest.mock('expo-router', () => {
  const { cloneElement } = jest.requireActual('react');
  const roteador = {
    push: () => {},
    replace: (...argumentos: unknown[]) => mockReplace(...argumentos),
    back: () => mockVoltar(),
    canGoBack: () => true,
  };
  return {
    useRouter: () => roteador,
    useNavigation: () => ({ isFocused: () => mockNaFrente() }),
    usePathname: () => '/registro/retorno',
    Link: ({ children, href }: { children: never; href: unknown }) =>
      cloneElement(children, { href: JSON.stringify(href) }),
  };
});

function simularEsquema(esquema: 'light' | 'dark') {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (consulta: string) => ({
      // "Reduzir movimento" ligado: os passos trocam na hora.
      matches: consulta.includes(esquema) || consulta.includes('reduce'),
      media: consulta,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

const idDaEscolha = '0192f3a4-7b1c-7d2e-8f3a-5b6c7d8e9f01';
const textoDaEscolha = 'Decidi caminhar no intervalo.';
const novaEscolha = (extras: Parameters<typeof registro>[0] | object = {}) =>
  registro({
    id: idDaEscolha,
    tipo: 'escolha',
    texto: textoDaEscolha,
    prazo_retorno: '7_dias',
    data_retorno: '2026-11-29',
    pilares: [
      { pilar: 'trabalho', parte: 'trabalho.carreira' },
      { pilar: 'lazer', parte: 'lazer.descanso' },
    ],
    emocoes: [{ emocao: 'calma', intensidade: 'media' }, { emocao: 'cansaco' }],
    quando: [2026, 11, 22, 9, 0],
    ...extras,
  } as Parameters<typeof registro>[0]);

let raiz: HTMLElement;
let react: Root;
let memoria = repositorioEmMemoria();
let repo = montarRepo([novaEscolha()]);

function montarRepo(
  existentes: ReturnType<typeof registro>[],
  marcas: MarcaDaEscolha[] = [],
) {
  memoria = repositorioEmMemoria();
  const listarRegistros = async () => [
    ...(await memoria.listarRegistros()),
    ...existentes,
  ];
  return {
    buscarRegistro: async (id: string) =>
      (await listarRegistros()).find((completo) => completo.registro.id === id),
    guardarRegistro: memoria.guardarRegistro,
    lerIdentificadorDoDiario: memoria.lerIdentificadorDoDiario,
    listarRegistros,
    listarMarcas: async () => marcas,
  };
}

beforeEach(() => {
  // Só a data é fixa (5 de dezembro de 2026): os temporizadores seguem reais.
  jest.useFakeTimers({
    now: new Date(2026, 11, 5, 12, 0),
    doNotFake: [
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'setImmediate',
      'clearImmediate',
      'nextTick',
      'queueMicrotask',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'requestIdleCallback',
      'cancelIdleCallback',
      'performance',
      'hrtime',
    ],
  });
  mockLargura.mockReturnValue(390);
  mockReplace.mockClear();
  mockVoltar.mockClear();
  mockNaFrente.mockReturnValue(true);
  simularEsquema('light');
  apagarTodosOsRascunhos();
  repo = montarRepo([novaEscolha()]);
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});

afterEach(async () => {
  jest.restoreAllMocks();
  await act(async () => react.unmount());
  raiz.remove();
  jest.useRealTimers();
});

async function montar(id: string | undefined | null = idDaEscolha) {
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <FluxoDoRetorno id={id ?? undefined} repositorio={repo} />
      </ProvedorDeTema>,
    );
  });
  await act(async () => {
    await new Promise((resolverPromessa) => setTimeout(resolverPromessa, 0));
  });
}

const botoes = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="button"]'));
const botaoPorNome = (nome: string) =>
  botoes().find(
    (botao) =>
      botao.textContent === nome || botao.getAttribute('aria-label') === nome,
  );
// Botão de um pilar, aberto ou fechado: fechado, o nome leva as partes.
const pilar = (nome: string) =>
  Array.from(document.querySelectorAll<HTMLElement>('[aria-expanded]')).find(
    (botao) => botao.textContent?.split(':')[0] === nome,
  );
const titulo = () => document.querySelector('[role="heading"][aria-level="1"]');
const alertas = () =>
  Array.from(document.querySelectorAll('[role="alert"]')).map(
    (alerta) => alerta.textContent,
  );
const ativo = () => document.activeElement as HTMLElement | null;
const linhas = () => document.body.textContent ?? '';
const mensagemDeFalha = 'Não foi possível guardar o registro. Tente novamente.';

async function tocar(no: HTMLElement | undefined) {
  if (!no) throw new Error('elemento não encontrado');
  const usuario = userEvent.setup();
  await act(async () => usuario.click(no));
}

async function escrever(texto: string) {
  const area = document.querySelector('textarea')!;
  await act(async () => {
    const set = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      'value',
    )!.set!;
    set.call(area, texto);
    area.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

const irParaMarcar = async (texto = 'Deu certo.') => {
  if (texto) await escrever(texto);
  await tocar(botaoPorNome('Continuar'));
};
const irParaRevisar = async (texto?: string) => {
  await irParaMarcar(texto);
  await tocar(botaoPorNome('Revisar retorno'));
};

async function violacoes() {
  const resultado = await axe.run(document.body, {
    rules: {
      'color-contrast': { enabled: false },
      region: { enabled: false },
    },
  });
  return resultado.violations.map(
    (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
  );
}

const retornoEsperado = {
  tipo: 'retorno',
  escolha_id: idDaEscolha,
  texto: 'Deu certo.',
  pilares: [
    { pilar: 'trabalho', parte: 'trabalho.carreira' },
    { pilar: 'lazer', parte: 'lazer.descanso' },
  ],
  emocoes: [{ emocao: 'calma', intensidade: 'media' }, { emocao: 'cansaco' }],
};

describe('passo Escrever do retorno', () => {
  it('mostra a escolha de origem, o rótulo com a data dela, a anotação vazia e o contador, nesta ordem', async () => {
    await montar();
    expect(titulo()?.textContent).toBe('Retorno');
    const tudo = linhas();
    const ordem = [
      'Retorno',
      'Sua escolha de 22 de novembro',
      `“${textoDaEscolha}”`,
      'Retorno da escolha de 22 de novembro (anotação opcional)',
      '0 / 5.000',
      'Continuar',
    ].map((trecho) => tudo.indexOf(trecho));
    expect(ordem.every((posicao) => posicao >= 0)).toBe(true);
    expect([...ordem].sort((primeiro, segundo) => primeiro - segundo)).toEqual(
      ordem,
    );
    const area = document.querySelector('textarea')!;
    expect(area.value).toBe('');
    expect(area.getAttribute('aria-label')).toBe(
      'Retorno da escolha de 22 de novembro (anotação opcional)',
    );
    expect(ativo()).toBe(area);
    await escrever('Deu certo.');
    expect(linhas()).toContain('10 / 5.000');
  });

  it('"Fechar" usa o histórico', async () => {
    await montar();
    await tocar(botaoPorNome('Fechar'));
    expect(mockVoltar).toHaveBeenCalledTimes(1);
  });

  it('"Descartar" só aparece com texto: as marcações são da escolha. Apaga o rascunho e sai', async () => {
    await montar();
    expect(botaoPorNome('Descartar')).toBeUndefined();
    await escrever('Deu certo.');
    expect(lerRascunho(idDaEscolha)?.rascunho.texto).toBe('Deu certo.');
    await tocar(botaoPorNome('Descartar'));
    expect(lerRascunho(idDaEscolha)).toBeUndefined();
    expect(mockVoltar).toHaveBeenCalledTimes(1);
  });

  it('no limite, o leitor de tela recebe o aviso completo, com "Continuar em novo registro"', async () => {
    await montar();
    // A região já está na tela, vazia: só assim a entrada do aviso é anunciada.
    const regiao = document.querySelector('[role="status"]')!;
    expect(regiao.textContent).toBe('');
    await escrever('a'.repeat(5000));
    expect(regiao.isConnected).toBe(true);
    expect(regiao.textContent).toBe(
      '5.000 / 5.000 caracteres' +
        'Os pilares e as emoções já vão marcados no próximo registro.' +
        'Continuar em novo registro',
    );
    expect(regiao.contains(botaoPorNome('Continuar em novo registro')!)).toBe(
      true,
    );
    expect(botaoPorNome('Continuar')).toBeDefined();
    await escrever('a'.repeat(4999));
    expect(regiao.textContent).toBe('');
  });
});

describe('passo Marcar do retorno', () => {
  it('vem com as partes, as emoções e as intensidades da escolha, com a ajuda, sem "É uma escolha" nem prazo', async () => {
    await montar();
    await irParaMarcar();
    expect(titulo()?.textContent).toBe('Retorno');
    expect(linhas()).toContain(
      'Os pilares e as emoções vêm marcados da escolha. Você pode mudar.',
    );
    expect(pilar('Trabalho')?.textContent).toBe('Trabalho: Carreira');
    expect(pilar('Lazer')?.textContent).toBe('Lazer: Descanso');
    expect(botaoPorNome('Calma')?.getAttribute('aria-pressed')).toBe('true');
    expect(botaoPorNome('Cansaço')?.getAttribute('aria-pressed')).toBe('true');
    const grupo = document.querySelector(
      '[aria-label="Intensidade de calma"]',
    )!;
    expect(
      Array.from(grupo.querySelectorAll('[role="button"]'))
        .filter((botao) => botao.getAttribute('aria-pressed') === 'true')
        .map((botao) => botao.textContent),
    ).toEqual(['Média']);
    expect(linhas()).not.toContain('É uma escolha');
    expect(document.querySelector('[role="switch"]')).toBeNull();
    expect(document.querySelector('[role="radio"]')).toBeNull();
  });

  it('sem pilar, mostra o erro do D-02 e não revisa', async () => {
    await montar();
    await irParaMarcar();
    for (const [nome, parte] of [
      ['Trabalho', 'Carreira'],
      ['Lazer', 'Descanso'],
    ] as const) {
      await tocar(pilar(nome));
      await tocar(
        Array.from(
          document.querySelectorAll<HTMLElement>('[role="checkbox"]'),
        ).find((opcao) => opcao.textContent?.startsWith(parte)),
      );
    }
    await tocar(botaoPorNome('Revisar retorno'));
    expect(titulo()?.textContent).toBe('Retorno');
    expect(alertas()).toEqual(['Escolha ao menos um pilar.']);
  });
});

describe('Revisar retorno', () => {
  it('mostra o título, a data da escolha, a anotação, as partes, as emoções e o aviso', async () => {
    await montar();
    await irParaRevisar();
    expect(titulo()?.textContent).toBe('Revisar retorno');
    expect(ativo()).toBe(titulo());
    const tudo = linhas();
    expect(tudo).toContain('Retorno da escolha de 22 de novembro');
    expect(tudo).toContain('Deu certo.');
    expect(tudo).toContain('Trabalho · Carreira');
    expect(tudo).toContain('Calma (média), Cansaço');
    expect(tudo).toContain(
      'Depois de guardar, o registro pode ser consultado ou apagado, mas não pode ser editado.',
    );
    expect(botaoPorNome('Guardar para sempre')).toBeDefined();
    expect(document.querySelector('textarea, input')).toBeNull();
  });

  it('a seta volta aos passos sem perder nada, quantas vezes for', async () => {
    await montar();
    await irParaRevisar();
    for (let contador = 0; contador < 2; contador += 1) {
      await tocar(botaoPorNome('Voltar'));
      expect(titulo()?.textContent).toBe('Retorno');
      expect(pilar('Lazer')?.textContent).toBe('Lazer: Descanso');
      await tocar(botaoPorNome('Voltar'));
      expect(document.querySelector('textarea')!.value).toBe('Deu certo.');
      await irParaRevisar('');
      expect(titulo()?.textContent).toBe('Revisar retorno');
    }
  });
});

describe('Guardar para sempre e Retorno guardado', () => {
  const guardar = async () => {
    await irParaRevisar();
    await tocar(botaoPorNome('Guardar para sempre'));
  };

  it('grava um retorno ligado à escolha e mostra o retorno guardado', async () => {
    await montar();
    await guardar();
    expect(memoria.guardarRegistro).toHaveBeenCalledTimes(1);
    expect(memoria.guardarRegistro).toHaveBeenCalledWith(retornoEsperado, null);
    expect(titulo()?.textContent).toBe('Retorno guardado');
    expect(ativo()).toBe(titulo());
    const tudo = linhas();
    expect(tudo).toContain('Salvo neste aparelho');
    expect(tudo).toContain('Deu certo.');
    expect(tudo).toContain('Trabalho · Carreira');
    expect(tudo).toContain('Calma · Média');
    expect(tudo).toContain('Peso deste registro');
    expect(tudo).toContain('Escolha deste retorno');
    expect(tudo).not.toContain('Retorno em');
    expect(botaoPorNome('Voltar ao diário')).toBeDefined();
    expect(document.querySelector('textarea, input')).toBeNull();
  });

  it('a escolha deste retorno é um link para a escolha, só com o id na rota', async () => {
    await montar();
    await guardar();
    const link = Array.from(
      document.querySelectorAll<HTMLElement>('[role="link"]'),
    ).find((elemento) =>
      elemento.getAttribute('aria-label')?.startsWith('Escolha deste'),
    )!;
    const href = link.getAttribute('href')!;
    expect(href).toContain(idDaEscolha);
    expect(href).not.toContain('caminhar');
  });

  it('"Voltar ao diário" vai a Meu diário', async () => {
    await montar();
    await guardar();
    await tocar(botaoPorNome('Voltar ao diário'));
    expect(mockReplace).toHaveBeenCalledWith('/meu-diario');
  });

  it('dois toques em "Guardar para sempre" gravam um retorno só', async () => {
    await montar();
    await irParaRevisar();
    const original = (
      memoria.guardarRegistro as jest.Mock
    ).getMockImplementation()!;
    let liberar!: () => void;
    (memoria.guardarRegistro as jest.Mock).mockImplementationOnce(
      async (erro: unknown) => {
        await new Promise<void>((resolver) => {
          liberar = resolver;
        });
        return original(erro);
      },
    );
    const botao = botaoPorNome('Guardar para sempre');
    await tocar(botao);
    await tocar(botao);
    await act(async () => liberar());
    expect(memoria.guardarRegistro).toHaveBeenCalledTimes(1);
    expect(await memoria.listarRegistros()).toHaveLength(1);
    expect(titulo()?.textContent).toBe('Retorno guardado');
  });

  it('se a gravação falha, fica na revisão com tudo, sem log nem vazamento, e dá para tentar de novo', async () => {
    const consoles = (['error', 'warn', 'log', 'info'] as const).map(
      (nomeDoMetodo) =>
        jest.spyOn(console, nomeDoMetodo).mockImplementation(() => {}),
    );
    await montar();
    await irParaRevisar();
    (memoria.guardarRegistro as jest.Mock).mockRejectedValueOnce(
      new Error('retorno invalido'),
    );
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Revisar retorno');
    expect(linhas()).toContain('Deu certo.');
    expect(alertas()).toEqual([mensagemDeFalha]);
    expect(linhas()).not.toContain('retorno invalido');
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Retorno guardado');
    expect(alertas()).toEqual([]);
    for (const espiaoDoConsole of consoles) {
      expect(JSON.stringify(espiaoDoConsole.mock.calls)).not.toContain(
        'Deu certo.',
      );
      expect(JSON.stringify(espiaoDoConsole.mock.calls)).not.toContain(
        'caminhar',
      );
    }
  });

  it('o rascunho não vai para URL nem para o armazenamento do navegador', async () => {
    const antes = window.location.href;
    await montar();
    await irParaRevisar();
    expect(window.location.href).toBe(antes);
    expect(window.history.state).toBeNull();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
});

describe('voltar com a gravação pendente e o alerta de falha', () => {
  it('Guardar pendente, a seta de voltar, "Revisar retorno" e Guardar gravam um retorno só', async () => {
    await montar();
    await irParaRevisar();
    const original = (
      memoria.guardarRegistro as jest.Mock
    ).getMockImplementation()!;
    let liberar!: () => void;
    (memoria.guardarRegistro as jest.Mock).mockImplementationOnce(
      async (erro: unknown) => {
        await new Promise<void>((resolver) => {
          liberar = resolver;
        });
        return original(erro);
      },
    );
    await tocar(botaoPorNome('Guardar para sempre'));
    await tocar(botaoPorNome('Voltar'));
    await tocar(botaoPorNome('Revisar retorno'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(memoria.guardarRegistro).toHaveBeenCalledTimes(1);
    await act(async () => liberar());
    expect(memoria.guardarRegistro).toHaveBeenCalledTimes(1);
    expect(await memoria.listarRegistros()).toHaveLength(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('o alerta de falha não volta ao revisar de novo depois de voltar um passo', async () => {
    await montar();
    await irParaRevisar();
    (memoria.guardarRegistro as jest.Mock).mockRejectedValueOnce(
      new Error('x'),
    );
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(alertas()).toEqual([mensagemDeFalha]);
    await tocar(botaoPorNome('Voltar'));
    await tocar(botaoPorNome('Revisar retorno'));
    expect(titulo()?.textContent).toBe('Revisar retorno');
    expect(alertas()).toEqual([]);
  });
});

describe('o retorno guardado fica ligado à escolha (critério 1)', () => {
  it('a escolha vira com_retorno, o registro aberto liga os dois e a Lista mostra o retorno', async () => {
    await montar();
    await irParaRevisar();
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Retorno guardado');
    expect(mockReplace).not.toHaveBeenCalled();

    const todos = await repo.listarRegistros();
    const marcas = await repo.listarMarcas();
    const daEscolha = montarRegistroAberto(
      idDaEscolha,
      todos,
      marcas,
      '2026-12-05',
    )!;
    expect(daEscolha.situacao).toBe('com_retorno');
    const ligado = daEscolha.ligacoes.find(
      (ligacao) => ligacao.papel === 'retorno_desta_escolha',
    )!;
    expect(ligado.dados.registro.tipo).toBe('retorno');
    expect(ligado.dados.registro.escolha_id).toBe(idDaEscolha);
    const doRetorno = montarRegistroAberto(
      ligado.dados.registro.id,
      todos,
      marcas,
      '2026-12-05',
    )!;
    expect(
      doRetorno.ligacoes.some(
        (ligacao) =>
          ligacao.papel === 'escolha_deste_retorno' &&
          ligacao.dados.registro.id === idDaEscolha,
      ),
    ).toBe(true);

    // Lista do diário: o retorno guardado entra nela e abre pelo id.
    const outra = document.createElement('div');
    document.body.appendChild(outra);
    const segunda = createRoot(outra);
    await act(async () => {
      segunda.render(
        <ProvedorDeTema>
          <RegistroNaLinha
            dados={ligado.dados}
            origem="/meu-diario/linha-do-tempo"
          />
        </ProvedorDeTema>,
      );
    });
    // Sem a ligação, o tipo fica só no nome do link, como na Lista quando a
    // escolha não está no aparelho.
    expect(
      outra.querySelector('[role="link"]')?.getAttribute('aria-label'),
    ).toMatch(/^Retorno · /);
    expect(outra.textContent).toContain('Deu certo.');
    await act(async () => segunda.unmount());
    outra.remove();
  });
});

describe('o que é gravado', () => {
  it('vai como retorno, sem prazo', async () => {
    await montar();
    await irParaRevisar();
    await tocar(botaoPorNome('Guardar para sempre'));
    const chamada = (memoria.guardarRegistro as jest.Mock).mock.calls[0][0];
    expect(chamada.tipo).toBe('retorno');
    expect(chamada).not.toHaveProperty('prazo_retorno');
    expect(linhas()).not.toContain('Escolha com retorno em');
  });
});

describe('continuar em novo registro (ER-04)', () => {
  const noLimite = 'a'.repeat(5000);
  const idDoRetorno = 'registro-1';
  const chaveDoNovo = 'novo';

  const irParaRevisarContinuando = async () => {
    await escrever(noLimite);
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar retorno'));
  };
  const guardar = () => tocar(botaoPorNome('Guardar para sempre'));
  // A tela que estava aberta sai, e a rota do Novo registro abre.
  const abrirNovoRegistro = async () => {
    await act(async () => react.render(null));
    await act(async () => {
      react.render(
        <ProvedorDeTema>
          <FluxoDoRegistro
            repositorio={repo}
            aoFechar={() => {}}
            aoVoltarAoDiario={() => {}}
          />
        </ProvedorDeTema>,
      );
    });
  };
  // Segura a próxima gravação até a função devolvida soltá-la.
  const segurarAGravacao = () => {
    const original = (
      memoria.guardarRegistro as jest.Mock
    ).getMockImplementation()!;
    let liberar!: () => void;
    (memoria.guardarRegistro as jest.Mock).mockImplementationOnce(
      async (novoRegistro: unknown) => {
        await new Promise<void>((resolver) => {
          liberar = resolver;
        });
        return original(novoRegistro);
      },
    );
    return () => act(async () => liberar());
  };
  // Segura a próxima gravação e a faz falhar quando a função devolvida é chamada.
  const segurarAFalha = () => {
    let recusar!: () => void;
    (memoria.guardarRegistro as jest.Mock).mockImplementationOnce(
      () =>
        new Promise((_resolver, rejeitar) => {
          recusar = () => rejeitar(new Error('x'));
        }),
    );
    return () => act(async () => recusar());
  };

  it('passa por Marcar e Revisar sem gravar; guarda o retorno e abre o Novo registro no lugar dele', async () => {
    await montar();
    await escrever(noLimite);
    await tocar(botaoPorNome('Continuar em novo registro'));
    expect(pilar('Lazer')?.textContent).toBe('Lazer: Descanso');
    await tocar(botaoPorNome('Revisar retorno'));
    expect(titulo()?.textContent).toBe('Revisar retorno');
    expect(memoria.guardarRegistro).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
    await guardar();
    expect(memoria.guardarRegistro).toHaveBeenCalledTimes(1);
    expect(memoria.guardarRegistro).toHaveBeenCalledWith(
      { ...retornoEsperado, texto: noLimite },
      null,
    );
    // Só a rota, sem nada do registro.
    expect(mockReplace.mock.calls).toEqual([['/novo-registro']]);
    expect(titulo()?.textContent).not.toBe('Retorno guardado');
    expect(lerRascunho(idDaEscolha)).toBeUndefined();
    const { situacao } = montarRegistroAberto(
      idDaEscolha,
      await repo.listarRegistros(),
      [],
      '2026-12-05',
    )!;
    expect(situacao).toBe('com_retorno');
  });

  it('o Novo registro abre vazio, com partes, emoções e intensidades do retorno, e grava uma vivência ligada a ele', async () => {
    await montar();
    await escrever(noLimite);
    await tocar(botaoPorNome('Continuar em novo registro'));
    // O que a pessoa mudou no retorno é o que segue, e não o da escolha.
    await tocar(botaoPorNome('Cansaço'));
    await tocar(botaoPorNome('Esperança'));
    await tocar(botaoPorNome('Revisar retorno'));
    await guardar();
    await abrirNovoRegistro();
    expect(titulo()?.textContent).toBe('Novo registro');
    const area = document.querySelector('textarea')!;
    expect(area.value).toBe('');
    expect(ativo()).toBe(area);
    await escrever('Segue o relato.');
    await tocar(botaoPorNome('Continuar'));
    expect(pilar('Trabalho')?.textContent).toBe('Trabalho: Carreira');
    expect(pilar('Lazer')?.textContent).toBe('Lazer: Descanso');
    expect(botaoPorNome('Calma')?.getAttribute('aria-pressed')).toBe('true');
    expect(botaoPorNome('Cansaço')?.getAttribute('aria-pressed')).toBe('false');
    expect(
      document.querySelector('[role="switch"]')?.getAttribute('aria-checked'),
    ).toBe('false');
    await tocar(botaoPorNome('Revisar registro'));
    await guardar();
    expect(titulo()?.textContent).toBe('Registro guardado');
    const continuacao = (memoria.guardarRegistro as jest.Mock).mock.calls[1][0];
    expect(continuacao).toMatchObject({
      tipo: 'vivencia',
      texto: 'Segue o relato.',
      pilares: retornoEsperado.pilares,
      continuacao_de: idDoRetorno,
    });
    expect(continuacao.emocoes).toHaveLength(2);
    expect(continuacao.emocoes).toEqual(
      expect.arrayContaining([
        { emocao: 'calma', intensidade: 'media' },
        { emocao: 'esperanca' },
      ]),
    );
    expect(continuacao).not.toHaveProperty('escolha_id');

    const todos = await repo.listarRegistros();
    const ligacoesDe = (id: string) =>
      montarRegistroAberto(id, todos, [], '2026-12-05')!.ligacoes.map(
        ({ papel, dados }) => [papel, dados.registro.id],
      );
    expect(ligacoesDe(idDoRetorno)).toContainEqual([
      'continua_em',
      'registro-2',
    ]);
    expect(ligacoesDe('registro-2')).toEqual([['continuacao_de', idDoRetorno]]);
  });

  it('com "É uma escolha" ligada, a continuação é uma escolha com prazo, e não um retorno', async () => {
    await montar();
    await irParaRevisarContinuando();
    await guardar();
    await abrirNovoRegistro();
    await tocar(botaoPorNome('Continuar'));
    await tocar(document.querySelector<HTMLElement>('[role="switch"]')!);
    await tocar(botaoPorNome('Revisar registro'));
    await guardar();
    const continuacao = (memoria.guardarRegistro as jest.Mock).mock.calls[1][0];
    expect(continuacao).toMatchObject({
      tipo: 'escolha',
      prazo_retorno: '7_dias',
      continuacao_de: idDoRetorno,
    });
    expect(continuacao).not.toHaveProperty('escolha_id');
  });

  it('a continuação só vale no diário em que o retorno começou, mesmo que ele troque antes de guardá-la', async () => {
    const lerIdentificador = memoria.lerIdentificadorDoDiario as jest.Mock;
    lerIdentificador.mockResolvedValue('diario-a');
    await montar();
    await irParaRevisarContinuando();
    await guardar();
    lerIdentificador.mockResolvedValue('diario-b');
    await abrirNovoRegistro();
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Revisar registro'));
    await guardar();
    expect(memoria.guardarRegistro).toHaveBeenCalledTimes(2);
    expect(memoria.guardarRegistro).toHaveBeenLastCalledWith(
      expect.objectContaining({ continuacao_de: idDoRetorno }),
      'diario-a',
    );
  });

  it('"Continuar", no limite, segue para "Retorno guardado" e não abre outro registro', async () => {
    await montar();
    await irParaRevisar(noLimite);
    await guardar();
    expect(titulo()?.textContent).toBe('Retorno guardado');
    expect(mockReplace).not.toHaveBeenCalled();
    expect(lerRascunho(chaveDoNovo)).toBeUndefined();
  });

  it('se a gravação falha, fica na revisão com o rascunho e nada novo abre; tentar de novo abre', async () => {
    await montar();
    await irParaRevisarContinuando();
    (memoria.guardarRegistro as jest.Mock).mockRejectedValueOnce(
      new Error('x'),
    );
    await guardar();
    expect(titulo()?.textContent).toBe('Revisar retorno');
    expect(alertas()).toEqual([mensagemDeFalha]);
    expect(mockReplace).not.toHaveBeenCalled();
    expect(lerRascunho(chaveDoNovo)).toBeUndefined();
    expect(lerRascunho(idDaEscolha)?.rascunho.texto).toBe(noLimite);
    await guardar();
    expect(mockReplace.mock.calls).toEqual([['/novo-registro']]);
    expect(lerRascunho(chaveDoNovo)?.continuacaoDe).toBe(idDoRetorno);
  });

  it('dois toques em "Guardar para sempre" gravam um retorno e abrem um Novo registro', async () => {
    await montar();
    await irParaRevisarContinuando();
    const soltar = segurarAGravacao();
    const botao = botaoPorNome('Guardar para sempre');
    await tocar(botao);
    await tocar(botao);
    await soltar();
    // Um toque antes de a rota nova aparecer.
    await tocar(botao);
    expect(memoria.guardarRegistro).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledTimes(1);
  });

  it('quem sai enquanto grava não é levado ao Novo registro: a continuação espera lá', async () => {
    await montar();
    await irParaRevisarContinuando();
    const soltar = segurarAGravacao();
    await guardar();
    mockNaFrente.mockReturnValue(false);
    await soltar();
    expect(await memoria.listarRegistros()).toHaveLength(1);
    expect(mockReplace).not.toHaveBeenCalled();
    expect(lerRascunho(chaveDoNovo)).toMatchObject({
      rascunho: { texto: '', pilares: retornoEsperado.pilares },
      continuacaoDe: idDoRetorno,
    });
  });

  it('diário apagado em outra aba: nenhum registro novo abre nem fica em rascunho', async () => {
    await montar();
    await irParaRevisarContinuando();
    (memoria.guardarRegistro as jest.Mock).mockRejectedValueOnce(
      new DiarioApagadoErro(),
    );
    await guardar();
    expect(lerFase()).toBe('mostrar');
    expect(mockReplace).not.toHaveBeenCalled();
    expect(lerRascunho(chaveDoNovo)).toBeUndefined();
    reiniciarBoasVindas();
    reiniciarDiarioApagadoEmOutraAba();
  });

  it('retorno apagado em outra aba: a continuação é guardada sem a ligação (RG-07)', async () => {
    await montar();
    await irParaRevisarContinuando();
    await guardar();
    await abrirNovoRegistro();
    await escrever('Segue o relato.');
    repo.buscarRegistro = async () => undefined;
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Revisar registro'));
    await guardar();
    expect(titulo()?.textContent).toBe('Registro guardado');
    const { calls: chamadas } = (memoria.guardarRegistro as jest.Mock).mock;
    expect(chamadas).toHaveLength(2);
    expect(chamadas[1]![0]).toMatchObject({
      tipo: 'vivencia',
      texto: 'Segue o relato.',
    });
    expect(chamadas[1]![0]).not.toHaveProperty('continuacao_de');
  });

  it('retorno que falha com a folha fechada e reaberta: o que se escreveu nos dois momentos fica (RG-07)', async () => {
    const reabrir = async () => {
      await act(async () => react.render(null));
      await montar();
    };
    const anotacao = () => document.querySelector('textarea')!.value;
    await montar();
    await irParaRevisar('Deu certo.');
    const falhar = segurarAFalha();
    await guardar();
    await reabrir();
    expect(anotacao()).toBe('');
    await falhar();
    await escrever('Outra resposta.');
    await reabrir();
    expect(anotacao()).toBe('Outra resposta.');
    await tocar(botaoPorNome('Descartar'));
    await reabrir();
    expect(anotacao()).toBe('Deu certo.');
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Revisar retorno'));
    await guardar();
    expect(memoria.guardarRegistro).toHaveBeenLastCalledWith(
      retornoEsperado,
      null,
    );
  });

  describe('com um Novo registro já começado', () => {
    beforeEach(() => {
      repo = montarRepo([
        novaEscolha(),
        registro({ id: 'registro-anterior', tipo: 'vivencia', texto: 'a' }),
      ]);
    });
    // Tudo o que um rascunho leva, com a ligação e o diário dele.
    const comecarNovoRegistro = () =>
      guardarRascunho(chaveDoNovo, {
        rascunho: {
          texto: 'Outro relato.',
          pilares: [{ pilar: 'corpo', parte: 'corpo.sono' }],
          emocoes: [{ emocao: 'gratidao', intensidade: 'alta' }],
          escolha: true,
          prazo_retorno: '30_dias',
        },
        continuacaoDe: 'registro-anterior',
        diarioEsperado: async () => 'diario-a',
      });
    const anotacao = () => document.querySelector('textarea')!.value;
    const continuarDoRetorno = async (id = idDaEscolha) => {
      await act(async () => react.render(null));
      await montar(id);
      await irParaRevisarContinuando();
      await guardar();
      await abrirNovoRegistro();
    };
    const revisarEGuardar = async () => {
      await tocar(botaoPorNome('Continuar'));
      await tocar(botaoPorNome('Revisar registro'));
      await guardar();
    };
    const continuacaoGuardada = () =>
      (memoria.guardarRegistro as jest.Mock).mock.lastCall[0].continuacao_de;

    it.each([
      ['guardada', revisarEGuardar],
      ['descartada', () => tocar(botaoPorNome('Descartar'))],
    ])(
      'o botão aparece e a continuação abre, também ao reabrir; %s, o rascunho volta inteiro e só no diário dele',
      async (_caso, terminar) => {
        comecarNovoRegistro();
        await montar();
        await escrever(noLimite);
        expect(document.querySelector('[role="status"]')!.textContent).toBe(
          '5.000 / 5.000 caracteres' +
            'Os pilares e as emoções já vão marcados no próximo registro.' +
            'Continuar em novo registro',
        );
        await tocar(botaoPorNome('Continuar em novo registro'));
        await tocar(botaoPorNome('Revisar retorno'));
        await guardar();
        expect(mockReplace.mock.calls).toEqual([['/novo-registro']]);
        await abrirNovoRegistro();
        expect(anotacao()).toBe('');
        await escrever('Segue o relato.');
        await abrirNovoRegistro();
        expect(anotacao()).toBe('Segue o relato.');
        await terminar();

        await abrirNovoRegistro();
        expect(anotacao()).toBe('Outro relato.');
        await revisarEGuardar();
        expect(memoria.guardarRegistro).toHaveBeenLastCalledWith(
          {
            tipo: 'escolha',
            texto: 'Outro relato.',
            pilares: [{ pilar: 'corpo', parte: 'corpo.sono' }],
            emocoes: [{ emocao: 'gratidao', intensidade: 'alta' }],
            prazo_retorno: '30_dias',
            continuacao_de: 'registro-anterior',
          },
          'diario-a',
        );
        await abrirNovoRegistro();
        expect(anotacao()).toBe('');
        expect(botaoPorNome('Descartar')).toBeUndefined();
      },
    );

    it('se a gravação da continuação falha, ela continua lá, mesmo com a folha fechada e reaberta no meio', async () => {
      comecarNovoRegistro();
      await continuarDoRetorno();
      await escrever('Segue o relato.');
      const falhar = segurarAFalha();
      await revisarEGuardar();
      await abrirNovoRegistro();
      expect(anotacao()).toBe('');
      await falhar();
      await abrirNovoRegistro();
      expect(anotacao()).toBe('Segue o relato.');
      await revisarEGuardar();
      expect(continuacaoGuardada()).toBe(idDoRetorno);
      await abrirNovoRegistro();
      expect(anotacao()).toBe('Outro relato.');
    });

    it('descartar a continuação depois de uma gravação que falhou traz o rascunho de volta', async () => {
      comecarNovoRegistro();
      await continuarDoRetorno();
      const falhar = segurarAFalha();
      await revisarEGuardar();
      await falhar();
      expect(alertas()).toEqual([mensagemDeFalha]);
      await abrirNovoRegistro();
      expect(anotacao()).toBe('');
      await tocar(botaoPorNome('Descartar'));
      await abrirNovoRegistro();
      expect(anotacao()).toBe('Outro relato.');
    });

    it('com a continuação à espera, a gravação dele que falha não o perde, mesmo reabrindo no meio', async () => {
      comecarNovoRegistro();
      await montar();
      await irParaRevisarContinuando();
      const soltar = segurarAGravacao();
      await guardar();
      mockNaFrente.mockReturnValue(false);
      await abrirNovoRegistro();
      await soltar();
      const falhar = segurarAFalha();
      await revisarEGuardar();
      // Reaberto no meio, abre vazio, como em qualquer gravação.
      await abrirNovoRegistro();
      expect(anotacao()).toBe('');
      expect(botaoPorNome('Descartar')).toBeUndefined();
      await falhar();
      await abrirNovoRegistro();
      expect(anotacao()).toBe('');
      await revisarEGuardar();
      expect(continuacaoGuardada()).toBe(idDoRetorno);
      await abrirNovoRegistro();
      expect(anotacao()).toBe('Outro relato.');
    });

    it('quem sai enquanto o retorno é gravado e volta a escrever nele não perde nada: a continuação abre na próxima vez', async () => {
      comecarNovoRegistro();
      await montar();
      await irParaRevisarContinuando();
      const soltar = segurarAGravacao();
      await guardar();
      mockNaFrente.mockReturnValue(false);
      await abrirNovoRegistro();
      expect(anotacao()).toBe('Outro relato.');
      await soltar();
      await escrever('Outro relato, e mais.');
      await abrirNovoRegistro();
      expect(anotacao()).toBe('');
      await revisarEGuardar();
      expect(continuacaoGuardada()).toBe(idDoRetorno);
      await abrirNovoRegistro();
      expect(anotacao()).toBe('Outro relato, e mais.');
      await tocar(botaoPorNome('Descartar'));
      await abrirNovoRegistro();
      expect(anotacao()).toBe('');
      expect(mockReplace).not.toHaveBeenCalled();
    });

    it('a continuação que também chega ao limite continua em outra (RG-06), e só depois dela o rascunho volta', async () => {
      comecarNovoRegistro();
      await continuarDoRetorno();
      await escrever(noLimite);
      await tocar(botaoPorNome('Continuar em novo registro'));
      await tocar(botaoPorNome('Revisar registro'));
      await guardar();
      expect(anotacao()).toBe('');
      await abrirNovoRegistro();
      expect(anotacao()).toBe('');
      await revisarEGuardar();
      expect(continuacaoGuardada()).toBe('registro-2');
      await abrirNovoRegistro();
      expect(anotacao()).toBe('Outro relato.');
    });

    it('dois retornos no limite: a segunda continuação, a primeira e o rascunho, nesta ordem', async () => {
      const idDaOutraEscolha = '0192f3a4-7b1c-7d2e-8f3a-5b6c7d8e9f02';
      repo = montarRepo([novaEscolha(), novaEscolha({ id: idDaOutraEscolha })]);
      comecarNovoRegistro();
      await continuarDoRetorno();
      await escrever('Primeira continuação.');
      await continuarDoRetorno(idDaOutraEscolha);
      expect(anotacao()).toBe('');
      await revisarEGuardar();
      expect(continuacaoGuardada()).toBe('registro-2');
      await abrirNovoRegistro();
      expect(anotacao()).toBe('Primeira continuação.');
      await revisarEGuardar();
      expect(continuacaoGuardada()).toBe(idDoRetorno);
      await abrirNovoRegistro();
      expect(anotacao()).toBe('Outro relato.');
    });

    it('diário apagado em outra aba: nem a continuação nem o rascunho guardado à parte voltam', async () => {
      comecarNovoRegistro();
      await continuarDoRetorno();
      (memoria.guardarRegistro as jest.Mock).mockRejectedValueOnce(
        new DiarioApagadoErro(),
      );
      await revisarEGuardar();
      expect(lerFase()).toBe('mostrar');
      expect(lerRascunho(chaveDoNovo)).toBeUndefined();
      reiniciarBoasVindas();
      reiniciarDiarioApagadoEmOutraAba();
    });

    it.each([
      ['do retorno', () => montar().then(irParaRevisarContinuando)],
      [
        'da continuação que também chega ao limite (RG-06)',
        async () => {
          await continuarDoRetorno();
          await escrever(noLimite);
          await tocar(botaoPorNome('Continuar em novo registro'));
          await tocar(botaoPorNome('Revisar registro'));
        },
      ],
    ])(
      'diário apagado em outra aba durante a gravação %s, que dá certo: nada volta à memória',
      async (_caso, irAteARevisao) => {
        comecarNovoRegistro();
        await irAteARevisao();
        mockReplace.mockClear();
        const soltar = segurarAGravacao();
        await guardar();
        await act(async () => mostrarDiarioApagadoEmOutraAba(repo));
        await soltar();
        expect(lerRascunho(chaveDoNovo)).toBeUndefined();
        expect(mockReplace).not.toHaveBeenCalled();
        reiniciarBoasVindas();
        reiniciarDiarioApagadoEmOutraAba();
      },
    );
  });

  it.each(['light', 'dark'] as const)(
    'axe no tema %s: o aviso no retorno e o Novo registro que abre',
    async (esquema) => {
      simularEsquema(esquema);
      await montar();
      await irParaRevisarContinuando();
      await tocar(botaoPorNome('Voltar'));
      await tocar(botaoPorNome('Voltar'));
      expect(botaoPorNome('Continuar em novo registro')).toBeDefined();
      expect(await violacoes()).toEqual([]);
      await irParaRevisarContinuando();
      await guardar();
      await abrirNovoRegistro();
      expect(await violacoes()).toEqual([]);
    },
  );
});

describe('escolha que não aceita retorno', () => {
  const semConteudo = async (id: string | null) => {
    await montar(id);
    expect(mockReplace).toHaveBeenCalledWith('/meu-diario');
    expect(linhas()).toBe('');
  };

  const comecarRascunho = () =>
    guardarRascunho(idDaEscolha, {
      rascunho: { ...rascunhoVazio, texto: 'Deu certo.' },
      continuacaoDe: null,
      diarioEsperado: async () => null,
    });

  it('id inválido', () => semConteudo(null));
  it('id que não existe', () =>
    semConteudo('0192f3a4-7b1c-7d2e-8f3a-5b6c7d8e9fff'));
  it('id de vivência', async () => {
    repo = montarRepo([
      registro({ id: idDaEscolha, tipo: 'vivencia', texto: 'a' }),
    ]);
    await semConteudo(idDaEscolha);
  });
  it('id de retorno', async () => {
    repo = montarRepo([
      registro({
        id: idDaEscolha,
        tipo: 'retorno',
        escolha_id: '0192f3a4-7b1c-7d2e-8f3a-5b6c7d8e9f02',
      }),
    ]);
    await semConteudo(idDaEscolha);
  });
  it('escolha que já tem retorno', async () => {
    repo = montarRepo([
      novaEscolha(),
      registro({
        id: '0192f3a4-7b1c-7d2e-8f3a-5b6c7d8e9f03',
        tipo: 'retorno',
        escolha_id: idDaEscolha,
      }),
    ]);
    await semConteudo(idDaEscolha);
  });
  it('escolha com o pedido apagado', async () => {
    repo = montarRepo(
      [novaEscolha()],
      [{ escolha_id: idDaEscolha, agora_nao: false, pedido_apagado: true }],
    );
    comecarRascunho();
    await semConteudo(idDaEscolha);
    expect(lerRascunho(idDaEscolha)).toBeUndefined();
  });
  it('escolha apagada em outra aba: o rascunho do retorno sai da memória', async () => {
    repo = montarRepo([]);
    comecarRascunho();
    await semConteudo(idDaEscolha);
    expect(lerRascunho(idDaEscolha)).toBeUndefined();
  });
  it('falha de leitura: volta a Meu diário e o rascunho fica', async () => {
    repo.listarRegistros = () => Promise.reject(new Error('x'));
    comecarRascunho();
    await semConteudo(idDaEscolha);
    expect(lerRascunho(idDaEscolha)?.rascunho.texto).toBe('Deu certo.');
  });
});

describe('antes do prazo e em outro ano', () => {
  it('aceita responder antes do prazo', async () => {
    repo = montarRepo([
      novaEscolha({
        quando: [2026, 12, 1, 9, 0],
        prazo_retorno: '3_meses',
        data_retorno: '2027-03-01',
      }),
    ]);
    await montar();
    expect(titulo()?.textContent).toBe('Retorno');
    expect(linhas()).toContain('Sua escolha de 1 de dezembro');
  });

  it('escolha de outro ano leva o ano na data', async () => {
    repo = montarRepo([novaEscolha({ quando: [2025, 11, 22, 9, 0] })]);
    await montar();
    expect(linhas()).toContain('Sua escolha de 22 de novembro de 2025');
    await irParaRevisar('x');
    expect(linhas()).toContain('Retorno da escolha de 22 de novembro de 2025');
  });
});

describe('celular e computador', () => {
  it.each([320, 390, 1024])(
    'em %s px mostra a tela inteira',
    async (largura) => {
      mockLargura.mockReturnValue(largura);
      await montar();
      expect(titulo()?.textContent).toBe('Retorno');
      expect(botaoPorNome('Continuar')).toBeDefined();
      await irParaMarcar();
      expect(botaoPorNome('Revisar retorno')).toBeDefined();
    },
  );
});

describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
  beforeEach(() => simularEsquema(esquema));

  it('os passos, a revisão com alerta e retorno guardado', async () => {
    await montar();
    expect(await violacoes()).toEqual([]);
    await escrever('a'.repeat(5000));
    expect(await violacoes()).toEqual([]);
    await irParaMarcar();
    expect(await violacoes()).toEqual([]);
    await tocar(botaoPorNome('Revisar retorno'));
    expect(await violacoes()).toEqual([]);
    (memoria.guardarRegistro as jest.Mock).mockRejectedValueOnce(
      new Error('x'),
    );
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(alertas()).toEqual([mensagemDeFalha]);
    expect(await violacoes()).toEqual([]);
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Retorno guardado');
    expect(await violacoes()).toEqual([]);
  });
});

describe('diário apagado em outra aba (PD-06)', () => {
  const guardar = async () => {
    await irParaRevisar();
    await tocar(botaoPorNome('Guardar para sempre'));
  };

  beforeEach(() => {
    reiniciarBoasVindas();
    reiniciarDiarioApagadoEmOutraAba();
  });

  it('lê o identificador ao abrir e o passa ao guardar', async () => {
    (memoria.lerIdentificadorDoDiario as jest.Mock).mockResolvedValue(
      'diario-a',
    );
    await montar();
    await guardar();
    expect(memoria.lerIdentificadorDoDiario).toHaveBeenCalledTimes(1);
    expect(memoria.guardarRegistro).toHaveBeenCalledWith(
      expect.anything(),
      'diario-a',
    );
  });

  it('gravação recusada: descarta o rascunho e mostra as boas-vindas com o aviso', async () => {
    await montar();
    (memoria.guardarRegistro as jest.Mock).mockRejectedValueOnce(
      new DiarioApagadoErro(),
    );
    await guardar();
    expect(lerFase()).toBe('mostrar');
    expect(haAvisoDeApagado()).toBe(true);
    expect(alertas()).toEqual([]);
    expect(linhas()).not.toContain('Deu certo.');
  });

  it('falha ao ler o identificador: nada é gravado e o texto fica', async () => {
    (memoria.lerIdentificadorDoDiario as jest.Mock).mockRejectedValue(
      new Error('x'),
    );
    await montar();
    await guardar();
    expect(memoria.guardarRegistro).not.toHaveBeenCalled();
    expect(alertas()).toEqual([mensagemDeFalha]);
    expect(linhas()).toContain('Deu certo.');
  });
});
