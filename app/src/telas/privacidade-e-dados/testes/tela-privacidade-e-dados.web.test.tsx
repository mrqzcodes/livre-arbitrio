import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  chaveDaPreferencia,
  reiniciarPreferenciaEmMemoria,
} from '../../../ui/preferencia-de-tema';
import { ProvedorDeTema } from '../../../ui/tema';
import { PaginaInterna } from '../pagina-interna';
import { TelaPrivacidadeEDados } from '../tela-privacidade-e-dados';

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
  usePathname: () => '/privacidade-e-dados',
}));

type Opcoes = { esquema?: 'light' | 'dark'; standalone?: boolean };

function simularAparelho({ esquema = 'light', standalone = false }: Opcoes) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (consulta: string) => ({
      matches: consulta.includes('standalone')
        ? standalone
        : consulta.includes(esquema),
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

beforeEach(() => {
  localStorage.clear();
  reiniciarPreferenciaEmMemoria();
  Object.values(mockRoteador).forEach((funcaoFalsa) => funcaoFalsa.mockClear());
  mockRoteador.canGoBack.mockReturnValue(true);
  simularAparelho({});
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});

afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
  Reflect.deleteProperty(navigator, 'standalone');
});

async function montar(elemento: ReactElement) {
  await act(async () => {
    react.render(<ProvedorDeTema>{elemento}</ProvedorDeTema>);
  });
}

const porPapel = (papel: string, nome: string) =>
  Array.from(document.querySelectorAll(`[role="${papel}"]`)).find(
    (elemento) => elemento.getAttribute('aria-label') === nome,
  ) as HTMLElement;

async function violacoes() {
  const resultado = await axe.run(raiz, {
    rules: {
      'color-contrast': { enabled: false },
      region: { enabled: false },
    },
  });
  return resultado.violations.map(
    (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
  );
}

describe('Privacidade e dados', () => {
  it('mostra título, aviso, grupos e botão na ordem do D-06', async () => {
    await montar(<TelaPrivacidadeEDados />);
    const texto = raiz.textContent ?? '';
    const ordem = [
      'Privacidade e dados',
      'O Livre Arbítrio não é terapia e não substitui um psicólogo.',
      'Neste aparelho',
      'Aparência',
      'Apagar o diário inteiro',
    ].map((trecho) => texto.indexOf(trecho));
    expect(ordem.every((posicao) => posicao >= 0)).toBe(true);
    expect([...ordem].sort((primeiro, segundo) => primeiro - segundo)).toEqual(
      ordem,
    );
    expect(raiz.querySelector('h1')?.textContent).toBe('Privacidade e dados');
    expect(texto).not.toContain('Termos de uso');
  });

  it('leva o foco ao título ao abrir', async () => {
    await montar(<TelaPrivacidadeEDados />);
    expect(document.activeElement).toBe(raiz.querySelector('h1'));
  });

  it.each([
    ['Exportar diário', '/privacidade-e-dados/exportar'],
    ['Importar diário', '/privacidade-e-dados/importar'],
    ['Instalar na tela inicial', '/privacidade-e-dados/instalar'],
  ])('a linha "%s" tem 56 px e abre %s', async (nome, caminho) => {
    await montar(<TelaPrivacidadeEDados />);
    const linha = porPapel('link', nome);
    expect(linha).toBeTruthy();
    expect(linha.querySelector('svg')).not.toBeNull();
    expect(getComputedStyle(linha).minHeight).toBe('56px');
    await act(async () => userEvent.click(linha));
    expect(mockRoteador.push).toHaveBeenCalledWith(caminho);
  });

  it('a linha abre também pelo teclado (Enter)', async () => {
    await montar(<TelaPrivacidadeEDados />);
    porPapel('link', 'Exportar diário').focus();
    await act(async () => userEvent.keyboard('{Enter}'));
    expect(mockRoteador.push).toHaveBeenCalledWith(
      '/privacidade-e-dados/exportar',
    );
  });

  it('no app instalado (display-mode: standalone) a terceira linha vira "Instalado na tela inicial" e não abre página', async () => {
    simularAparelho({ standalone: true });
    await montar(<TelaPrivacidadeEDados />);
    expect(porPapel('link', 'Instalar na tela inicial')).toBeUndefined();
    expect(raiz.textContent).toContain('Instalado na tela inicial');
    expect(raiz.querySelectorAll('[role="link"]').length).toBe(2);
    expect(raiz.querySelector('[data-testid="linha-sem-acao"]')).not.toBeNull();
    await act(async () =>
      userEvent.click(
        raiz.querySelector('[data-testid="linha-sem-acao"]') as HTMLElement,
      ),
    );
    expect(mockRoteador.push).not.toHaveBeenCalled();
  });

  it('no iPhone (navigator.standalone) também vira "Instalado na tela inicial"', async () => {
    Object.defineProperty(navigator, 'standalone', {
      configurable: true,
      value: true,
    });
    await montar(<TelaPrivacidadeEDados />);
    expect(raiz.textContent).toContain('Instalado na tela inicial');
  });

  describe('Aparência', () => {
    const grupo = () =>
      raiz.querySelector('[role="radiogroup"]') as HTMLElement;
    const opcao = (nome: string) => porPapel('radio', nome);

    it('é um radiogroup com as três opções, Automático marcado, de 44 px', async () => {
      await montar(<TelaPrivacidadeEDados />);
      expect(
        Array.from(grupo().querySelectorAll('[role="radio"]')).map(
          (campoDeOpcao) => [
            campoDeOpcao.getAttribute('aria-label'),
            campoDeOpcao.getAttribute('aria-checked'),
          ],
        ),
      ).toEqual([
        ['Automático', 'true'],
        ['Claro', 'false'],
        ['Escuro', 'false'],
      ]);
      expect(getComputedStyle(opcao('Claro')).minHeight).toBe('44px');
    });

    it('a ajuda fica ligada ao grupo por aria-describedby', async () => {
      await montar(<TelaPrivacidadeEDados />);
      const id = grupo().getAttribute('aria-describedby');
      expect(id).toBeTruthy();
      expect(document.getElementById(id as string)?.textContent).toBe(
        'Automático segue o tema do aparelho.',
      );
    });

    it('as setas trocam a opção, levam o foco a ela e guardam no localStorage', async () => {
      await montar(<TelaPrivacidadeEDados />);
      opcao('Automático').focus();
      await act(async () => userEvent.keyboard('{ArrowRight}'));
      expect(opcao('Claro').getAttribute('aria-checked')).toBe('true');
      expect(document.activeElement).toBe(opcao('Claro'));
      expect(localStorage.getItem(chaveDaPreferencia)).toBe('claro');
      expect(document.documentElement.getAttribute('data-tema')).toBe('claro');

      await act(async () => userEvent.keyboard('{ArrowDown}'));
      expect(opcao('Escuro').getAttribute('aria-checked')).toBe('true');
      expect(localStorage.getItem(chaveDaPreferencia)).toBe('escuro');
      expect(document.documentElement.getAttribute('data-tema')).toBe('escuro');

      // Dá a volta: de Escuro para Automático, e para trás de Automático a Escuro.
      await act(async () => userEvent.keyboard('{ArrowRight}'));
      expect(opcao('Automático').getAttribute('aria-checked')).toBe('true');
      await act(async () => userEvent.keyboard('{ArrowLeft}'));
      expect(opcao('Escuro').getAttribute('aria-checked')).toBe('true');
      await act(async () => userEvent.keyboard('{ArrowUp}'));
      expect(opcao('Claro').getAttribute('aria-checked')).toBe('true');
    });

    it('o clique troca na hora e guarda; só a marcada entra no Tab', async () => {
      await montar(<TelaPrivacidadeEDados />);
      await act(async () => userEvent.click(opcao('Escuro')));
      expect(opcao('Escuro').getAttribute('aria-checked')).toBe('true');
      expect(localStorage.getItem(chaveDaPreferencia)).toBe('escuro');
      expect(opcao('Escuro').getAttribute('tabindex')).not.toBe('-1');
      expect(opcao('Claro').getAttribute('tabindex')).toBe('-1');
      expect(opcao('Automático').getAttribute('tabindex')).toBe('-1');
    });

    it('começa na preferência guardada', async () => {
      localStorage.setItem(chaveDaPreferencia, 'escuro');
      await montar(<TelaPrivacidadeEDados />);
      expect(opcao('Escuro').getAttribute('aria-checked')).toBe('true');
    });
  });

  it('"Apagar o diário inteiro" é botão de 48 px e leva à confirmação', async () => {
    await montar(<TelaPrivacidadeEDados />);
    const botao = porPapel('button', 'Apagar o diário inteiro');
    expect(getComputedStyle(botao).minHeight).toBe('48px');
    expect(botao.querySelector('svg')).not.toBeNull();
    botao.focus();
    await act(async () => userEvent.keyboard('{Enter}'));
    expect(mockRoteador.push).toHaveBeenCalledWith(
      '/privacidade-e-dados/apagar',
    );
  });

  describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
    it('tela sem violações', async () => {
      simularAparelho({ esquema });
      await montar(<TelaPrivacidadeEDados />);
      expect(await violacoes()).toEqual([]);
    });

    it('tela instalada sem violações', async () => {
      simularAparelho({ esquema, standalone: true });
      await montar(<TelaPrivacidadeEDados />);
      expect(await violacoes()).toEqual([]);
    });

    it('página de dentro sem violações', async () => {
      simularAparelho({ esquema });
      await montar(<PaginaInterna titulo="Exportar diário" />);
      expect(await violacoes()).toEqual([]);
    });
  });
});

describe('página de dentro', () => {
  it('mostra o link de voltar de 44 px e o título, com o foco no h1', async () => {
    await montar(<PaginaInterna titulo="Importar diário" />);
    const voltar = porPapel('link', 'Privacidade e dados');
    expect(voltar.textContent).toBe('Privacidade e dados');
    expect(getComputedStyle(voltar).minHeight).toBe('44px');
    expect(raiz.querySelector('h1')?.textContent).toBe('Importar diário');
    expect(document.activeElement).toBe(raiz.querySelector('h1'));
  });

  it('o voltar faz o mesmo que o voltar do navegador', async () => {
    await montar(<PaginaInterna titulo="Importar diário" />);
    await act(async () =>
      userEvent.click(porPapel('link', 'Privacidade e dados')),
    );
    expect(mockRoteador.back).toHaveBeenCalledTimes(1);
  });

  it('sem histórico, o voltar vai à área', async () => {
    mockRoteador.canGoBack.mockReturnValue(false);
    await montar(<PaginaInterna titulo="Importar diário" />);
    await act(async () =>
      userEvent.click(porPapel('link', 'Privacidade e dados')),
    );
    expect(mockRoteador.replace).toHaveBeenCalledWith('/privacidade-e-dados');
  });
});
