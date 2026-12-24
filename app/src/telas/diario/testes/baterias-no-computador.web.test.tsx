import axe from 'axe-core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { TelaEvolucao } from '../../evolucao/tela-evolucao';
import { TelaPilares } from '../../pilares/tela-pilares';
import type { RepositorioDosPilares } from '../../pilares/use-pilares-visiveis';
import { TelaDoDiario } from '../tela-do-diario';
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
    <TelaDoDiario
      vista="calendario"
      origem="/meu-diario/calendario"
      fonte={fonte}
      hoje={dataDeHoje}
    />
  ),
  Evolução: (fonte: FonteDeRegistros) => (
    <TelaEvolucao fonte={fonte} hoje={dataDeHoje} />
  ),
  Pilares: (fonte: FonteDeRegistros) => (
    <TelaPilares fonte={fonte} repositorio={repositorioDosPilares} />
  ),
  Lista: (fonte: FonteDeRegistros) => (
    <TelaDoDiario
      vista="lista"
      origem="/meu-diario"
      fonte={fonte}
      hoje={dataDeHoje}
    />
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

const faixas = (raiz: Element) =>
  Array.from(raiz.querySelectorAll('[data-testid="faixa-das-baterias"]'));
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

// O diário abre com as baterias grandes nas duas vistas (redesenho, V1): a faixa
// saiu do Calendário.
const telasComFaixa = ['Evolução', 'Pilares'] as const;

describe.each(['light', 'dark'] as const)(
  'baterias no computador, tema %s',
  (esquema) => {
    beforeEach(() => simularEsquema(esquema));

    it.each(telasComFaixa)(
      '%s: uma faixa parada, cada bateria lida uma vez, sem violação do axe',
      async (nomeDaTela) => {
        const { raiz, desmontar } = await montar(
          nomeDaTela,
          larguraDoComputador,
        );
        expect(faixas(raiz)).toHaveLength(1);
        const faixa = faixas(raiz)[0]!;
        expect(nomesDasImagens(faixa)).toEqual(
          expect.arrayContaining([
            expect.stringMatching(/^Leve \d+%$/),
            expect.stringMatching(/^Pesado \d+%$/),
          ]),
        );
        expect(nomesDasImagens(faixa)).toHaveLength(2);
        // Pilares tem painel e divisória (p. 14); o cabeçalho da Evolução não.
        expect(divisorias(raiz)).toHaveLength(nomeDaTela === 'Pilares' ? 1 : 0);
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

    it.each(telasComFaixa)(
      '%s: sem registros, estado sem valor com "sem registros"',
      async (nomeDaTela) => {
        const { raiz, desmontar } = await montar(
          nomeDaTela,
          larguraDoComputador,
          'sem-registros',
        );
        const faixa = faixas(raiz)[0]!;
        expect(nomesDasImagens(faixa)).toEqual([
          'Leve: sem registros',
          'Pesado: sem registros',
        ]);
        expect(await violacoes(raiz)).toEqual([]);
        await desmontar();
      },
    );

    it.each(telasComFaixa)(
      '%s: carregando e falha, a faixa não aparece',
      async (nomeDaTela) => {
        for (const emissao of ['carregando', 'falha'] as const) {
          const { raiz, desmontar } = await montar(
            nomeDaTela,
            larguraDoComputador,
            emissao,
          );
          expect(faixas(raiz)).toHaveLength(0);
          await desmontar();
        }
      },
    );
  },
);

describe('onde as baterias do cabeçalho aparecem', () => {
  beforeEach(() => simularEsquema('light'));

  it.each(['Calendário', 'Evolução', 'Pilares', 'Lista'] as const)(
    // No celular nenhuma área tem a faixa (decisão de 18/12/2026).
    '%s no celular: a tela não desenha a faixa',
    async (nomeDaTela) => {
      const { raiz, desmontar } = await montar(nomeDaTela, larguraDoCelular);
      expect(faixas(raiz)).toHaveLength(0);
      await desmontar();
    },
  );

  // O detalhe do dia do Calendário tem as baterias do peso do dia, que são outra
  // coisa: aqui só as do topo.
  const leitoras = (raiz: Element, prefixo: 'Leve' | 'Pesado') =>
    nomesDasImagens(
      raiz.querySelector('[data-testid="baterias-do-topo"]')!,
    ).filter((nome) => nome?.startsWith(prefixo));
  const larguras = [
    ['no celular', larguraDoCelular],
    ['no computador', larguraDoComputador],
  ] as const;

  describe.each(['com-registros', 'sem-registros'] as const)(
    'cada aba, %s',
    (emissao) => {
      it.each(
        (['Calendário', 'Lista'] as const).flatMap((nomeDaTela) =>
          larguras.map(
            ([onde, largura]) => [nomeDaTela, onde, largura] as const,
          ),
        ),
      )(
        '%s %s: as baterias abrem a tela, lidas uma vez, e a cópia do título fica fora do leitor de tela',
        async (nomeDaTela, _onde, largura) => {
          const { raiz, desmontar } = await montar(
            nomeDaTela,
            largura,
            emissao,
          );
          expect(leitoras(raiz, 'Leve')).toHaveLength(1);
          expect(leitoras(raiz, 'Pesado')).toHaveLength(1);
          expect(faixas(raiz)).toHaveLength(0);
          const noTitulo = raiz.querySelector(
            '[data-testid="baterias-no-titulo"]',
          )!;
          expect(noTitulo.getAttribute('aria-hidden')).toBe('true');
          expect(nomesDasImagens(noTitulo)).toEqual([]);
          await desmontar();
        },
      );

      // Evolução é área própria (N2): sem as baterias do topo nem a troca de vista.
      it('Evolução no computador: Leve e Pesado uma vez só, na faixa do cabeçalho', async () => {
        const { raiz, desmontar } = await montar(
          'Evolução',
          larguraDoComputador,
          emissao,
        );
        const nomes = nomesDasImagens(raiz);
        expect(nomes.filter((nome) => nome?.startsWith('Leve'))).toHaveLength(
          1,
        );
        expect(nomes.filter((nome) => nome?.startsWith('Pesado'))).toHaveLength(
          1,
        );
        await desmontar();
      });

      it('Evolução no celular: sem baterias', async () => {
        const { raiz, desmontar } = await montar(
          'Evolução',
          larguraDoCelular,
          emissao,
        );
        expect(
          nomesDasImagens(raiz).filter((nome) =>
            /^(Leve|Pesado)/.test(nome ?? ''),
          ),
        ).toHaveLength(0);
        await desmontar();
      });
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
    const mesVisivel = () =>
      raiz
        .querySelector('[aria-label="Mês anterior"]')!
        .parentElement!.querySelector('[role="heading"]')!.textContent;
    const mesAntes = mesVisivel();
    const dia = raiz.querySelector('[aria-label^="15 de outubro"]');
    expect(dia).not.toBeNull();
    await act(async () => (dia as HTMLElement).click());
    const diaEscolhidoAntes = diaEscolhido();
    expect(diaEscolhidoAntes).toMatch(/^15 de outubro/);
    expect(mesAntes).toMatch(/outubro/i);
    await redesenhar(larguraDoCelular);
    expect(mesVisivel()).toBe(mesAntes);
    expect(diaEscolhido()).toBe(diaEscolhidoAntes);
    await redesenhar(larguraDoComputador);
    expect(mesVisivel()).toBe(mesAntes);
    expect(diaEscolhido()).toBe(diaEscolhidoAntes);
    await desmontar();
  });

  // Sem o cartão (h2) acima deles, os títulos do Calendário vêm logo abaixo do h1.
  it.each(larguras)(
    'Calendário %s: título do mês e do dia em h2',
    async (_onde, largura) => {
      const { raiz, desmontar } = await montar('Calendário', largura);
      const nivelDoMes = raiz
        .querySelector('[aria-label^="Mês anterior"]')!
        .parentElement!.querySelector('[role="heading"]')!;
      expect(nivelDoMes.getAttribute('aria-level')).toBe('2');
      const titulosDoDia = Array.from(
        raiz.querySelectorAll('[role="heading"]'),
      ).filter((titulo) => titulo.textContent?.includes('20 de novembro'));
      expect(titulosDoDia.length).toBeGreaterThan(0);
      for (const titulo of titulosDoDia) {
        expect(titulo.getAttribute('aria-level')).toBe('2');
      }
      await desmontar();
    },
  );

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

  it('Meu diário: título, baterias e troca de vista, nessa ordem', async () => {
    const { raiz, desmontar } = await montar('Calendário', larguraDoComputador);
    const titulo = raiz.querySelector('[role="heading"]')!;
    expect(titulo.textContent).toBe('Meu diário');
    const baterias = raiz.querySelector('[data-testid="baterias-do-topo"]')!;
    const troca = raiz.querySelector('[role="radiogroup"]')!;
    const mascaraDeDepois = Node.DOCUMENT_POSITION_FOLLOWING;
    expect(
      titulo.compareDocumentPosition(baterias) & mascaraDeDepois,
    ).toBeTruthy();
    expect(
      baterias.compareDocumentPosition(troca) & mascaraDeDepois,
    ).toBeTruthy();
    await desmontar();
  });

  it('Pilares: a faixa fica acima do título', async () => {
    const { raiz, desmontar } = await montar('Pilares', larguraDoComputador);
    const faixa = faixas(raiz)[0]!;
    const titulo = raiz.querySelector('[role="heading"]')!;
    expect(
      faixa.compareDocumentPosition(titulo) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await desmontar();
  });
});
