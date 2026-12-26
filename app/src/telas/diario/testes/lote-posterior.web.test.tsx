import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { duracao } from '../../../ui/tokens';
import { agruparPorDia } from '../agrupar';
import { guardarPosicaoDaLista } from '../posicao-da-lista';
import { TelaDoDiario } from '../tela-do-diario';
import { avisarRegistroGuardado, esquecerAVolta } from '../volta-ao-diario';
import { muitosRegistros } from './fixtures';
import { abrirJanela, alturaDaLinha, medir } from './janela-de-mentira';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// A lista desenha 12 linhas e, a cada medida, mais um lote, até três janelas de 5
// linhas depois da que se vê. O registro guardado com o relógio do aparelho atrasado
// entra no meio dela, onde a linha ainda não existe (BUG-03).
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {}, navigate: () => {} }),
  Link: ({ children }: { children: unknown }) => children,
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { listarMarcas: async () => [] },
}));
beforeAll(() => abrirJanela({ lista: 'lista-do-diario', linha: 'link' }));

const todosOsRegistros = muitosRegistros(60);
const naOrdemDaLista = agruparPorDia(todosOsRegistros, '2026-11-20');
let recipiente: HTMLElement;
let raiz: Root;
let gravados: RegistroCompleto[];
let ouvinteDaTela: (lidos: RegistroCompleto[]) => void;
const fonte = {
  observarRegistros: (ouvinte: (lidos: RegistroCompleto[]) => void) => {
    ouvinteDaTela = ouvinte;
    ouvinte(gravados);
    return () => {};
  },
};
beforeEach(() => {
  jest.useFakeTimers();
  esquecerAVolta();
  guardarPosicaoDaLista('/meu-diario', 0);
  recipiente = document.body.appendChild(document.createElement('div'));
  raiz = createRoot(recipiente);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  recipiente.remove();
  jest.useRealTimers();
});

const montar = (tela: { vista?: 'calendario'; coberto?: true } = {}) =>
  act(async () =>
    raiz.render(
      <ProvedorDeTema>
        <TelaDoDiario
          vista="lista"
          origem="/meu-diario"
          fonte={fonte}
          hoje={new Date(2026, 10, 20, 12, 0)}
          {...tela}
        />
      </ProvedorDeTema>,
    ),
  );
const lista = () =>
  document.querySelector<HTMLElement>('[data-testid="lista-do-diario"]')!;
const rolar = (linhas: number) =>
  act(async () => {
    lista().scrollTop = linhas * alturaDaLinha;
    lista().dispatchEvent(new Event('scroll'));
    jest.advanceTimersByTime(200);
  });
const registroNa = (posicao: number) => naOrdemDaLista[posicao]!.dados.registro;
const naPagina = (posicao: number) =>
  lista().textContent!.includes(`${registroNa(posicao).texto}Descanso`);
// A primeira volta só entrega as medidas; a segunda desenha com elas.
const desenharLotes = async () => {
  await medir();
  await medir();
};
const passar = (tempo: number) =>
  act(async () => jest.advanceTimersByTime(tempo));
const chegando = () =>
  document.querySelectorAll('[data-testid="registro-que-chega"]').length;

// O diário sem o registro que fica nessa posição da lista.
const abrirSem = (posicao: number) => {
  const { id } = registroNa(posicao);
  gravados = todosOsRegistros.filter(({ registro }) => registro.id !== id);
  return montar();
};
// Guarda esse registro na folha e volta ao mesmo diário.
async function guardar(posicao: number) {
  await montar({ coberto: true });
  await act(async () => ouvinteDaTela(todosOsRegistros));
  avisarRegistroGuardado(registroNa(posicao).id);
  await montar();
}
// Na volta, a linha dele ainda não existe.
async function guardarEVoltar(posicao: number) {
  await abrirSem(posicao);
  await guardar(posicao);
  expect(naPagina(posicao)).toBe(false);
}

it('a linha que sai da página ao rolar e volta não chega de novo', async () => {
  await abrirSem(37);
  await desenharLotes();
  await rolar(20);
  await desenharLotes();
  await guardar(37);
  await desenharLotes();
  expect(chegando()).toBe(1);
  // Menos de uma janela: só a chegada já feita impede outra.
  await rolar(15);
  await desenharLotes();
  expect(naPagina(37)).toBe(false);
  await rolar(20);
  await desenharLotes();
  expect(naPagina(37)).toBe(true);
  expect(chegando()).toBe(0);
});

it('a linha que só nasce num lote posterior chega com o movimento, e não de novo na volta do Calendário', async () => {
  await guardarEVoltar(14);
  await desenharLotes();
  expect(naPagina(14)).toBe(true);
  expect(chegando()).toBe(1);
  await montar({ vista: 'calendario' });
  await passar(duracao.vista + 100);
  expect(naPagina(14)).toBe(false);
  await montar();
  await passar(duracao.vista + 100);
  await desenharLotes();
  expect(naPagina(14)).toBe(true);
  expect(chegando()).toBe(0);
});

it('menos de uma janela de rolagem não tira a chegada: o navegador também ajusta a rolagem', async () => {
  await guardarEVoltar(22);
  await desenharLotes();
  expect(naPagina(22)).toBe(false);
  await rolar(4);
  await desenharLotes();
  expect(naPagina(22)).toBe(true);
  expect(chegando()).toBe(1);
});

describe('nasce no lugar, sem movimento, se antes disso a pessoa', () => {
  it('rolou mais de uma janela', async () => {
    await guardarEVoltar(22);
    await desenharLotes();
    expect(naPagina(22)).toBe(false);
    await rolar(6);
    await desenharLotes();
    expect(naPagina(22)).toBe(true);
    expect(chegando()).toBe(0);
  });

  it.each([{ coberto: true }, { vista: 'calendario' }] as const)(
    'saiu da lista (%o)',
    async (tela) => {
      await guardarEVoltar(14);
      await montar(tela);
      await montar();
      await desenharLotes();
      expect(naPagina(14)).toBe(true);
      expect(chegando()).toBe(0);
    },
  );
});
