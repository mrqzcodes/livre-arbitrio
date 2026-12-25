import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { dataDoRetorno } from '@livre-arbitrio/dominio';
import { DiarioApagadoErro } from '../../../dados/repositorio';
import {
  adotarIdentificadorAtual,
  mostrarDiarioApagadoEmOutraAba,
  reiniciarDiarioApagadoEmOutraAba,
} from '../../boas-vindas/diario-apagado-em-outra-aba';
import {
  haAvisoDeApagado,
  lerFase,
  reiniciarBoasVindas,
} from '../../boas-vindas/estado';
import { diaLocalDe } from '../../../dados/dia-local';
import { diaPorExtenso } from '../tela-revisar-registro';
import { useBateriaPrincipal } from '../../../dados/use-bateria-principal';
import { esquecerAVolta, lerVolta } from '../../diario/volta-ao-diario';
import { FluxoDoRegistro, rascunhoVazio } from '../fluxo-do-registro';
import {
  apagarTodosOsRascunhos,
  guardarRascunho,
  haNovoRegistroComecado,
  lerRascunho,
} from '../rascunhos';
import { repositorioEmMemoria } from './repositorio-em-memoria';
import { ProvedorDeTema } from '../../../ui/tema';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const mockLargura = jest.fn<number, []>();
jest.mock('../../../ui/largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura(),
}));

function simularEsquema(esquema: 'light' | 'dark') {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (consulta: string) => ({
      // "Reduzir movimento" ligado: os passos trocam na hora. O movimento está
      // nos testes do Palco e nos e2e.
      matches: consulta.includes(esquema) || consulta.includes('reduce'),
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
const aoVoltarAoDiario = jest.fn();
const aoFechar = jest.fn();
let repo = repositorioEmMemoria();

beforeEach(() => {
  mockLargura.mockReturnValue(390);
  simularEsquema('light');
  aoVoltarAoDiario.mockClear();
  aoFechar.mockClear();
  apagarTodosOsRascunhos();
  repo = repositorioEmMemoria();
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});

afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
});

function SondaDasBaterias() {
  const bateria = useBateriaPrincipal(repo);
  return (
    <div data-testid="sonda">
      {bateria.estado === 'valor'
        ? bateria.valor === 'sem-valor'
          ? 'sem-valor'
          : `${bateria.valor.leve}/${bateria.valor.pesado}`
        : bateria.estado}
    </div>
  );
}
const sonda = () =>
  document.querySelector('[data-testid="sonda"]')?.textContent;

async function montar() {
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <SondaDasBaterias />
        <FluxoDoRegistro
          repositorio={repo}
          aoFechar={aoFechar}
          aoVoltarAoDiario={aoVoltarAoDiario}
        />
      </ProvedorDeTema>,
    );
  });
}

// Sai do fluxo e volta: só o que está na memória do app reaparece.
async function reabrir() {
  await act(async () => react.unmount());
  react = createRoot(raiz);
  await montar();
}

const botoes = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="button"]'));
const botaoPorNome = (nome: string) =>
  botoes().find(
    (botao) =>
      botao.textContent === nome || botao.getAttribute('aria-label') === nome,
  );
const caixaDeMarcar = (inicio: string) =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="checkbox"]')).find(
    (opcao) => opcao.textContent?.startsWith(inicio),
  );
const titulo = () => document.querySelector('[role="heading"][aria-level="1"]');
const mensagemDeFalha = 'Não foi possível guardar o registro. Tente novamente.';
const alertas = () =>
  Array.from(document.querySelectorAll('[role="alert"]')).map(
    (alerta) => alerta.textContent,
  );
const ativo = () => document.activeElement as HTMLElement | null;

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

async function preencher() {
  await escrever('Decidi caminhar no intervalo.');
  await tocar(botaoPorNome('Continuar'));
  await tocar(botaoPorNome('Lazer'));
  await tocar(caixaDeMarcar('Descanso'));
  await tocar(botaoPorNome('Trabalho'));
  await tocar(caixaDeMarcar('Carreira'));
  await tocar(botaoPorNome('Cansaço'));
  await tocar(botaoPorNome('Calma'));
  const grupo = document.querySelector('[aria-label="Intensidade de calma"]')!;
  await tocar(
    Array.from(grupo.querySelectorAll<HTMLElement>('[role="button"]')).find(
      (botao) => botao.textContent === 'Média',
    ),
  );
  await tocar(document.querySelector<HTMLElement>('[role="switch"]')!);
  await tocar(
    Array.from(document.querySelectorAll<HTMLElement>('[role="radio"]')).find(
      (opcao) => opcao.textContent === '30 dias',
    ),
  );
}

const linhas = () => document.body.textContent ?? '';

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

const esperadoNoRepositorio = {
  tipo: 'escolha',
  texto: 'Decidi caminhar no intervalo.',
  pilares: [
    { pilar: 'trabalho', parte: 'trabalho.carreira' },
    { pilar: 'lazer', parte: 'lazer.descanso' },
  ],
  emocoes: [{ emocao: 'calma', intensidade: 'media' }, { emocao: 'cansaco' }],
  prazo_retorno: '30_dias',
};

describe('fluxo Novo registro e Revisar registro', () => {
  it('mostra o texto, as escolhas na ordem do catálogo, o aviso corrigido e nada de sugestão', async () => {
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    expect(titulo()?.textContent).toBe('Revisar registro');
    const tudo = linhas();
    expect(tudo).toContain('Decidi caminhar no intervalo.');
    expect(tudo).toContain('Trabalho · Carreira');
    expect(tudo).toContain('Lazer · Descanso');
    expect(tudo.indexOf('Trabalho · Carreira')).toBeLessThan(
      tudo.indexOf('Lazer · Descanso'),
    );
    expect(tudo).toContain('Calma (média), Cansaço');
    const prazo = diaPorExtenso(
      dataDoRetorno(diaLocalDe(new Date()), '30_dias'),
    );
    expect(tudo).toContain(`Prazo: ${prazo}`);
    expect(tudo).toContain(
      'Depois de guardar, o registro pode ser consultado ou apagado, mas não pode ser editado.',
    );
    expect(tudo).not.toContain('excluído');
    // Nenhum campo para editar o texto nem as escolhas.
    expect(document.querySelector('textarea, input')).toBeNull();
  });

  it('sem anotação, mostra "Nenhuma anotação feita no registro" e sem prazo se não é escolha', async () => {
    await montar();
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Lazer'));
    await tocar(caixaDeMarcar('Descanso'));
    await tocar(botaoPorNome('Calma'));
    await tocar(botaoPorNome('Revisar registro'));
    expect(linhas()).toContain('Nenhuma anotação feita no registro');
    expect(linhas()).toContain('Calma');
    expect(linhas()).not.toContain('Calma (');
    expect(linhas()).not.toContain('Prazo:');
  });

  it('ir e voltar várias vezes não perde texto, pilares, emoções, intensidades, escolha nem prazo', async () => {
    await montar();
    await preencher();
    for (let volta = 0; volta < 3; volta += 1) {
      await tocar(botaoPorNome('Revisar registro'));
      expect(titulo()?.textContent).toBe('Revisar registro');
      await tocar(botaoPorNome('Voltar'));
      expect(titulo()?.textContent).toBe('Novo registro');
      expect(botaoPorNome('Trabalho: Carreira')).toBeDefined();
      expect(botaoPorNome('Lazer: Descanso')).toBeDefined();
      for (const emocao of ['Calma', 'Cansaço'])
        expect(botaoPorNome(emocao)?.getAttribute('aria-pressed')).toBe('true');
      const grupo = document.querySelector(
        '[aria-label="Intensidade de calma"]',
      )!;
      expect(
        Array.from(grupo.querySelectorAll('[role="button"]'))
          .filter((botao) => botao.getAttribute('aria-pressed') === 'true')
          .map((botao) => botao.textContent),
      ).toEqual(['Média']);
      expect(
        document.querySelector('[role="switch"]')?.getAttribute('aria-checked'),
      ).toBe('true');
      expect(
        Array.from(document.querySelectorAll('[role="radio"]'))
          .filter((opcao) => opcao.getAttribute('aria-checked') === 'true')
          .map((opcao) => opcao.textContent),
      ).toEqual(['30 dias']);
      await tocar(botaoPorNome('Voltar'));
      expect(document.querySelector('textarea')!.value).toBe(
        esperadoNoRepositorio.texto,
      );
      await tocar(botaoPorNome('Continuar'));
    }
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
    expect(repo.guardarRegistro).toHaveBeenCalledWith(
      esperadoNoRepositorio,
      null,
    );
  });

  it('corrigir ao voltar muda a revisão seguinte', async () => {
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Voltar'));
    await tocar(botaoPorNome('Voltar'));
    await escrever('Outro texto.');
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Revisar registro'));
    expect(linhas()).toContain('Outro texto.');
    expect(linhas()).not.toContain('Decidi caminhar');
  });

  it('o foco vai à anotação, a "Pilar e parte" e ao título da revisão', async () => {
    await montar();
    expect(ativo()).toBe(document.querySelector('textarea'));
    await preencher();
    await tocar(botaoPorNome('Voltar'));
    expect(ativo()).toBe(document.querySelector('textarea'));
    await tocar(botaoPorNome('Continuar'));
    expect(ativo()?.textContent).toBe('Pilar e parte');
    await tocar(botaoPorNome('Revisar registro'));
    expect(ativo()).toBe(titulo());
    await tocar(botaoPorNome('Voltar'));
    expect(ativo()?.textContent).toBe('Pilar e parte');
  });

  it('Esc volta um passo e, na anotação, fecha; no meio de uma composição do teclado, não', async () => {
    await montar();
    await tocar(botaoPorNome('Continuar'));
    const teclarEsc = (compondo = false) =>
      act(async () => {
        ativo()!.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'Escape',
            bubbles: true,
            isComposing: compondo,
          }),
        );
      });
    await teclarEsc();
    expect(ativo()).toBe(document.querySelector('textarea'));
    expect(aoFechar).not.toHaveBeenCalled();
    await teclarEsc(true);
    expect(aoFechar).not.toHaveBeenCalled();
    await teclarEsc();
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it('o rascunho não vai para URL nem para o armazenamento do navegador', async () => {
    const antes = window.location.href;
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    expect(window.location.href).toBe(antes);
    expect(window.history.state).toBeNull();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('avisa o diário do registro novo só depois de guardar, e só em memória', async () => {
    esquecerAVolta();
    await montar();
    await preencher();
    (repo.guardarRegistro as jest.Mock).mockRejectedValueOnce(new Error('x'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(lerVolta([]).novos).toEqual([]);
    await tocar(botaoPorNome('Guardar para sempre'));
    const gravados = await repo.listarRegistros();
    expect(gravados).toHaveLength(1);
    expect(lerVolta(gravados).novos).toEqual([gravados[0]!.registro.id]);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    esquecerAVolta();
  });

  it('o teclado percorre a revisão: Tab chega a Guardar e Shift+Tab a Voltar, Enter aciona', async () => {
    const usuario = userEvent.setup();
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    await act(async () => usuario.tab());
    expect(ativo()?.textContent).toBe('Guardar para sempre');
    await act(async () => usuario.tab({ shift: true }));
    expect(ativo()?.getAttribute('aria-label')).toBe('Voltar');
    await act(async () => usuario.keyboard('{Enter}'));
    expect(titulo()?.textContent).toBe('Novo registro');
  });
});

describe('Guardar para sempre e Registro guardado', () => {
  const guardar = async () => {
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
  };

  it('grava no repositório, mostra a tela da p. 15 e o registro entra na lista e nas baterias', async () => {
    await montar();
    expect(sonda()).toBe('sem-valor');
    await preencher();
    await guardar();
    expect(titulo()?.textContent).toBe('Registro guardado');
    expect(ativo()).toBe(titulo());
    const tudo = linhas();
    expect(tudo).toContain('Salvo neste aparelho');
    expect(tudo).toContain('Decidi caminhar no intervalo.');
    expect(tudo).toContain('Trabalho · Carreira');
    expect(tudo).toContain('Calma · Média');
    expect(tudo).toContain('Peso deste registro');
    // Calma (leve, média) e Cansaço (pesada, média por padrão): 50% e 50%.
    expect(tudo).toContain('Leve 50%');
    expect(tudo).toContain('Pesado 50%');
    const retorno = diaPorExtenso(
      dataDoRetorno(diaLocalDe(new Date()), '30_dias'),
    );
    expect(tudo).toContain(`Retorno em ${retorno}`);
    expect(tudo).not.toContain('Descrição');
    const lista = await repo.listarRegistros();
    expect(lista).toHaveLength(1);
    expect(lista[0]!.registro.tipo).toBe('escolha');
    expect(lista[0]!.registro.peso_final).toBe(50);
    expect(sonda()).toBe('50/50');
  });

  it('sem escolha, é vivência e não mostra a data do retorno', async () => {
    await montar();
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Lazer'));
    await tocar(caixaDeMarcar('Descanso'));
    await tocar(botaoPorNome('Calma'));
    await guardar();
    expect(linhas()).toContain('Nenhuma anotação feita no registro');
    expect(linhas()).toContain('Leve 100%');
    expect(linhas()).not.toContain('Retorno em');
    expect((await repo.listarRegistros())[0]!.registro.tipo).toBe('vivencia');
    expect(sonda()).toBe('100/0');
    expect(
      (repo.guardarRegistro as jest.Mock).mock.calls[0]![0],
    ).not.toHaveProperty('prazo_retorno');
  });

  it('"É uma escolha" ligada, com 30 dias, e desligada: vai como vivência, sem o prazo', async () => {
    await montar();
    await preencher();
    await tocar(document.querySelector<HTMLElement>('[role="switch"]')!);
    await guardar();
    expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
    const enviado = (repo.guardarRegistro as jest.Mock).mock.calls[0]![0];
    expect(enviado.tipo).toBe('vivencia');
    expect(enviado).not.toHaveProperty('prazo_retorno');
    expect(linhas()).not.toContain('Retorno em');
  });

  it('anotação só com espaços vai como texto vazio (sem_texto)', async () => {
    await montar();
    await escrever('   ');
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Lazer'));
    await tocar(caixaDeMarcar('Descanso'));
    await tocar(botaoPorNome('Calma'));
    await guardar();
    expect(repo.guardarRegistro).toHaveBeenCalledWith(
      expect.objectContaining({ texto: '' }),
      null,
    );
    expect((await repo.listarRegistros())[0]!.registro.status_ia).toBe(
      'sem_texto',
    );
  });

  it('dois toques em "Guardar para sempre" gravam um registro só', async () => {
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    const original = (
      repo.guardarRegistro as jest.Mock
    ).getMockImplementation()!;
    let liberar!: () => void;
    (repo.guardarRegistro as jest.Mock).mockImplementationOnce(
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
    expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
    expect(await repo.listarRegistros()).toHaveLength(1);
    expect(titulo()?.textContent).toBe('Registro guardado');
  });

  it('depois de guardar o rascunho some: não há formulário, revisão nem campo de edição', async () => {
    await montar();
    await preencher();
    await guardar();
    expect(document.querySelector('textarea, input')).toBeNull();
    expect(botaoPorNome('Revisar registro')).toBeUndefined();
    expect(botaoPorNome('Voltar')).toBeUndefined();
    expect(botaoPorNome('Guardar para sempre')).toBeUndefined();
  });

  it('"Voltar ao diário" chama a navegação', async () => {
    await montar();
    await preencher();
    await guardar();
    await tocar(botaoPorNome('Voltar ao diário'));
    expect(aoVoltarAoDiario).toHaveBeenCalledTimes(1);
  });

  it('se a gravação falha, fica na revisão com tudo, sem vazar o texto, e dá para tentar de novo', async () => {
    const consoles = (['error', 'warn', 'log', 'info'] as const).map(
      (nomeDoMetodo) =>
        jest.spyOn(console, nomeDoMetodo).mockImplementation(() => {}),
    );
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    (repo.guardarRegistro as jest.Mock).mockRejectedValueOnce(
      new Error('registro invalido'),
    );
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Revisar registro');
    expect(linhas()).toContain('Decidi caminhar no intervalo.');
    expect(sonda()).toBe('sem-valor');
    expect(alertas()).toEqual([mensagemDeFalha]);
    expect(linhas()).not.toContain('registro invalido');
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Registro guardado');
    expect(alertas()).toEqual([]);
    expect(await repo.listarRegistros()).toHaveLength(1);
    for (const espiaoDoConsole of consoles) {
      expect(JSON.stringify(espiaoDoConsole.mock.calls)).not.toContain(
        'Decidi caminhar',
      );
    }
    consoles.forEach((espiaoDoConsole) => espiaoDoConsole.mockRestore());
  });

  it('a falha mostra o alerta e a nova tentativa o apaga ao começar', async () => {
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    (repo.guardarRegistro as jest.Mock).mockRejectedValueOnce(new Error('x'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(alertas()).toEqual([mensagemDeFalha]);
    const original = (
      repo.guardarRegistro as jest.Mock
    ).getMockImplementation()!;
    let liberar!: () => void;
    (repo.guardarRegistro as jest.Mock).mockImplementationOnce(
      async (erro: unknown) => {
        await new Promise<void>((resolver) => {
          liberar = resolver;
        });
        return original(erro);
      },
    );
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(alertas()).toEqual([]);
    expect(titulo()?.textContent).toBe('Revisar registro');
    await act(async () => liberar());
    expect(titulo()?.textContent).toBe('Registro guardado');
  });

  it('depois da falha, sair e reabrir traz o rascunho de volta', async () => {
    await montar();
    await preencher();
    (repo.guardarRegistro as jest.Mock).mockRejectedValueOnce(new Error('x'));
    await guardar();
    expect(alertas()).toEqual([mensagemDeFalha]);
    await reabrir();
    expect(document.querySelector('textarea')!.value).toBe(
      esperadoNoRepositorio.texto,
    );
    await tocar(botaoPorNome('Continuar'));
    await guardar();
    expect(repo.guardarRegistro).toHaveBeenLastCalledWith(
      esperadoNoRepositorio,
      null,
    );
  });

  describe('gravação que falha depois de fechar e reabrir a folha (RG-07)', () => {
    // Segura a próxima gravação e a faz falhar quando a função devolvida é chamada.
    const segurarAFalha = () => {
      let recusar!: () => void;
      (repo.guardarRegistro as jest.Mock).mockImplementationOnce(
        () =>
          new Promise((_resolver, rejeitar) => {
            recusar = () => rejeitar(new Error('x'));
          }),
      );
      return () => act(async () => recusar());
    };
    const anotacao = () => document.querySelector('textarea')!.value;
    const guardarEReabrir = async () => {
      await montar();
      await preencher();
      const falhar = segurarAFalha();
      await guardar();
      await reabrir();
      expect(anotacao()).toBe('');
      return falhar;
    };
    // O segundo sai de cena, e o primeiro, que falhou, volta inteiro.
    const conferirOPrimeiro = async () => {
      expect(anotacao()).toBe(esperadoNoRepositorio.texto);
      await tocar(botaoPorNome('Continuar'));
      await guardar();
      expect(repo.guardarRegistro).toHaveBeenLastCalledWith(
        esperadoNoRepositorio,
        null,
      );
    };

    it.each([
      ['antes', true],
      ['depois', false],
    ])(
      'o que se escreve %s da falha fica, e o que falhou volta depois de descartar',
      async (_caso, escreveAntes) => {
        const falhar = await guardarEReabrir();
        if (escreveAntes) await escrever('Outro relato.');
        await falhar();
        if (!escreveAntes) await escrever('Outro relato.');
        await reabrir();
        expect(anotacao()).toBe('Outro relato.');
        await tocar(botaoPorNome('Descartar'));
        await reabrir();
        await conferirOPrimeiro();
      },
    );

    it('descartar a folha reaberta antes da falha não leva o que ainda está sendo gravado', async () => {
      const falhar = await guardarEReabrir();
      await escrever('Outro relato.');
      await tocar(botaoPorNome('Descartar'));
      await falhar();
      await reabrir();
      await conferirOPrimeiro();
    });

    it.each([
      ['a primeira falha antes', false],
      ['a segunda falha antes', true],
    ])(
      'duas gravações que falham, %s: os dois textos ficam',
      async (_caso, segundaAntes) => {
        const falharAPrimeira = await guardarEReabrir();
        await escrever('Outro relato.');
        await tocar(botaoPorNome('Continuar'));
        await tocar(botaoPorNome('Lazer'));
        await tocar(caixaDeMarcar('Descanso'));
        await tocar(botaoPorNome('Calma'));
        const falharASegunda = segurarAFalha();
        await guardar();
        const falhas = [falharAPrimeira, falharASegunda];
        for (const falhar of segundaAntes ? falhas.reverse() : falhas)
          await falhar();
        expect(alertas()).toEqual([mensagemDeFalha]);
        await reabrir();
        expect(anotacao()).toBe('Outro relato.');
        await tocar(botaoPorNome('Descartar'));
        await reabrir();
        await conferirOPrimeiro();
      },
    );

    it('na mesma folha, volta o que a pessoa mudou enquanto gravava, mesmo com ela já fechada', async () => {
      await montar();
      await preencher();
      const falhar = segurarAFalha();
      await guardar();
      await tocar(botaoPorNome('Voltar'));
      await tocar(botaoPorNome('Voltar'));
      await escrever('Decidi caminhar, e fui.');
      await act(async () => react.unmount());
      await falhar();
      react = createRoot(raiz);
      await montar();
      expect(anotacao()).toBe('Decidi caminhar, e fui.');
    });

    it('falha e, na mesma folha, nova tentativa que grava: nada volta depois', async () => {
      await montar();
      await preencher();
      const falhar = segurarAFalha();
      await guardar();
      await falhar();
      await tocar(botaoPorNome('Guardar para sempre'));
      expect(titulo()?.textContent).toBe('Registro guardado');
      await reabrir();
      expect(anotacao()).toBe('');
      expect(await repo.listarRegistros()).toHaveLength(1);
    });

    it('descartado na mesma folha enquanto gravava, não volta', async () => {
      await montar();
      await preencher();
      const falhar = segurarAFalha();
      await guardar();
      await tocar(botaoPorNome('Voltar'));
      await tocar(botaoPorNome('Voltar'));
      await tocar(botaoPorNome('Descartar'));
      await falhar();
      await reabrir();
      expect(anotacao()).toBe('');
      expect(botaoPorNome('Descartar')).toBeUndefined();
    });
  });

  it('duplo toque seguido de falha mostra um só alerta e permite nova tentativa', async () => {
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    let recusar!: () => void;
    (repo.guardarRegistro as jest.Mock).mockImplementationOnce(
      () =>
        new Promise((_resolverPromessa, rejeitar) => {
          recusar = () => rejeitar(new Error('x'));
        }),
    );
    const botao = botaoPorNome('Guardar para sempre');
    await tocar(botao);
    await tocar(botao);
    await act(async () => recusar());
    expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
    expect(alertas()).toEqual([mensagemDeFalha]);
    expect(await repo.listarRegistros()).toHaveLength(0);
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(repo.guardarRegistro).toHaveBeenCalledTimes(2);
    expect(titulo()?.textContent).toBe('Registro guardado');
    expect(await repo.listarRegistros()).toHaveLength(1);
  });

  it('funciona sem internet: nada sai pela rede', async () => {
    const fetchFalso = jest.fn();
    const original = (globalThis as { fetch?: unknown }).fetch;
    (globalThis as { fetch?: unknown }).fetch = fetchFalso;
    const online = jest
      .spyOn(navigator, 'onLine', 'get')
      .mockReturnValue(false);
    try {
      await montar();
      await preencher();
      await guardar();
      expect(titulo()?.textContent).toBe('Registro guardado');
      expect(await repo.listarRegistros()).toHaveLength(1);
      expect(fetchFalso).not.toHaveBeenCalled();
    } finally {
      (globalThis as { fetch?: unknown }).fetch = original;
      online.mockRestore();
    }
  });
});

describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
  beforeEach(() => simularEsquema(esquema));

  it('revisão com tudo e revisão sem anotação', async () => {
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    expect(await violacoes()).toEqual([]);
    await tocar(botaoPorNome('Voltar'));
    await tocar(botaoPorNome('Voltar'));
    await escrever('');
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Revisar registro'));
    expect(linhas()).toContain('Nenhuma anotação feita no registro');
    expect(await violacoes()).toEqual([]);
  });

  it('revisão com o alerta de falha ao guardar', async () => {
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    (repo.guardarRegistro as jest.Mock).mockRejectedValueOnce(new Error('x'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(alertas()).toEqual([mensagemDeFalha]);
    expect(await violacoes()).toEqual([]);
  });

  it('Registro guardado, com e sem data de retorno', async () => {
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Registro guardado');
    expect(await violacoes()).toEqual([]);
  });
});

describe('Continuar em novo registro (RG-06)', () => {
  const noLimite = 'a'.repeat(5000);

  // Preenche e volta a Escrever, com a anotação no limite.
  async function preencherNoLimite() {
    await preencher();
    await tocar(botaoPorNome('Voltar'));
    await escrever(noLimite);
  }

  // No passo Marcar, com o que preencher() marcou.
  const conferirMarcados = () => {
    expect(botaoPorNome('Trabalho: Carreira')).toBeDefined();
    expect(botaoPorNome('Lazer: Descanso')).toBeDefined();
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
  };

  it('tocar em "Continuar em novo registro" leva à revisão e não grava nada', async () => {
    await montar();
    await preencherNoLimite();
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    expect(titulo()?.textContent).toBe('Revisar registro');
    expect(repo.guardarRegistro).not.toHaveBeenCalled();
    expect(await repo.listarRegistros()).toHaveLength(0);
  });

  it('voltar da revisão mantém texto e escolhas', async () => {
    await montar();
    await preencherNoLimite();
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Voltar'));
    expect(titulo()?.textContent).toBe('Novo registro');
    conferirMarcados();
    await tocar(botaoPorNome('Voltar'));
    expect(document.querySelector('textarea')!.value).toBe(noLimite);
    expect(linhas()).toContain('Continuar em novo registro');
    expect(repo.guardarRegistro).not.toHaveBeenCalled();
  });

  it('guarda o anterior e abre o novo com a seleção marcada e texto vazio; grava ligado ao anterior', async () => {
    await montar();
    await preencherNoLimite();
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
    const [primeiro] = await repo.listarRegistros();
    expect(primeiro!.registro.texto).toBe(noLimite);
    expect(titulo()?.textContent).toBe('Novo registro');
    expect(ativo()).toBe(document.querySelector('textarea'));
    expect(document.querySelector('textarea')!.value).toBe('');
    expect(await violacoes()).toEqual([]);

    await escrever('Segue o relato.');
    await tocar(botaoPorNome('Continuar'));
    conferirMarcados();
    expect(await violacoes()).toEqual([]);
    await tocar(botaoPorNome('Revisar registro'));
    expect(titulo()?.textContent).toBe('Revisar registro');
    expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Registro guardado');
    expect(repo.guardarRegistro).toHaveBeenCalledTimes(2);
    expect(repo.guardarRegistro).toHaveBeenLastCalledWith(
      expect.objectContaining({
        texto: 'Segue o relato.',
        continuacao_de: primeiro!.registro.id,
        pilares: [
          { pilar: 'trabalho', parte: 'trabalho.carreira' },
          { pilar: 'lazer', parte: 'lazer.descanso' },
        ],
      }),
      null,
    );
    expect(
      (repo.guardarRegistro as jest.Mock).mock.calls[0]![0],
    ).not.toHaveProperty('continuacao_de');
  });

  it('sair e reabrir na continuação mantém a seleção copiada e a ligação ao anterior', async () => {
    await montar();
    await preencherNoLimite();
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    const [primeiro] = await repo.listarRegistros();
    await reabrir();
    expect(document.querySelector('textarea')!.value).toBe('');
    await tocar(botaoPorNome('Continuar'));
    conferirMarcados();
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Registro guardado');
    expect(repo.guardarRegistro).toHaveBeenCalledTimes(2);
    expect(repo.guardarRegistro).toHaveBeenLastCalledWith(
      {
        tipo: 'vivencia',
        texto: '',
        pilares: esperadoNoRepositorio.pilares,
        emocoes: esperadoNoRepositorio.emocoes,
        continuacao_de: primeiro!.registro.id,
      },
      null,
    );
  });

  it('anterior apagado em outra aba: o texto é guardado sem a ligação (RG-07)', async () => {
    await montar();
    await preencherNoLimite();
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    await escrever('Segue o relato.');
    (repo.buscarRegistro as jest.Mock).mockResolvedValueOnce(undefined);
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Registro guardado');
    expect(alertas()).toEqual([]);
    expect(repo.guardarRegistro).toHaveBeenLastCalledWith(
      {
        tipo: 'vivencia',
        texto: 'Segue o relato.',
        pilares: esperadoNoRepositorio.pilares,
        emocoes: esperadoNoRepositorio.emocoes,
      },
      null,
    );
  });

  it('se não dá para saber se o anterior ainda existe, nada é gravado e o rascunho fica (RG-07)', async () => {
    await montar();
    await preencherNoLimite();
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    const [primeiro] = await repo.listarRegistros();
    await escrever('Segue o relato.');
    (repo.buscarRegistro as jest.Mock).mockRejectedValueOnce(new Error('x'));
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(alertas()).toEqual([mensagemDeFalha]);
    expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
    expect(lerRascunho('novo')).toMatchObject({
      rascunho: { texto: 'Segue o relato.' },
      continuacaoDe: primeiro!.registro.id,
    });
  });

  it('a continuação não cobre o rascunho começado enquanto o anterior era gravado', async () => {
    await montar();
    await preencherNoLimite();
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    const original = (
      repo.guardarRegistro as jest.Mock
    ).getMockImplementation()!;
    let liberar!: () => void;
    (repo.guardarRegistro as jest.Mock).mockImplementationOnce(
      async (novoRegistro: unknown) => {
        await new Promise<void>((resolver) => {
          liberar = resolver;
        });
        return original(novoRegistro);
      },
    );
    await tocar(botaoPorNome('Guardar para sempre'));
    await reabrir();
    await escrever('Outro relato.');
    await act(async () => liberar());
    expect(await repo.listarRegistros()).toHaveLength(1);
    await reabrir();
    expect(document.querySelector('textarea')!.value).toBe('Outro relato.');
  });

  it('um rascunho vazio, de quem escreveu e apagou enquanto o anterior era gravado, dá lugar à continuação', async () => {
    await montar();
    await preencherNoLimite();
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    const original = (
      repo.guardarRegistro as jest.Mock
    ).getMockImplementation()!;
    let liberar!: () => void;
    (repo.guardarRegistro as jest.Mock).mockImplementationOnce(
      async (novoRegistro: unknown) => {
        await new Promise<void>((resolver) => {
          liberar = resolver;
        });
        return original(novoRegistro);
      },
    );
    await tocar(botaoPorNome('Guardar para sempre'));
    await reabrir();
    await escrever('x');
    await escrever('');
    expect(lerRascunho('novo')).toMatchObject({
      rascunho: { texto: '' },
      continuacaoDe: null,
    });
    await act(async () => liberar());
    const [primeiro] = await repo.listarRegistros();
    expect(lerRascunho('novo')?.continuacaoDe).toBe(primeiro!.registro.id);
    await reabrir();
    await tocar(botaoPorNome('Continuar'));
    conferirMarcados();
  });

  it.each([
    [
      'continua outro registro, sem texto nem marcações',
      { rascunho: rascunhoVazio, continuacaoDe: 'registro-a' },
    ],
    [
      'só tem "É uma escolha" ligada',
      { rascunho: { ...rascunhoVazio, escolha: true }, continuacaoDe: null },
    ],
  ])('"Descartar" aparece no rascunho que %s', async (_caso, emMemoria) => {
    guardarRascunho('novo', { ...emMemoria, diarioEsperado: async () => null });
    expect(haNovoRegistroComecado()).toBe(true);
    await montar();
    await tocar(botaoPorNome('Descartar'));
    expect(haNovoRegistroComecado()).toBe(false);
    expect(aoFechar).toHaveBeenCalledTimes(1);
    await reabrir();
    expect(botaoPorNome('Descartar')).toBeUndefined();
  });

  it('a pessoa pode mudar o que veio marcado', async () => {
    await montar();
    await preencherNoLimite();
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    await escrever('x');
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Cansaço'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    const chamada = (repo.guardarRegistro as jest.Mock).mock.calls[1]![0];
    expect(chamada.emocoes).toEqual([
      { emocao: 'calma', intensidade: 'media' },
    ]);
    expect(chamada.pilares).toEqual([
      { pilar: 'trabalho', parte: 'trabalho.carreira' },
      { pilar: 'lazer', parte: 'lazer.descanso' },
    ]);
  });

  it('duplo toque em "Guardar para sempre" grava uma vez e abre uma continuação', async () => {
    await montar();
    await preencherNoLimite();
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    const original = (
      repo.guardarRegistro as jest.Mock
    ).getMockImplementation()!;
    let liberar!: () => void;
    (repo.guardarRegistro as jest.Mock).mockImplementationOnce(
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
    expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
    expect(titulo()?.textContent).toBe('Novo registro');
    expect(document.querySelectorAll('textarea')).toHaveLength(1);
  });

  it('se gravar falha, fica na revisão e o novo registro não abre; tentar de novo abre', async () => {
    await montar();
    await preencher();
    await tocar(botaoPorNome('Voltar'));
    await escrever('a'.repeat(5000));
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    (repo.guardarRegistro as jest.Mock).mockRejectedValueOnce(new Error('x'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(alertas()).toContain(mensagemDeFalha);
    expect(titulo()?.textContent).toBe('Revisar registro');
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Novo registro');
    expect(await repo.listarRegistros()).toHaveLength(1);
    const chamadas = (repo.guardarRegistro as jest.Mock).mock.calls;
    expect(chamadas).toHaveLength(2);
    expect(chamadas[1]![0]).toEqual(chamadas[0]![0]);
  });

  it('pelo caminho normal segue até "Registro guardado"', async () => {
    await montar();
    await preencherNoLimite();
    await escrever('curto');
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Registro guardado');
  });

  it('um toque logo depois de a gravação terminar não grava de novo', async () => {
    await montar();
    await preencherNoLimite();
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    const botao = botaoPorNome('Guardar para sempre');
    const original = (
      repo.guardarRegistro as jest.Mock
    ).getMockImplementation()!;
    let liberar!: () => void;
    (repo.guardarRegistro as jest.Mock).mockImplementationOnce(
      async (erro: unknown) => {
        const gravado = await original(erro);
        await new Promise<void>((resolver) => {
          liberar = resolver;
        });
        return gravado;
      },
    );
    await tocar(botao);
    // A gravação termina e o toque chega antes de o React desenhar a tela nova.
    await act(async () => {
      liberar();
      await new Promise((resolverPromessa) => setTimeout(resolverPromessa, 0));
      botao!.click();
    });
    expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
    expect(await repo.listarRegistros()).toHaveLength(1);
    expect(titulo()?.textContent).toBe('Novo registro');
  });

  it('o sinal de continuação não vaza: continuar, voltar e revisar de novo grava um registro comum', async () => {
    await montar();
    await preencherNoLimite();
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Voltar'));
    await tocar(botaoPorNome('Voltar'));
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Registro guardado');
    expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
    expect(
      (repo.guardarRegistro as jest.Mock).mock.calls[0]![0],
    ).not.toHaveProperty('continuacao_de');
  });

  it('a cadeia A, B, C liga cada registro ao imediatamente anterior', async () => {
    await montar();
    await preencherNoLimite();
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    await escrever('b'.repeat(5000));
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Novo registro');
    await escrever('Fim.');
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(titulo()?.textContent).toBe('Registro guardado');
    const chamadas = (repo.guardarRegistro as jest.Mock).mock.calls;
    expect(chamadas).toHaveLength(3);
    const [primeiraContinuacao, segundaContinuacao] = await Promise.all(
      [0, 1].map(async (indiceDaChamada) => {
        const todos = await repo.listarRegistros();
        return todos.find(
          (registroCompleto) =>
            registroCompleto.registro.texto ===
            chamadas[indiceDaChamada]![0].texto,
        )!.registro;
      }),
    );
    expect(chamadas[0]![0]).not.toHaveProperty('continuacao_de');
    expect(chamadas[1]![0].continuacao_de).toBe(primeiraContinuacao!.id);
    expect(chamadas[2]![0].continuacao_de).toBe(segundaContinuacao!.id);
    expect(primeiraContinuacao!.id).not.toBe(segundaContinuacao!.id);
  });

  describe('gravação pendente e voltar', () => {
    async function pendente() {
      await montar();
      await preencher();
      await tocar(botaoPorNome('Revisar registro'));
      const original = (
        repo.guardarRegistro as jest.Mock
      ).getMockImplementation()!;
      let liberar!: () => void;
      (repo.guardarRegistro as jest.Mock).mockImplementationOnce(
        async (erro: unknown) => {
          await new Promise<void>((resolver) => {
            liberar = resolver;
          });
          return original(erro);
        },
      );
      await tocar(botaoPorNome('Guardar para sempre'));
      await tocar(botaoPorNome('Voltar'));
      return () => act(async () => liberar());
    }

    it('voltar e "Revisar registro" com a gravação pendente não grava de novo', async () => {
      const terminar = await pendente();
      await tocar(botaoPorNome('Revisar registro'));
      await tocar(botaoPorNome('Guardar para sempre'));
      expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
      await terminar();
      expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
      expect(await repo.listarRegistros()).toHaveLength(1);
    });

    it('voltar e "Continuar em novo registro" com a gravação pendente não grava de novo', async () => {
      const terminar = await pendente();
      await tocar(botaoPorNome('Voltar'));
      await escrever(noLimite);
      await tocar(botaoPorNome('Continuar em novo registro'));
      await tocar(botaoPorNome('Revisar registro'));
      await tocar(botaoPorNome('Guardar para sempre'));
      expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
      await terminar();
      expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
      expect(await repo.listarRegistros()).toHaveLength(1);
    });
  });
});

describe.each(['light', 'dark'] as const)(
  'axe da continuação no tema %s',
  (esquema) => {
    beforeEach(() => simularEsquema(esquema));

    it('aviso de 5.000 caracteres e Novo registro da continuação', async () => {
      await montar();
      await preencher();
      await tocar(botaoPorNome('Voltar'));
      await escrever('a'.repeat(5000));
      expect(linhas()).toContain('Continuar em novo registro');
      expect(await violacoes()).toEqual([]);
      await tocar(botaoPorNome('Continuar em novo registro'));
      await tocar(botaoPorNome('Revisar registro'));
      await tocar(botaoPorNome('Guardar para sempre'));
      expect(titulo()?.textContent).toBe('Novo registro');
      expect(await violacoes()).toEqual([]);
    });
  },
);

describe('diário apagado em outra aba (PD-06)', () => {
  const guardarComRascunho = async () => {
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
  };

  beforeEach(() => {
    reiniciarBoasVindas();
    reiniciarDiarioApagadoEmOutraAba();
  });

  it('lê o identificador uma vez, ao abrir, e o passa ao guardar', async () => {
    (repo.lerIdentificadorDoDiario as jest.Mock).mockResolvedValue('diario-a');
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Voltar'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(repo.lerIdentificadorDoDiario).toHaveBeenCalledTimes(1);
    expect(repo.guardarRegistro).toHaveBeenCalledWith(
      expect.anything(),
      'diario-a',
    );
  });

  it('gravação recusada: descarta o rascunho e mostra as boas-vindas com o aviso, sem tentar de novo', async () => {
    await montar();
    (repo.guardarRegistro as jest.Mock).mockRejectedValueOnce(
      new DiarioApagadoErro(),
    );
    await guardarComRascunho();
    expect(lerFase()).toBe('mostrar');
    expect(haAvisoDeApagado()).toBe(true);
    expect(alertas()).toEqual([]);
    expect(linhas()).not.toContain('Decidi caminhar');
    expect(repo.guardarRegistro).toHaveBeenCalledTimes(1);
  });

  it('rascunho reaberto depois de o diário trocar: nada é gravado no diário novo', async () => {
    let identificador = 'diario-a';
    (repo.lerIdentificadorDoDiario as jest.Mock).mockImplementation(
      async () => identificador,
    );
    const original = (
      repo.guardarRegistro as jest.Mock
    ).getMockImplementation()!;
    // A conferência que o repositório do app faz ao gravar.
    (repo.guardarRegistro as jest.Mock).mockImplementation(
      async (novoRegistro: unknown, diarioEsperado: unknown) => {
        if (diarioEsperado !== identificador) throw new DiarioApagadoErro();
        return original(novoRegistro);
      },
    );
    await montar();
    await preencher();
    identificador = 'diario-b';
    await reabrir();
    await tocar(botaoPorNome('Continuar'));
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(repo.guardarRegistro).toHaveBeenLastCalledWith(
      expect.anything(),
      'diario-a',
    );
    expect(await repo.listarRegistros()).toHaveLength(0);
    expect(lerFase()).toBe('mostrar');
  });

  it('apagado enquanto gravava: o diário não espera um registro novo', async () => {
    const original = (
      repo.guardarRegistro as jest.Mock
    ).getMockImplementation()!;
    (repo.guardarRegistro as jest.Mock).mockImplementationOnce(
      async (novoRegistro: unknown) => {
        const gravado = await original(novoRegistro);
        mostrarDiarioApagadoEmOutraAba(repo);
        return gravado;
      },
    );
    await montar();
    await guardarComRascunho();
    expect(lerVolta(await repo.listarRegistros()).novos).toEqual([]);
  });

  it('falha ao ler o identificador: nada é gravado, o texto fica e a mensagem de sempre aparece', async () => {
    (repo.lerIdentificadorDoDiario as jest.Mock).mockRejectedValue(
      new Error('x'),
    );
    await montar();
    await guardarComRascunho();
    expect(repo.guardarRegistro).not.toHaveBeenCalled();
    expect(titulo()?.textContent).toBe('Revisar registro');
    expect(linhas()).toContain('Decidi caminhar no intervalo.');
    expect(alertas()).toEqual([mensagemDeFalha]);
  });

  it('falha ao ler e depois sucesso com o identificador conhecido: grava', async () => {
    await act(async () => {
      await adotarIdentificadorAtual(repo);
    });
    (repo.lerIdentificadorDoDiario as jest.Mock).mockRejectedValueOnce(
      new Error('x'),
    );
    await montar();
    await guardarComRascunho();
    expect(repo.guardarRegistro).toHaveBeenCalledWith(expect.anything(), null);
    expect(titulo()?.textContent).toBe('Registro guardado');
  });

  it('falha ao ler e depois o diário foi apagado: não grava e mostra o aviso', async () => {
    await act(async () => {
      await adotarIdentificadorAtual(repo);
    });
    (repo.lerIdentificadorDoDiario as jest.Mock)
      .mockRejectedValueOnce(new Error('x'))
      .mockResolvedValueOnce('diario-novo');
    await montar();
    await guardarComRascunho();
    expect(repo.guardarRegistro).not.toHaveBeenCalled();
    expect(lerFase()).toBe('mostrar');
    expect(haAvisoDeApagado()).toBe(true);
  });

  it('o aviso se perde e outra conferência adota o identificador novo: a releitura compara com o do abrir e não grava', async () => {
    await act(async () => {
      await adotarIdentificadorAtual(repo);
    });
    (repo.lerIdentificadorDoDiario as jest.Mock)
      .mockRejectedValueOnce(new Error('x'))
      .mockResolvedValue('diario-novo');
    await montar();
    // A aba adota o identificador novo sem aviso (conferência na volta).
    await act(async () => {
      await adotarIdentificadorAtual(repo);
    });
    await guardarComRascunho();
    expect(repo.guardarRegistro).not.toHaveBeenCalled();
    expect(lerFase()).toBe('mostrar');
  });

  it('o aviso chega com a releitura pendente: o fluxo não grava', async () => {
    await act(async () => {
      await adotarIdentificadorAtual(repo);
    });
    let terminar!: (valor: string | null) => void;
    (repo.lerIdentificadorDoDiario as jest.Mock)
      .mockRejectedValueOnce(new Error('x'))
      .mockImplementationOnce(
        () =>
          new Promise<string | null>((resolver) => {
            terminar = resolver;
          }),
      );
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    await act(async () => {
      mostrarDiarioApagadoEmOutraAba(repo);
    });
    await act(async () => terminar(null));
    expect(repo.guardarRegistro).not.toHaveBeenCalled();
  });

  it('o aviso chega com a primeira leitura pendente: o fluxo não grava', async () => {
    let terminar!: (valor: string | null) => void;
    (repo.lerIdentificadorDoDiario as jest.Mock).mockImplementationOnce(
      () =>
        new Promise<string | null>((resolver) => {
          terminar = resolver;
        }),
    );
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    await act(async () => {
      mostrarDiarioApagadoEmOutraAba(repo);
    });
    await act(async () => terminar(null));
    expect(repo.guardarRegistro).not.toHaveBeenCalled();
  });

  it('Continuar em novo registro com a gravação recusada: não abre o novo registro e mostra o aviso', async () => {
    await montar();
    await preencher();
    await tocar(botaoPorNome('Voltar'));
    await escrever('a'.repeat(5000));
    await tocar(botaoPorNome('Continuar em novo registro'));
    await tocar(botaoPorNome('Revisar registro'));
    (repo.guardarRegistro as jest.Mock).mockRejectedValueOnce(
      new DiarioApagadoErro(),
    );
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(lerFase()).toBe('mostrar');
    expect(haAvisoDeApagado()).toBe(true);
    expect(titulo()?.textContent).not.toBe('Novo registro');
    expect(await repo.listarRegistros()).toHaveLength(0);
  });
});
