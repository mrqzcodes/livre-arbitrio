import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { TelaNovoRegistro } from '../tela-novo-registro';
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
const aoRevisar = jest.fn();

beforeEach(() => {
  mockLargura.mockReturnValue(390);
  simularEsquema('light');
  aoRevisar.mockClear();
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
        <TelaNovoRegistro aoRevisar={aoRevisar} />
      </ProvedorDeTema>,
    );
  });
}

const botaoPorNome = (nome: string) =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="button"]')).find(
    (botao) =>
      botao.textContent === nome || botao.getAttribute('aria-label') === nome,
  );
const campoPorRotulo = (rotulo: string) =>
  Array.from(
    document.querySelectorAll<HTMLElement>('[aria-haspopup="dialog"]'),
  ).find((botao) => botao.textContent?.startsWith(rotulo));
const ativo = () => document.activeElement as HTMLElement | null;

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

async function tocar(no: HTMLElement | undefined) {
  const usuario = userEvent.setup();
  await act(async () => usuario.click(no as HTMLElement));
}

describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
  beforeEach(() => simularEsquema(esquema));

  it('tela vazia, com erros e com a escolha ligada', async () => {
    await montar();
    expect(await violacoes()).toEqual([]);
    await tocar(botaoPorNome('Revisar registro'));
    expect(document.body.textContent).toContain('Escolha ao menos um pilar.');
    expect(await violacoes()).toEqual([]);
    await tocar(document.querySelector<HTMLElement>('[role="switch"]')!);
    expect(document.querySelector('[role="radiogroup"]')).not.toBeNull();
    expect(await violacoes()).toEqual([]);
  });

  it('com o aviso de 5.000 caracteres', async () => {
    await montar();
    const area = document.querySelector('textarea')!;
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        'value',
      )!.set!;
      set.call(area, 'a'.repeat(5000));
      area.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(document.body.textContent).toContain('Continuar em novo registro');
    expect(await violacoes()).toEqual([]);
  });

  it.each(['Pilar e parte', 'Emoções'])(
    'com a lista %s aberta',
    async (registroCompleto) => {
      await montar();
      await tocar(campoPorRotulo(registroCompleto));
      const dialogo = document.querySelector('[role="dialog"]')!;
      expect(dialogo.getAttribute('aria-label')).toBe(registroCompleto);
      expect(await violacoes()).toEqual([]);
    },
  );
});

describe('teclado', () => {
  it('a anotação desliga o corretor e o preenchimento', async () => {
    await montar();
    const area = document.querySelector('textarea')!;
    expect(area.getAttribute('spellcheck')).toBe('false');
    expect(area.getAttribute('autocomplete')).toBe('off');
  });

  it('Enter abre a lista, o foco vai ao título, Esc fecha e o foco volta ao campo', async () => {
    const usuario = userEvent.setup();
    await montar();
    const campo = campoPorRotulo('Pilar e parte')!;
    expect(campo.getAttribute('aria-haspopup')).toBe('dialog');
    await act(async () => campo.focus());
    await act(async () => usuario.keyboard('{Enter}'));
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    expect(ativo()?.textContent).toBe('Pilar e parte');
    expect(ativo()?.getAttribute('role')).toBe('heading');
    await act(async () => usuario.keyboard('{Escape}'));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(ativo()).toBe(campo);
  });

  it('Tab fica dentro da lista aberta e o resto da tela fica inerte', async () => {
    const usuario = userEvent.setup();
    await montar();
    await tocar(campoPorRotulo('Emoções'));
    const dialogo = document.querySelector('[role="dialog"]')!;
    for (let contador = 0; contador < 40; contador += 1) {
      await act(async () => usuario.tab());
      expect(dialogo.contains(ativo())).toBe(true);
    }
    for (let contador = 0; contador < 40; contador += 1) {
      await act(async () => usuario.tab({ shift: true }));
      expect(dialogo.contains(ativo())).toBe(true);
    }
    expect(raiz.querySelector('[inert]')).not.toBeNull();
  });

  it('o X ("Fechar sem mudar") volta sem mudar e devolve o foco ao campo', async () => {
    await montar();
    const campo = campoPorRotulo('Emoções')!;
    await tocar(campo);
    await tocar(
      document.querySelector<HTMLElement>('[aria-label="Fechar sem mudar"]')!,
    );
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(ativo()).toBe(campo);
    expect(campo.textContent).toContain('Escolher emoções');
  });

  it('sem pilar, o foco vai ao primeiro campo com erro e a mensagem o descreve', async () => {
    await montar();
    await tocar(botaoPorNome('Revisar registro'));
    const campo = campoPorRotulo('Pilar e parte')!;
    expect(ativo()).toBe(campo);
    const idDoErro = campo.getAttribute('aria-describedby')!;
    expect(document.getElementById(idDoErro)?.textContent).toBe(
      'Escolha ao menos um pilar.',
    );
    expect(aoRevisar).not.toHaveBeenCalled();
  });

  it('no instante do foco, o campo já tem aria-describedby apontando para a mensagem, em cada tentativa', async () => {
    await montar();
    const vistos: (string | null)[] = [];
    const aoFocar = (evento: FocusEvent) => {
      const alvo = evento.target as HTMLElement;
      if (alvo.getAttribute('aria-haspopup') !== 'dialog') return;
      const id = alvo.getAttribute('aria-describedby');
      vistos.push(
        id ? (document.getElementById(id)?.textContent ?? null) : null,
      );
    };
    document.addEventListener('focus', aoFocar, true);
    try {
      await tocar(botaoPorNome('Revisar registro'));
      expect(vistos).toEqual(['Escolha ao menos um pilar.']);
      await tocar(botaoPorNome('Revisar registro'));
      expect(vistos).toEqual([
        'Escolha ao menos um pilar.',
        'Escolha ao menos um pilar.',
      ]);
    } finally {
      document.removeEventListener('focus', aoFocar, true);
    }
  });

  it('com pilar e sem emoção, o foco vai ao campo das emoções', async () => {
    await montar();
    await tocar(campoPorRotulo('Pilar e parte'));
    await tocar(botaoPorNome('Trabalho'));
    await tocar(
      Array.from(
        document.querySelectorAll<HTMLElement>('[role="checkbox"]'),
      ).find((opcao) => opcao.textContent?.startsWith('Carreira')),
    );
    await tocar(botaoPorNome('Confirmar'));
    await tocar(botaoPorNome('Revisar registro'));
    const campo = campoPorRotulo('Emoções')!;
    expect(ativo()).toBe(campo);
    expect(
      document.getElementById(campo.getAttribute('aria-describedby')!)
        ?.textContent,
    ).toBe('Escolha ao menos uma emoção.');
  });
});

describe('computador', () => {
  it('a lista abre como janela e segue com o mesmo conteúdo', async () => {
    mockLargura.mockReturnValue(1280);
    await montar();
    await tocar(campoPorRotulo('Emoções'));
    const dialogo = document.querySelector('[role="dialog"]')!;
    expect(dialogo.textContent).toContain('Marque uma ou mais emoções.');
    expect(dialogo.textContent).toContain('0 emoções marcadas');
    expect(dialogo.textContent).toContain('Confirmar');
  });
});
