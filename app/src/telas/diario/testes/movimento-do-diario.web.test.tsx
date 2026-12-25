import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { esquecerAbertura } from '../abertura';
import { TelaDoDiario } from '../tela-do-diario';
import { registroEm } from './fixtures';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// Duração, curva e distância são conferidas no navegador, em
// app/e2e/diario.spec.mjs. Aqui, o que está na tela em cada momento.
let mockReduzido = false;
jest.mock('../../../ui/movimento', () => ({
  ...jest.requireActual('../../../ui/movimento'),
  useMovimentoReduzido: () => mockReduzido,
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {}, navigate: () => {} }),
  Link: ({ children }: { children: unknown }) => children,
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { listarMarcas: async () => [] },
}));

const HOJE = new Date(2026, 10, 20, 12, 0);
const registros = Array.from({ length: 9 }, (_vazio, indice) =>
  registroEm(2026, 11, 20 - indice, 9, 0, { peso_final: 62 }),
);
const fonte = {
  observarRegistros: (ouvinte: (lidos: RegistroCompleto[]) => void) => {
    ouvinte(registros);
    return () => {};
  },
};

let recipiente: HTMLElement;
let raiz: Root;

beforeEach(() => {
  mockReduzido = false;
  esquecerAbertura();
  recipiente = document.body.appendChild(document.createElement('div'));
  raiz = createRoot(recipiente);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  recipiente.remove();
});

const montar = (vista: 'lista' | 'calendario' = 'lista') =>
  act(async () =>
    raiz.render(
      <ProvedorDeTema>
        <TelaDoDiario
          vista={vista}
          origem="/meu-diario"
          fonte={fonte}
          hoje={HOJE}
        />
      </ProvedorDeTema>,
    ),
  );
const todos = (id: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`));
const porId = (id: string) => todos(id)[0];
// Espera o resultado, não um tempo fixo: a máquina de teste pode estar lenta.
const esperarAte = async (pronto: () => boolean) => {
  for (let vez = 0; vez < 200 && !pronto(); vez++)
    await act(async () => {
      await new Promise((seguir) => setTimeout(seguir, 20));
    });
  expect(pronto()).toBe(true);
};
// O que esteve na tela, mudança a mudança: numa máquina lenta, um movimento curto
// pode acabar antes de o teste olhar.
const gravarMudancas = <Lido,>(ler: () => Lido) => {
  const lidos: Lido[] = [];
  new MutationObserver(() => lidos.push(ler())).observe(recipiente, {
    subtree: true,
    childList: true,
    attributes: true,
  });
  return lidos;
};
const medidas = () =>
  Array.from(
    porId('baterias-do-topo')!.querySelectorAll<HTMLElement>('[role="img"]'),
  );
const lidas = () =>
  medidas().map((medida) => medida.getAttribute('aria-label'));
const vistas = () => medidas().map((medida) => medida.textContent);
const opacidades = () =>
  todos('registro-que-sobe').map((registro) => Number(registro.style.opacity));

describe('ao abrir o diário', () => {
  it('as baterias contam do zero, e o leitor de tela só recebe o valor final', async () => {
    await montar();
    expect(vistas()).toEqual(['0%Leve', '0%Pesado']);
    expect(lidas()).toEqual(['Leve 62%', 'Pesado 38%']);
    const passos = new Set<string>();
    await esperarAte(() => {
      passos.add(vistas()[0]!);
      expect(lidas()).toEqual(['Leve 62%', 'Pesado 38%']);
      return vistas()[0] === '62%Leve' && vistas()[1] === '38%Pesado';
    });
    // Contou: passou por valores entre o zero e o final.
    expect(passos.size).toBeGreaterThan(2);
    // Nada na tela avisa a contagem ao leitor.
    expect(porId('baterias-do-topo')!.closest('[aria-live]')).toBeNull();
    expect(
      porId('baterias-do-topo')!.querySelector('[aria-live], [role="status"]'),
    ).toBeNull();
  });

  it('só os registros da primeira tela sobem', async () => {
    await montar();
    // O primeiro já pode ter saído do lugar; o último ainda espera a vez.
    expect(opacidades()).toHaveLength(7);
    expect(opacidades()[0]).toBeLessThan(1);
    expect(opacidades()[6]).toBe(0);
    expect(document.querySelectorAll('[role="link"]')).toHaveLength(9);
    await esperarAte(() => opacidades().every((opacidade) => opacidade === 1));
    // Paradas, as linhas ficam sem transform.
    for (const registro of todos('registro-que-sobe'))
      expect(registro.style.transform).toBe('');
  });

  it('acontece uma vez: ao voltar ao diário, tudo já está no lugar', async () => {
    await montar();
    await act(async () => raiz.unmount());
    raiz = createRoot(recipiente);
    await montar();
    expect(vistas()).toEqual(['62%Leve', '38%Pesado']);
    expect(opacidades()).toEqual([1, 1, 1, 1, 1, 1, 1]);
  });

  it('com "reduzir movimento", o estado final aparece na hora', async () => {
    mockReduzido = true;
    await montar();
    expect(vistas()).toEqual(['62%Leve', '38%Pesado']);
    expect(opacidades()).toEqual([1, 1, 1, 1, 1, 1, 1]);
    // O líquido parado no nível, sem nada que o desloque.
    expect(porId('enchimento')).toBeUndefined();
    expect(todos('liquido').map((liquido) => liquido.style.height)).toEqual(
      expect.arrayContaining(['62%', '38%']),
    );
  });
});

// Só as dos dias: a da legenda não se move.
const marcas = () =>
  todos('marca-do-dia')
    .filter((marca) => marca.closest('[role="button"]'))
    .map((marca) => marca.style.transform);

describe('entre Lista e Calendário', () => {
  it('a vista antiga sai inerte, o topo fica e as marcas se abrem uma a uma', async () => {
    await montar('lista');
    const topo = porId('baterias-do-topo');
    const momentos = gravarMudancas(() => ({
      inerte: porId('vista-saindo')?.hasAttribute('inert'),
      oculta: porId('vista-saindo')?.getAttribute('aria-hidden'),
      marcas: marcas(),
    }));
    await montar('calendario');
    expect(porId('vista')?.contains(porId('pagina-do-calendario')!)).toBe(true);
    expect(porId('baterias-do-topo')).toBe(topo);
    await esperarAte(
      () =>
        !porId('vista-saindo') &&
        marcas().every((marca) => marca === 'scaleX(1)'),
    );
    const comAntiga = momentos.filter(({ inerte }) => inerte !== undefined);
    expect(comAntiga.length).toBeGreaterThan(0);
    expect(
      comAntiga.every(({ inerte, oculta }) => inerte && oculta === 'true'),
    ).toBe(true);
    // Todas fechadas e, em sequência, a primeira aberta com a última ainda fechada.
    const momentoDasMarcas = momentos.map((momento) => momento.marcas);
    expect(momentoDasMarcas).toContainEqual(Array(9).fill('scaleX(0)'));
    expect(
      momentoDasMarcas.some(
        ([primeira, ...outras]) =>
          primeira !== 'scaleX(0)' && outras[7] === 'scaleX(0)',
      ),
    ).toBe(true);
  });

  it('com "reduzir movimento", troca na hora e com as marcas abertas', async () => {
    mockReduzido = true;
    await montar('lista');
    await montar('calendario');
    expect(porId('vista-saindo')).toBeUndefined();
    expect(porId('pagina-do-calendario')).toBeDefined();
    expect(marcas()).toEqual(Array(9).fill('scaleX(1)'));
  });

  it('quem chega direto no Calendário encontra as marcas abertas', async () => {
    await montar('calendario');
    expect(marcas()).toEqual(Array(9).fill('scaleX(1)'));
  });
});

describe('ao escolher um dia no Calendário', () => {
  const escolher = (numero: number) =>
    act(async () =>
      document
        .querySelector<HTMLElement>(`[aria-label^="${numero} de novembro"]`)!
        .click(),
    );
  // Antes da primeira escolha os registros já nascem no lugar, sem a camada.
  const opacidade = () => Number(porId('registros-do-dia')?.style.opacity ?? 1);

  const menorOpacidadeAoEscolher = async (numero: number) => {
    const opacidadesGravadas = gravarMudancas(opacidade);
    await escolher(numero);
    await esperarAte(() => opacidade() === 1);
    return Math.min(...opacidadesGravadas);
  };

  it('os registros dele aparecem aos poucos, e só então', async () => {
    await montar('calendario');
    expect(opacidade()).toBe(1);
    expect(await menorOpacidadeAoEscolher(18)).toBeLessThan(1);
    // De novo a cada dia escolhido, e não só no primeiro.
    expect(await menorOpacidadeAoEscolher(17)).toBeLessThan(1);
  });

  it('com "reduzir movimento", aparecem na hora', async () => {
    mockReduzido = true;
    await montar('calendario');
    await escolher(18);
    expect(opacidade()).toBe(1);
  });
});
