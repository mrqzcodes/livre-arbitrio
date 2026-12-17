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
    redesenhar: async (novaLargura: number) => {
      mockLargura.mockReturnValue(novaLargura);
      await act(async () => {
        react.render(
          <ProvedorDeTema>{telas[nomeDaTela](fonte)}</ProvedorDeTema>,
        );
      });
    },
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

  // O cabeçalho é o bloco das abas; o detalhe do dia do Calendário tem as
  // baterias do peso do dia, que são outra coisa.
  const leitoras = (raiz: Element, prefixo: 'Leve' | 'Pesado') =>
    nomesDasImagens(
      raiz.querySelector('[role="navigation"]')!.parentElement!,
    ).filter((nome) => nome?.startsWith(prefixo));
  const abasDoDiario = ['Calendário', 'Evolução', 'Linha do tempo'] as const;

  describe.each(['com-registros', 'sem-registros'] as const)(
    'cada aba, %s',
    (emissao) => {
      it.each(abasDoDiario)(
        '%s no computador: Leve e Pesado uma vez só na tela, e o cartão só na Linha do tempo',
        async (nomeDaTela) => {
          const { raiz, desmontar } = await montar(
            nomeDaTela,
            larguraDoComputador,
            emissao,
          );
          expect(leitoras(raiz, 'Leve')).toHaveLength(1);
          expect(leitoras(raiz, 'Pesado')).toHaveLength(1);
          const comCartao = raiz.textContent!.includes(
            'Seu diário em duas baterias',
          );
          expect(comCartao).toBe(nomeDaTela === 'Linha do tempo');
          await desmontar();
        },
      );

      it.each(abasDoDiario)(
        '%s no celular: só o cartão, uma bateria de cada',
        async (nomeDaTela) => {
          const { raiz, desmontar } = await montar(
            nomeDaTela,
            larguraDoCelular,
            emissao,
          );
          expect(raiz.textContent).toContain('Seu diário em duas baterias');
          expect(leitoras(raiz, 'Leve')).toHaveLength(1);
          expect(leitoras(raiz, 'Pesado')).toHaveLength(1);
          expect(divisorias(raiz)).toHaveLength(0);
          await desmontar();
        },
      );
    },
  );

  it('Pilares no computador: Leve e Pesado uma vez só na tela', async () => {
    const { raiz, desmontar } = await montar('Pilares', larguraDoComputador);
    expect(
      nomesDasImagens(raiz).filter((nome) => nome?.startsWith('Leve')),
    ).toHaveLength(1);
    expect(
      nomesDasImagens(raiz).filter((nome) => nome?.startsWith('Pesado')),
    ).toHaveLength(1);
    await desmontar();
  });

  it('Calendário: cruzar os 960 px não perde o mês nem o dia escolhidos', async () => {
    const { raiz, redesenhar, desmontar } = await montar(
      'Calendário',
      larguraDoComputador,
    );
    const diaEscolhido = () =>
      raiz.querySelector('[aria-pressed="true"]')?.getAttribute('aria-label');
    const botaoDoMes = raiz.querySelector('[aria-label="Mês anterior"]')!;
    await act(async () => (botaoDoMes as HTMLElement).click());
    const mesAntes = raiz.textContent!.match(/\w+ de 20\d\d/)?.[0];
    const dia = raiz.querySelector(
      '[aria-current="date"], [aria-label^="15 de"]',
    );
    expect(dia).not.toBeNull();
    await act(async () => (dia as HTMLElement).click());
    const antes = diaEscolhido();
    await redesenhar(larguraDoCelular);
    expect(raiz.textContent).toContain('Seu diário em duas baterias');
    expect(raiz.textContent).toContain(mesAntes);
    expect(diaEscolhido()).toBe(antes);
    await redesenhar(larguraDoComputador);
    expect(raiz.textContent).not.toContain('Seu diário em duas baterias');
    expect(raiz.textContent).toContain(mesAntes);
    expect(diaEscolhido()).toBe(antes);
    await desmontar();
  });

  it('Evolução: cruzar os 960 px não perde o período escolhido', async () => {
    const { raiz, redesenhar, desmontar } = await montar(
      'Evolução',
      larguraDoComputador,
    );
    const mes = Array.from(
      raiz.querySelectorAll<HTMLElement>('[role="radio"], [role="button"]'),
    ).find((controle) => controle.textContent === 'Mês');
    expect(mes).toBeDefined();
    await act(async () => mes!.click());
    expect(raiz.textContent).toContain('Leve neste mês');
    await redesenhar(larguraDoCelular);
    expect(raiz.textContent).toContain('Leve neste mês');
    await redesenhar(larguraDoComputador);
    expect(raiz.textContent).toContain('Leve neste mês');
    await desmontar();
  });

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
