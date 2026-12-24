import axe from 'axe-core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { registroEm } from '../../diario/testes/fixtures';
import { TelaDoDiario } from '../../diario/tela-do-diario';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {} }),
  Link: ({ children }: { children: unknown }) => children,
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

const dataDeHoje = new Date(2026, 10, 20, 12, 0);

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

async function montar(registros: RegistroCompleto[]) {
  const fonte: FonteDeRegistros = {
    observarRegistros: (ouvinte) => {
      ouvinte(registros);
      return () => {};
    },
  };
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const react = createRoot(raiz);
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <TelaDoDiario
          vista="calendario"
          origem="/meu-diario/calendario"
          fonte={fonte}
          hoje={dataDeHoje}
        />
      </ProvedorDeTema>,
    );
  });
  return {
    raiz,
    desmontar: async () => {
      await act(async () => react.unmount());
      raiz.remove();
    },
  };
}

// O contraste vem dos pares de tokens (contraste.test.ts); o jsdom não calcula
// cor renderizada.
async function violacoes(contexto: Element) {
  const resultado = await axe.run(contexto, {
    rules: {
      'color-contrast': { enabled: false },
      region: { enabled: false },
    },
  });
  return resultado.violations.map(
    (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
  );
}

const registrosDoDia20 = [
  registroEm(2026, 11, 20, 9, 20, {
    id: 'a',
    texto: 'Fiz uma pausa para caminhar.',
    peso_final: 85,
  }),
];

describe.each(['light', 'dark'] as const)('axe no tema %s', (esquema) => {
  beforeEach(() => simularEsquema(esquema));

  it('calendário com dia marcado e detalhe, sem violações', async () => {
    const { raiz, desmontar } = await montar(registrosDoDia20);
    expect(raiz.textContent).toContain('Novembro de 2026');
    expect(raiz.textContent).toContain('Peso do dia');
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });

  it('dia futuro e "Próximo mês" saem desabilitados no DOM (aria-disabled)', async () => {
    const { raiz, desmontar } = await montar(registrosDoDia20);
    const alvos = Array.from(raiz.querySelectorAll('[aria-label]')).filter(
      (elemento) =>
        elemento.getAttribute('aria-label') === 'Próximo mês' ||
        elemento.getAttribute('aria-label') === '21 de novembro',
    );
    expect(alvos).toHaveLength(2);
    alvos.forEach((alvo) =>
      expect(alvo.getAttribute('aria-disabled')).toBe('true'),
    );
    await desmontar();
  });

  it('dia sem registros, sem violações', async () => {
    const { raiz, desmontar } = await montar([]);
    expect(raiz.textContent).toContain('Nenhum registro neste dia.');
    expect(await violacoes(raiz)).toEqual([]);
    await desmontar();
  });
});

describe('seletor de data do navegador', () => {
  const entrada = () =>
    document.querySelector('input[type="date"]') as HTMLInputElement;
  const botaoDaData = (raiz: Element) =>
    Array.from(raiz.querySelectorAll('[role="button"]')).find((elemento) =>
      /^\D+ de \d{4}$/.test(elemento.textContent ?? ''),
    ) as HTMLElement;
  const escolher = async (valor: string) =>
    act(async () => {
      entrada().value = valor;
      entrada().dispatchEvent(new Event('change'));
    });
  const semShowPicker = () =>
    delete (HTMLInputElement.prototype as { showPicker?: unknown }).showPicker;

  // O jsdom não tem janela com foco: o teste a simula.
  beforeEach(() => jest.spyOn(document, 'hasFocus').mockReturnValue(true));
  afterEach(() => {
    semShowPicker();
    jest.restoreAllMocks();
    document.querySelectorAll('input').forEach((item) => item.remove());
  });

  it('a entrada fica fora do Tab e do leitor de tela e sai com o calendário', async () => {
    const { raiz, desmontar } = await montar(registrosDoDia20);
    expect(entrada().tabIndex).toBe(-1);
    expect(entrada().getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelectorAll('input')).toHaveLength(1);
    await desmontar();
    expect(document.querySelector('input')).toBeNull();
    expect(raiz.isConnected).toBe(false);
  });

  it('abre com max em hoje e o dia aberto; sem dia aberto, vazio', async () => {
    const showPicker = jest.fn();
    Object.defineProperty(HTMLInputElement.prototype, 'showPicker', {
      configurable: true,
      value: showPicker,
    });
    const { raiz, desmontar } = await montar(registrosDoDia20);
    await act(async () => botaoDaData(raiz).click());
    expect(showPicker).toHaveBeenCalledTimes(1);
    expect(entrada().max).toBe('2026-11-20');
    expect(entrada().value).toBe('2026-11-20');
    await act(async () => {
      (
        raiz.querySelector('[aria-label="Mês anterior"]') as HTMLElement
      ).click();
    });
    await act(async () => botaoDaData(raiz).click());
    expect(entrada().value).toBe('');
    // Abrir, não escolher nada e abrir de novo: nada muda.
    await act(async () => botaoDaData(raiz).click());
    expect(showPicker).toHaveBeenCalledTimes(3);
    expect(raiz.textContent).toContain('Outubro de 2026');
    await desmontar();
  });

  it('escolher o dia 1 do mês visível sem dia aberto seleciona o dia', async () => {
    const { raiz, desmontar } = await montar(registrosDoDia20);
    await act(async () => {
      (
        raiz.querySelector('[aria-label="Mês anterior"]') as HTMLElement
      ).click();
    });
    await act(async () => botaoDaData(raiz).click());
    await escolher('2026-10-01');
    expect(raiz.textContent).toContain('1 de outubro');
    await desmontar();
  });

  it('duas mudanças seguidas sem reabrir; a entrada continua na página', async () => {
    const { raiz, desmontar } = await montar(registrosDoDia20);
    await escolher('2025-03-10');
    expect(raiz.textContent).toContain('Março de 2025');
    await escolher('2024-07-04');
    expect(raiz.textContent).toContain('Julho de 2024');
    expect(entrada()).not.toBeNull();
    await desmontar();
  });

  it('ignora data futura e valor vazio', async () => {
    const { raiz, desmontar } = await montar(registrosDoDia20);
    await escolher('2026-11-21');
    await escolher('2027-01-01');
    await escolher('');
    expect(raiz.textContent).toContain('Novembro de 2026');
    await desmontar();
  });

  it('data futura não muda o dia aberto; hoje é aceito a partir de outro dia', async () => {
    const { raiz, desmontar } = await montar(registrosDoDia20);
    await escolher('2026-11-21');
    expect(raiz.textContent).toContain('Hoje, 20 de novembro');
    expect(raiz.textContent).not.toContain('21 de novembro');
    await escolher('2026-11-10');
    expect(raiz.textContent).not.toContain('Hoje, 20 de novembro');
    await escolher('2026-11-20');
    expect(raiz.textContent).toContain('Hoje, 20 de novembro');
    await desmontar();
  });

  describe('foco da entrada', () => {
    const assentar = () =>
      act(async () => {
        await new Promise((resolver) => setTimeout(resolver, 5));
      });

    it('blur para o vazio devolve o foco ao botão; para outro controle, não', async () => {
      const { raiz, desmontar } = await montar(registrosDoDia20);
      const botao = botaoDaData(raiz);
      await act(async () => entrada().focus());
      await act(async () => entrada().blur());
      await assentar();
      expect(document.activeElement).toBe(botao);
      await act(async () => entrada().focus());
      const outro = raiz.querySelector(
        '[aria-label="Mês anterior"]',
      ) as HTMLElement;
      await act(async () => outro.focus());
      await assentar();
      expect(document.activeElement).toBe(outro);
      await desmontar();
    });

    it('janela sem foco: não rouba o foco', async () => {
      const { desmontar } = await montar(registrosDoDia20);
      jest.spyOn(document, 'hasFocus').mockReturnValue(false);
      await act(async () => entrada().focus());
      await act(async () => entrada().blur());
      await assentar();
      expect(document.activeElement).toBe(document.body);
      jest.restoreAllMocks();
      await desmontar();
    });

    it('o change não mexe no foco', async () => {
      const { desmontar } = await montar(registrosDoDia20);
      await act(async () => entrada().focus());
      await escolher('2025-03-10');
      await assentar();
      expect(document.activeElement).toBe(entrada());
      await desmontar();
    });

    it.each(['light', 'dark'] as const)(
      'com foco tem o nome do botão e sem aria-hidden; sem foco, oculta (%s)',
      async (esquema) => {
        simularEsquema(esquema);
        const { raiz, desmontar } = await montar(registrosDoDia20);
        expect(entrada().getAttribute('aria-hidden')).toBe('true');
        expect(entrada().hasAttribute('aria-label')).toBe(false);
        expect(entrada().tabIndex).toBe(-1);
        await act(async () => entrada().focus());
        expect(entrada().hasAttribute('aria-hidden')).toBe(false);
        expect(entrada().getAttribute('aria-label')).toBe('Novembro de 2026');
        expect(await violacoes(document.body)).toEqual([]);
        await escolher('2025-03-10');
        expect(entrada().getAttribute('aria-label')).toBe('Novembro de 2026');
        await act(async () => entrada().blur());
        expect(entrada().getAttribute('aria-hidden')).toBe('true');
        expect(entrada().hasAttribute('aria-label')).toBe(false);
        await act(async () => entrada().focus());
        expect(entrada().getAttribute('aria-label')).toBe(
          botaoDaData(raiz).textContent,
        );
        await desmontar();
      },
    );
  });

  it('sem showPicker: foco e clique na entrada; Esc e Tab devolvem o foco ao botão', async () => {
    const clicar = jest.spyOn(HTMLInputElement.prototype, 'click');
    const { raiz, desmontar } = await montar(registrosDoDia20);
    const botao = botaoDaData(raiz);
    await act(async () => botao.click());
    expect(clicar).toHaveBeenCalled();
    expect(document.activeElement).toBe(entrada());
    await act(async () => {
      entrada().dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }),
      );
    });
    expect(document.activeElement).toBe(botao);
    await act(async () => entrada().focus());
    const tab = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
    await act(async () => {
      entrada().dispatchEvent(tab);
    });
    expect(tab.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(botao);
    clicar.mockRestore();
    await desmontar();
  });

  it.each(['light', 'dark'] as const)(
    'axe no tema %s: nome é o texto visível, título e entrada sem violações',
    async (esquema) => {
      simularEsquema(esquema);
      const { raiz, desmontar } = await montar(registrosDoDia20);
      const botao = botaoDaData(raiz);
      expect(botao.hasAttribute('aria-label')).toBe(false);
      expect(botao.getAttribute('tabindex')).not.toBe('-1');
      expect(
        botao.closest('[role="heading"]')?.getAttribute('aria-level'),
      ).toBe('2');
      await act(async () => botao.click());
      expect(await violacoes(raiz)).toEqual([]);
      expect(await violacoes(document.body)).toEqual([]);
      await desmontar();
    },
  );
});
