import axe from 'axe-core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { registroEm } from '../../diario/testes/fixtures';
import { escolherData } from '../escolher-data';
import { TelaCalendario } from '../tela-calendario';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {} }),
  usePathname: () => '/meu-diario/calendario',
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
        <TelaCalendario fonte={fonte} hoje={dataDeHoje} />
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
  afterEach(() =>
    document.querySelectorAll('input').forEach((e) => e.remove()),
  );

  const entradaAberta = () => document.querySelector('input[type="date"]')!;
  const escolher = (entrada: Element, valor: string) => {
    (entrada as HTMLInputElement).value = valor;
    entrada.dispatchEvent(new Event('change'));
  };

  it('abre com max em hoje, fora da ordem de Tab e do leitor de tela, e devolve o dia', async () => {
    const clicar = jest.spyOn(HTMLInputElement.prototype, 'click');
    const promessa = escolherData(null, '2026-11-01', '2026-11-20');
    const entrada = entradaAberta() as HTMLInputElement;
    expect(entrada.max).toBe('2026-11-20');
    expect(entrada.tabIndex).toBe(-1);
    expect(entrada.getAttribute('aria-hidden')).toBe('true');
    // jsdom não tem showPicker: cai no clique.
    expect(clicar).toHaveBeenCalled();
    escolher(entrada, '2025-03-10');
    expect(await promessa).toBe('2025-03-10');
    expect(document.querySelector('input')).toBeNull();
  });

  it('ignora data futura digitada e cancelamento', async () => {
    const futura = escolherData(null, '2026-11-01', '2026-11-20');
    escolher(entradaAberta(), '2026-11-21');
    expect(await futura).toBeNull();
    const cancelada = escolherData(null, '2026-11-01', '2026-11-20');
    entradaAberta().dispatchEvent(new Event('cancel'));
    expect(await cancelada).toBeNull();
  });

  it('usa showPicker quando existe', async () => {
    const showPicker = jest.fn();
    Object.defineProperty(HTMLInputElement.prototype, 'showPicker', {
      configurable: true,
      value: showPicker,
    });
    const promessa = escolherData(null, '2026-11-01', '2026-11-20');
    expect(showPicker).toHaveBeenCalled();
    entradaAberta().dispatchEvent(new Event('cancel'));
    await promessa;
    delete (HTMLInputElement.prototype as { showPicker?: unknown }).showPicker;
  });

  it.each(['light', 'dark'] as const)(
    'botão da data no tema %s: nome é o texto visível, foco volta após cancelar, sem violações',
    async (esquema) => {
      simularEsquema(esquema);
      const { raiz, desmontar } = await montar(registrosDoDia20);
      const botao = Array.from(raiz.querySelectorAll('[role="button"]')).find(
        (elemento) => elemento.textContent === 'Novembro de 2026',
      ) as HTMLElement;
      expect(botao.hasAttribute('aria-label')).toBe(false);
      expect(botao.getAttribute('tabindex')).not.toBe('-1');
      await act(async () => botao.click());
      expect(await violacoes(raiz)).toEqual([]);
      expect(await violacoes(document.body)).toEqual([]);
      await act(async () => {
        entradaAberta().dispatchEvent(new Event('cancel'));
      });
      expect(document.activeElement).toBe(botao);
      await desmontar();
    },
  );

  it('escolher data de outro mês e ano atualiza a tela', async () => {
    const { raiz, desmontar } = await montar(registrosDoDia20);
    const botao = Array.from(raiz.querySelectorAll('[role="button"]')).find(
      (elemento) => elemento.textContent === 'Novembro de 2026',
    ) as HTMLElement;
    await act(async () => botao.click());
    await act(async () => escolher(entradaAberta(), '2025-03-10'));
    expect(raiz.textContent).toContain('Março de 2025');
    expect(document.activeElement).toBe(botao);
    await desmontar();
  });
});
