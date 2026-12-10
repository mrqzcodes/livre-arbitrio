import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { FluxoDoRegistro } from '../fluxo-do-registro';
import { ProvedorDeTema } from '../tema';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const mockLargura = jest.fn<number, []>();
jest.mock('../largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura(),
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
const aoGuardar = jest.fn();

beforeEach(() => {
  mockLargura.mockReturnValue(390);
  simularEsquema('light');
  aoGuardar.mockClear();
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});

afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
});

async function montar() {
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <FluxoDoRegistro aoGuardar={aoGuardar} />
      </ProvedorDeTema>,
    );
  });
}

const botoes = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="button"]'));
const botaoPorNome = (nome: string) =>
  botoes().find(
    (b) => b.textContent === nome || b.getAttribute('aria-label') === nome,
  );
const campoPorRotulo = (rotulo: string) =>
  Array.from(
    document.querySelectorAll<HTMLElement>('[aria-haspopup="dialog"]'),
  ).find((b) => b.textContent?.startsWith(rotulo));
const caixaDeMarcar = (inicio: string) =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="checkbox"]')).find(
    (c) => c.textContent?.startsWith(inicio),
  );
const titulo = () => document.querySelector('[role="heading"][aria-level="1"]');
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
  await tocar(campoPorRotulo('Pilar e parte'));
  await tocar(botaoPorNome('Lazer'));
  await tocar(caixaDeMarcar('Descanso'));
  await tocar(botaoPorNome('Trabalho'));
  await tocar(caixaDeMarcar('Carreira'));
  await tocar(botaoPorNome('Confirmar'));
  await tocar(campoPorRotulo('Emoções'));
  await tocar(botaoPorNome('Cansaço'));
  await tocar(botaoPorNome('Calma'));
  await tocar(botaoPorNome('Confirmar'));
  const grupo = document.querySelector('[aria-label="Intensidade de calma"]')!;
  await tocar(
    Array.from(grupo.querySelectorAll<HTMLElement>('[role="button"]')).find(
      (b) => b.textContent === 'Média',
    ),
  );
  await tocar(document.querySelector<HTMLElement>('[role="switch"]')!);
  await tocar(
    Array.from(document.querySelectorAll<HTMLElement>('[role="radio"]')).find(
      (r) => r.textContent === '30 dias',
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
  return resultado.violations.map((v) => `${v.id}: ${v.nodes.length}`);
}

const esperado = {
  texto: 'Decidi caminhar no intervalo.',
  pilares: [
    { pilar: 'trabalho', parte: 'trabalho.carreira' },
    { pilar: 'lazer', parte: 'lazer.descanso' },
  ],
  emocoes: [{ emocao: 'calma', intensidade: 'media' }, { emocao: 'cansaco' }],
  escolha: true,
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
    expect(tudo.indexOf('Calma · Média')).toBeLessThan(tudo.indexOf('Cansaço'));
    expect(tudo).toContain('Escolha com retorno em 30 dias');
    expect(tudo).toContain(
      'Depois de guardar, o registro pode ser consultado ou apagado, mas não pode ser editado.',
    );
    expect(tudo).not.toContain('excluído');
    // Nenhum campo para editar o texto nem as escolhas.
    expect(document.querySelector('textarea, input')).toBeNull();
    expect(campoPorRotulo('Pilar e parte')).toBeUndefined();
  });

  it('sem anotação, mostra "Nenhuma anotação feita no registro" e sem prazo se não é escolha', async () => {
    await montar();
    await tocar(campoPorRotulo('Pilar e parte'));
    await tocar(botaoPorNome('Lazer'));
    await tocar(caixaDeMarcar('Descanso'));
    await tocar(botaoPorNome('Confirmar'));
    await tocar(campoPorRotulo('Emoções'));
    await tocar(botaoPorNome('Calma'));
    await tocar(botaoPorNome('Confirmar'));
    await tocar(botaoPorNome('Revisar registro'));
    expect(linhas()).toContain('Nenhuma anotação feita no registro');
    expect(linhas()).toContain('Calma');
    expect(linhas()).not.toContain('Calma ·');
    expect(linhas()).not.toContain('Escolha com retorno');
  });

  it('"Guardar para sempre" entrega o rascunho completo', async () => {
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(aoGuardar).toHaveBeenCalledTimes(1);
    expect(aoGuardar).toHaveBeenCalledWith(esperado);
  });

  it('ir e voltar várias vezes não perde texto, pilares, emoções, intensidades, escolha nem prazo', async () => {
    await montar();
    await preencher();
    for (let volta = 0; volta < 3; volta += 1) {
      await tocar(botaoPorNome('Revisar registro'));
      expect(titulo()?.textContent).toBe('Revisar registro');
      await tocar(botaoPorNome('Voltar ao registro'));
      expect(titulo()?.textContent).toBe('Novo registro');
      expect(document.querySelector('textarea')!.value).toBe(esperado.texto);
      expect(campoPorRotulo('Pilar e parte')?.textContent).toContain(
        'Trabalho · Carreira',
      );
      expect(campoPorRotulo('Pilar e parte')?.textContent).toContain(
        'Lazer · Descanso',
      );
      expect(campoPorRotulo('Emoções')?.textContent).toContain('Calma');
      expect(campoPorRotulo('Emoções')?.textContent).toContain('Cansaço');
      const grupo = document.querySelector(
        '[aria-label="Intensidade de calma"]',
      )!;
      expect(
        Array.from(grupo.querySelectorAll('[role="button"]'))
          .filter((b) => b.getAttribute('aria-pressed') === 'true')
          .map((b) => b.textContent),
      ).toEqual(['Média']);
      expect(
        document.querySelector('[role="switch"]')?.getAttribute('aria-checked'),
      ).toBe('true');
      expect(
        Array.from(document.querySelectorAll('[role="radio"]'))
          .filter((r) => r.getAttribute('aria-checked') === 'true')
          .map((r) => r.textContent),
      ).toEqual(['30 dias']);
    }
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Guardar para sempre'));
    expect(aoGuardar).toHaveBeenCalledWith(esperado);
  });

  it('corrigir ao voltar muda a revisão seguinte', async () => {
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    await tocar(botaoPorNome('Voltar ao registro'));
    await escrever('Outro texto.');
    await tocar(botaoPorNome('Revisar registro'));
    expect(linhas()).toContain('Outro texto.');
    expect(linhas()).not.toContain('Decidi caminhar');
  });

  it('o foco vai ao título da tela nova em cada troca', async () => {
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    expect(ativo()).toBe(titulo());
    await tocar(botaoPorNome('Voltar ao registro'));
    expect(ativo()).toBe(titulo());
    expect(ativo()?.textContent).toBe('Novo registro');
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

  it('o teclado percorre a revisão: Tab chega a Guardar e a Voltar, Enter aciona', async () => {
    const usuario = userEvent.setup();
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    await act(async () => usuario.tab());
    expect(ativo()?.textContent).toBe('Guardar para sempre');
    await act(async () => usuario.tab());
    expect(ativo()?.textContent).toBe('Voltar ao registro');
    await act(async () => usuario.keyboard('{Enter}'));
    expect(titulo()?.textContent).toBe('Novo registro');
  });
});

describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
  beforeEach(() => simularEsquema(esquema));

  it('revisão com tudo e revisão sem anotação', async () => {
    await montar();
    await preencher();
    await tocar(botaoPorNome('Revisar registro'));
    expect(await violacoes()).toEqual([]);
    await tocar(botaoPorNome('Voltar ao registro'));
    await escrever('');
    await tocar(botaoPorNome('Revisar registro'));
    expect(linhas()).toContain('Nenhuma anotação feita no registro');
    expect(await violacoes()).toEqual([]);
  });
});
