import axe from 'axe-core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { TelaCalendario } from '../../calendario/tela-calendario';
import { TelaEvolucao } from '../../evolucao/tela-evolucao';
import { TelaPilares } from '../../pilares/tela-pilares';
import type { RepositorioDosPilares } from '../../pilares/use-pilares-visiveis';
import { TelaLinhaDoTempo } from '../tela-linha-do-tempo';
import { registroEm } from './fixtures';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {} }),
  usePathname: () => '/meu-diario',
  Link: ({ children }: { children: unknown }) => children,
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

const mockLargura = jest.fn<number, []>();
jest.mock('../../../ui/largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura(),
}));

const larguraDoComputador = 1024;
const larguraDoCelular = 390;
const dataDeHoje = new Date(2026, 10, 20, 12, 0);
const repositorioDosPilares = {
  lerPreferencia: async () => undefined,
  gravarPreferencia: async () => {},
} as unknown as RepositorioDosPilares;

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

const telas = {
  Calendário: (fonte: FonteDeRegistros) => (
    <TelaCalendario fonte={fonte} hoje={dataDeHoje} />
  ),
  Evolução: (fonte: FonteDeRegistros) => (
    <TelaEvolucao fonte={fonte} hoje={dataDeHoje} />
  ),
  Pilares: (fonte: FonteDeRegistros) => (
    <TelaPilares fonte={fonte} repositorio={repositorioDosPilares} />
  ),
  'Linha do tempo': (fonte: FonteDeRegistros) => (
    <TelaLinhaDoTempo fonte={fonte} />
  ),
};
type NomeDaTela = keyof typeof telas;
type Emissao = 'com-registros' | 'sem-registros' | 'carregando' | 'falha';

async function montar(
  nomeDaTela: NomeDaTela,
  largura: number,
  emissao: Emissao = 'com-registros',
) {
  mockLargura.mockReturnValue(largura);
  const registros: RegistroCompleto[] =
    emissao === 'com-registros'
      ? [
          registroEm(2026, 11, 20, 10, 0, {
            peso_final: 80,
            emocoes: ['calma'],
          }),
        ]
      : [];
  const fonte: FonteDeRegistros = {
    observarRegistros: (ouvinte, aoFalhar) => {
      if (emissao === 'falha') aoFalhar?.(new Error('x'));
      else if (emissao !== 'carregando') ouvinte(registros);
      return () => {};
    },
  };
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const react = createRoot(raiz);
  await act(async () => {
    react.render(<ProvedorDeTema>{telas[nomeDaTela](fonte)}</ProvedorDeTema>);
  });
  return {
    raiz,
    desmontar: async () => {
      await act(async () => react.unmount());
      raiz.remove();
    },
  };
}

const divisorias = (raiz: Element) =>
  Array.from(raiz.querySelectorAll('[data-testid="divisoria"]'));
const nomesDasImagens = (contexto: Element) =>
  Array.from(contexto.querySelectorAll('[role="img"]')).map((imagem) =>
    imagem.getAttribute('aria-label'),
  );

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

const tresTelas = ['Calendário', 'Evolução', 'Pilares'] as const;

describe.each(['light', 'dark'] as const)(
  'baterias no computador, tema %s',
  (esquema) => {
    beforeEach(() => simularEsquema(esquema));

    it.each(tresTelas)(
      '%s: uma faixa parada, cada bateria lida uma vez, sem violação do axe',
      async (nomeDaTela) => {
        const { raiz, desmontar } = await montar(
          nomeDaTela,
          larguraDoComputador,
        );
        expect(divisorias(raiz)).toHaveLength(1);
        const faixa = divisorias(raiz)[0]!.parentElement!;
        expect(nomesDasImagens(faixa)).toEqual(
          expect.arrayContaining([
            expect.stringMatching(/^Leve \d+%$/),
            expect.stringMatching(/^Pesado \d+%$/),
          ]),
        );
        expect(nomesDasImagens(faixa)).toHaveLength(2);
        const ondas = faixa.querySelectorAll<HTMLElement>(
          '[data-testid="onda"]',
        );
        expect(ondas.length).toBeGreaterThan(0);
        for (const onda of ondas) {
          expect(onda.style.animationPlayState).toBe('paused');
        }
        expect(await violacoes(raiz)).toEqual([]);
        await desmontar();
      },
    );

    it.each(tresTelas)(
      '%s: sem registros, estado sem valor com "sem registros"',
      async (nomeDaTela) => {
        const { raiz, desmontar } = await montar(
          nomeDaTela,
          larguraDoComputador,
          'sem-registros',
        );
        const faixa = divisorias(raiz)[0]!.parentElement!;
        expect(nomesDasImagens(faixa)).toEqual([
          'Leve: sem registros',
          'Pesado: sem registros',
        ]);
        expect(await violacoes(raiz)).toEqual([]);
        await desmontar();
      },
    );

    it.each(tresTelas)(
      '%s: carregando e falha, a faixa não aparece',
      async (nomeDaTela) => {
        for (const emissao of ['carregando', 'falha'] as const) {
          const { raiz, desmontar } = await montar(
            nomeDaTela,
            larguraDoComputador,
            emissao,
          );
          expect(divisorias(raiz)).toHaveLength(0);
          await desmontar();
        }
      },
    );
  },
);

describe('onde as baterias do cabeçalho aparecem', () => {
  beforeEach(() => simularEsquema('light'));

  it('Linha do tempo no computador: só o cartão grande, sem faixa', async () => {
    const { raiz, desmontar } = await montar(
      'Linha do tempo',
      larguraDoComputador,
    );
    expect(raiz.textContent).toContain('Seu diário em duas baterias');
    expect(divisorias(raiz)).toHaveLength(0);
    await desmontar();
  });

  it.each(['Calendário', 'Evolução', 'Pilares', 'Linha do tempo'] as const)(
    '%s no celular: a tela não desenha a faixa (ela vem do layout)',
    async (nomeDaTela) => {
      const { raiz, desmontar } = await montar(nomeDaTela, larguraDoCelular);
      expect(divisorias(raiz)).toHaveLength(0);
      await desmontar();
    },
  );

  it('Meu diário: título, baterias e abas, nessa ordem', async () => {
    const { raiz, desmontar } = await montar('Calendário', larguraDoComputador);
    const titulo = raiz.querySelector('[role="heading"]')!;
    expect(titulo.textContent).toBe('Meu diário');
    const faixa = divisorias(raiz)[0]!;
    const abas = raiz.querySelector('[role="navigation"]')!;
    const antes = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(titulo.compareDocumentPosition(faixa) & antes).toBeTruthy();
    expect(faixa.compareDocumentPosition(abas) & antes).toBeTruthy();
    await desmontar();
  });

  it('Pilares: a faixa fica acima do título', async () => {
    const { raiz, desmontar } = await montar('Pilares', larguraDoComputador);
    const faixa = divisorias(raiz)[0]!;
    const titulo = raiz.querySelector('[role="heading"]')!;
    expect(
      faixa.compareDocumentPosition(titulo) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await desmontar();
  });
});
