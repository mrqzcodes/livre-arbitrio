import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { registroEm } from '../../diario/testes/fixtures';
import { TelaEvolucao } from '../tela-evolucao';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// A duração e a curva são conferidas no navegador, em
// app/e2e/evolucao.spec.mjs. Aqui, o que está na tela em cada momento, com o
// relógio simulado.
let mockReduzido = false;
jest.mock('../../../ui/movimento', () => ({
  ...jest.requireActual('../../../ui/movimento'),
  useMovimentoReduzido: () => mockReduzido,
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {} }),
  usePathname: () => '/evolucao',
  Link: ({ children }: { children: unknown }) => children,
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

// Sexta-feira, 20/11/2026: semana de 15 a 21/11; a anterior, de 8 a 14/11.
const HOJE = new Date(2026, 10, 20, 12, 0);
const registro = (
  mes: number,
  dia: number,
  peso: number,
  extras: Parameters<typeof registroEm>[5] = {},
) =>
  registroEm(2026, mes, dia, 10, 0, {
    peso_final: peso,
    tipo: 'escolha',
    ...extras,
  });

// Semana: 80, contra 30 na anterior. Mês: 48, contra 90 em outubro. Só escolhas,
// na semana: 70, contra 30.
const familia = { pilar: 'relacionamento', parte: 'relacionamento.familia' };
const daFamilia = { pilares: [familia], emocoes: ['raiva'] };
const registros = [
  registro(11, 16, 90, { tipo: 'vivencia' }),
  registro(11, 17, 70, {
    pilares: [{ pilar: 'lazer', parte: 'lazer.descanso' }, familia],
    emocoes: ['calma', 'raiva'],
  }),
  registro(11, 10, 30, daFamilia),
  registro(11, 3, 0, daFamilia),
  registro(10, 20, 90),
];

let recipiente: HTMLElement;
let raiz: Root;

beforeEach(() => {
  jest.useFakeTimers();
  mockReduzido = false;
  recipiente = document.body.appendChild(document.createElement('div'));
  raiz = createRoot(recipiente);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  recipiente.remove();
  jest.useRealTimers();
});

// Um registro guardado ou apagado com a tela aberta: a fonte emite de novo.
let emitir: (recebidos: RegistroCompleto[]) => Promise<void>;
const montar = (lidos: RegistroCompleto[] = registros) => {
  const fonte = {
    observarRegistros: (ouvinte: (recebidos: RegistroCompleto[]) => void) => {
      emitir = (recebidos) => act(async () => ouvinte(recebidos));
      ouvinte(lidos);
      return () => {};
    },
  };
  return act(async () =>
    raiz.render(
      <ProvedorDeTema>
        <TelaEvolucao fonte={fonte} hoje={HOJE} />
      </ProvedorDeTema>,
    ),
  );
};
// Sai da área e entra de novo.
const voltar = async (lidos?: RegistroCompleto[]) => {
  await act(async () => raiz.unmount());
  raiz = createRoot(recipiente);
  await montar(lidos);
};
const avancar = (tempo: number) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(tempo);
  });
const trocarPara = (nome: 'Semana' | 'Mês') =>
  act(async () =>
    document
      .querySelector<HTMLElement>(`[role="radio"][aria-label="${nome}"]`)!
      .click(),
  );
const alternarSoEscolhas = () =>
  act(async () =>
    document.querySelector<HTMLElement>('[role="switch"]')!.click(),
  );

const barras = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>('[data-testid="barra-do-periodo"]'),
  );
// O texto de cada filho do bloco que mostra `texto`. Uma barra seria um filho a
// mais, vazio.
const blocoDe = (texto: string) => {
  const elemento = textosQueMudam().find(
    (candidato) => candidato.textContent === texto,
  )!;
  const titulo = elemento.closest('h3') ?? elemento;
  return Array.from(titulo.parentElement!.children).map(
    (filho) => filho.textContent,
  );
};
// Largura do verde em cada barra: a anterior e a atual.
const divisas = () =>
  barras().map((barra) =>
    Number.parseFloat((barra.firstElementChild as HTMLElement).style.width),
  );
const visual = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[aria-hidden="true"]'))
    .map((elemento) => elemento.textContent)
    .filter(Boolean);
// O que o leitor de tela recebe: tudo o que não está escondido dele.
const lido = () => {
  const copia = recipiente.cloneNode(true) as HTMLElement;
  copia
    .querySelectorAll('[aria-hidden="true"]')
    .forEach((escondido) => escondido.remove());
  return copia.textContent!;
};
const numeros = () =>
  visual().flatMap((texto) => (texto!.match(/\d+/g) ?? []).map(Number));
const textosQueMudam = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>('[data-testid="texto-que-muda"]'),
  );
const opacidades = () =>
  textosQueMudam().map((texto) => Number(texto.style.opacity));

// Destaque, Leve e Pesado anteriores, Leve e Pesado atuais, registros, escolhas.
const semana = [80, 30, 70, 80, 20, 2, 1];
const mes = [48, 90, 10, 48, 52, 4, 3];
const lidoNaSemana = [
  '80% Leve nesta semana',
  'Leve 30%Pesado 70%',
  'Leve 80%Pesado 20%',
  'Registros2',
  'Escolhas1',
];
const lidoNoMes = [
  '48% Leve neste mês',
  'Leve 90%Pesado 10%',
  'Leve 48%Pesado 52%',
  'Registros4',
  'Escolhas3',
];

// Passo a passo até parar, conferindo em cada um o que nunca pode falhar.
async function acompanhar(lidoSempre: string[], tempo = 1300) {
  const passos = [{ numeros: numeros(), divisas: divisas() }];
  for (let passado = 0; passado < tempo; passado += 50) {
    await avancar(50);
    const agora = { numeros: numeros(), divisas: divisas() };
    const [destaque, leveAntes, pesadoAntes, leve, pesado] = agora.numeros;
    expect(leveAntes! + pesadoAntes!).toBe(100);
    expect(leve! + pesado!).toBe(100);
    expect(destaque).toBe(leve);
    expect(leveAntes).toBe(Math.round(agora.divisas[0]!));
    expect(leve).toBe(Math.round(agora.divisas[1]!));
    for (const trecho of lidoSempre) expect(lido()).toContain(trecho);
    passos.push(agora);
  }
  return passos;
}
const percurso = (passos: { numeros: number[] }[], qual: number) =>
  passos.map((passo) => passo.numeros[qual]!);
const emOrdem = (valores: number[]) =>
  [...valores].sort((antes, depois) => antes - depois);

describe('ao entrar na área', () => {
  it('barras e percentuais partem do meio, e o leitor de tela só recebe o final', async () => {
    await montar();
    expect(numeros()).toEqual([50, 50, 50, 50, 50, 0, 0]);
    expect(divisas()).toEqual([50, 50]);
    for (const trecho of lidoNaSemana) expect(lido()).toContain(trecho);
    // Os textos já nascem na tela: só entra com fade o que muda depois.
    expect(new Set(opacidades())).toEqual(new Set([1]));

    const passos = await acompanhar(lidoNaSemana);
    expect(numeros()).toEqual(semana);
    expect(divisas()).toEqual([30, 80]);
    // Contou, sempre na mesma direção.
    expect(new Set(percurso(passos, 3)).size).toBeGreaterThan(5);
    expect(percurso(passos, 3)).toEqual(emOrdem(percurso(passos, 3)));
    expect(document.querySelector('[aria-live], [role="status"]')).toBeNull();
  });

  it('acontece a cada entrada, também com os mesmos valores', async () => {
    await montar();
    await avancar(1300);
    await voltar();
    expect(numeros()).toEqual([50, 50, 50, 50, 50, 0, 0]);
    expect(divisas()).toEqual([50, 50]);
    await acompanhar(lidoNaSemana);
    expect(numeros()).toEqual(semana);
  });

  it('depois de o diário ser apagado com a tela aberta, nenhum número antigo volta', async () => {
    await montar();
    await avancar(1300);
    await emitir([]);
    expect(barras()).toHaveLength(0);
    for (const trecho of ['Leve', 'Pesado', 'Calma', 'Lazer'])
      expect(lido()).not.toContain(trecho);

    await voltar([registro(11, 18, 20), registro(11, 10, 60)]);
    expect(numeros()).toEqual([50, 50, 50, 50, 50, 0, 0]);
    const passos = await acompanhar([
      'Leve 60%Pesado 40%',
      'Leve 20%Pesado 80%',
    ]);
    expect(numeros()).toEqual([20, 60, 40, 20, 80, 1, 1]);
    // Direto do meio aos valores novos: nunca passa por 80 e 30, os antigos.
    expect(percurso(passos, 1)).toEqual(emOrdem(percurso(passos, 1)));
    expect(percurso(passos, 3)).toEqual(emOrdem(percurso(passos, 3)).reverse());
  });
});

describe('ao trocar o período ou o filtro', () => {
  it('números e barras vão juntos do valor antigo ao novo', async () => {
    await montar();
    await avancar(1300);
    await trocarPara('Mês');
    expect(numeros()).toEqual(semana);
    const passos = await acompanhar(lidoNoMes);
    expect(numeros()).toEqual(mes);
    expect(divisas()).toEqual([90, 48]);
    // A anterior anda para o verde e a atual para o vermelho.
    const [antes, atual] = [percurso(passos, 1), percurso(passos, 3)];
    expect(antes).toEqual(emOrdem(antes));
    expect(atual).toEqual(emOrdem(atual).reverse());
    expect(new Set(antes).size).toBeGreaterThan(5);

    await trocarPara('Semana');
    await alternarSoEscolhas();
    await avancar(1300);
    expect(numeros()).toEqual([70, 30, 70, 70, 30, 1, 1]);
  });

  it('só os textos que mudam entram com fade', async () => {
    await montar();
    await avancar(1300);
    const antes = textosQueMudam();
    await trocarPara('Mês');
    const depois = textosQueMudam();
    // Complemento do destaque, comparação, os dois rótulos, emoção e pilar.
    expect(depois).toHaveLength(6);
    expect(depois.filter((texto) => antes.includes(texto))).toEqual([]);
    expect(opacidades().every((opacidade) => opacidade < 1)).toBe(true);
    await avancar(300);
    expect(new Set(opacidades())).toEqual(new Set([1]));

    // Só escolhas no mês: a comparação muda, e o resto dos textos fica.
    await alternarSoEscolhas();
    expect(
      textosQueMudam().filter((texto) => !depois.includes(texto)),
    ).toHaveLength(1);
  });

  it('um registro guardado com a tela aberta leva do valor antigo ao novo', async () => {
    await montar();
    await avancar(1300);
    await emitir([...registros, registro(11, 18, 20)]);
    expect(numeros()).toEqual(semana);
    const passos = await acompanhar([
      '60% Leve nesta semana',
      'Leve 30%Pesado 70%',
      'Leve 60%Pesado 40%',
      'Registros3',
      'Escolhas2',
    ]);
    expect(numeros()).toEqual([60, 30, 70, 60, 40, 3, 2]);
    expect(percurso(passos, 3)).toEqual(emOrdem(percurso(passos, 3)).reverse());
    // A semana anterior não mudou: a barra dela fica parada.
    expect(new Set(percurso(passos, 1))).toEqual(new Set([30]));
  });

  it('sem mudança de valor, nada se move', async () => {
    await montar(registros.slice(1));
    await avancar(1300);
    const antes =
      recipiente.querySelector('[role="region"]')!.parentElement!.outerHTML;
    // Todos são escolhas: o filtro não muda nenhum valor.
    const semOInterruptor = (html: string) =>
      html.replace(/<div[^>]*role="switch".*?Inclui os retornos\./s, '');
    await alternarSoEscolhas();
    for (let vez = 0; vez < 10; vez++) {
      expect(
        semOInterruptor(
          recipiente.querySelector('[role="region"]')!.parentElement!.outerHTML,
        ),
      ).toBe(semOInterruptor(antes));
      await avancar(50);
    }
  });

  it('trocar de novo no meio do caminho segue de onde está, sem salto nem fila', async () => {
    await montar();
    await avancar(1300);
    await trocarPara('Mês');
    await avancar(550);
    const noMeio = { numeros: numeros(), divisas: divisas() };
    expect(noMeio.divisas[1]).toBeGreaterThan(50);
    expect(noMeio.divisas[1]).toBeLessThan(77);
    await trocarPara('Semana');
    expect(numeros()).toEqual(noMeio.numeros);
    expect(divisas()).toEqual(noMeio.divisas);
    const passos = await acompanhar(lidoNaSemana);
    // Volta direto: nunca chega ao valor do mês.
    expect(percurso(passos, 3)).toEqual(emOrdem(percurso(passos, 3)));
    expect(numeros()).toEqual(semana);
  });
});

describe('período sem registros', () => {
  it('sem barra: a frase no atual e "Sem registros" no anterior', async () => {
    // Só a semana anterior e outubro.
    await montar([registro(11, 10, 30), registro(10, 20, 90)]);
    expect(blocoDe('Nenhum registro nesta semana.')).toEqual([
      'Nenhum registro nesta semana.',
    ]);
    await trocarPara('Mês');
    // Ainda não havia valor na tela: parte do meio.
    expect(divisas()).toEqual([50, 50]);
    await avancar(1300);
    expect(divisas()).toEqual([90, 30]);
  });

  it('o anterior perde a barra, e na volta ela sai do último valor', async () => {
    await montar(registros.slice(0, 4));
    await avancar(1300);
    await trocarPara('Mês');
    expect(blocoDe('Mês anterior')).toEqual(['Mês anterior', 'Sem registros']);
    await avancar(1300);
    await trocarPara('Semana');
    expect(divisas()).toEqual([30, 48]);
  });
});

it('com "reduzir movimento", o estado final aparece na hora', async () => {
  mockReduzido = true;
  await montar();
  expect(numeros()).toEqual(semana);
  expect(divisas()).toEqual([30, 80]);
  await trocarPara('Mês');
  expect(numeros()).toEqual(mes);
  expect(new Set(opacidades())).toEqual(new Set([1]));
  expect(divisas()).toEqual([90, 48]);
});
