import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { FlatList, Pressable, Text } from 'react-native';
import { useVoltaAPosicao } from '../posicao-da-lista';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// Segurar Tab numa lista de verdade está em app/e2e/lista-e-registro.spec.mjs.
// Aqui, com medidas de mentira (o jsdom não tem layout): uma janela de 5 linhas.
const alturaDaLinha = 100;
const alturaDaJanela = 5 * alturaDaLinha;
const quantas = 200;
const observados = new Map<Element, () => void>();

beforeAll(() => {
  window.ResizeObserver = class {
    constructor(private readonly avisar: ResizeObserverCallback) {}
    observe(alvo: Element) {
      const entradas = [{ target: alvo }] as unknown as ResizeObserverEntry[];
      observados.set(alvo, () => this.avisar(entradas, this));
    }
    unobserve(alvo: Element) {
      observados.delete(alvo);
    }
    disconnect() {}
  };
  // Empilha os elementos: a linha e o espaço das que faltam têm altura própria.
  const alturaDe = (elemento: Element): number => {
    const { dataset, style: estilo } = elemento as HTMLElement;
    if (dataset.testid === 'lista') return alturaDaJanela;
    if (elemento.getAttribute('role') === 'button') return alturaDaLinha;
    return estilo.height
      ? parseFloat(estilo.height)
      : somar(Array.from(elemento.children));
  };
  const somar = (elementos: Element[]) =>
    elementos.reduce((total, elemento) => total + alturaDe(elemento), 0);
  const medidas: Record<string, (elemento: HTMLElement) => unknown> = {
    offsetHeight: alturaDe,
    offsetTop: (elemento) => {
      const irmaos = Array.from(elemento.parentElement?.children ?? []);
      return somar(irmaos.slice(0, irmaos.indexOf(elemento)));
    },
    offsetParent: (elemento) => elemento.parentElement,
  };
  for (const [medida, calcular] of Object.entries(medidas))
    Object.defineProperty(HTMLElement.prototype, medida, {
      configurable: true,
      get(this: HTMLElement) {
        return calcular(this);
      },
    });
});
const medir = () =>
  act(async () => {
    observados.forEach((avisar) => avisar());
    jest.advanceTimersByTime(200);
  });

function Lista() {
  const { daLista } = useVoltaAPosicao({
    rota: null,
    pronto: true,
    quantosItens: quantas,
    alturaMinimaDaLinha: alturaDaLinha,
  });
  return (
    <FlatList
      {...daLista}
      testID="lista"
      data={Array.from({ length: quantas }, (_vazio, ordem) => `${ordem}`)}
      keyExtractor={(numero) => numero}
      renderItem={({ item: numero }) => (
        <Pressable role="button">
          <Text>{numero}</Text>
        </Pressable>
      )}
    />
  );
}

let recipiente: HTMLElement;
let raiz: Root;
beforeEach(() => {
  jest.useFakeTimers();
  recipiente = document.body.appendChild(document.createElement('div'));
  raiz = createRoot(recipiente);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  recipiente.remove();
  jest.useRealTimers();
});

const linhas = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="button"]'));

it('o Tab sempre tem uma linha seguinte, até o fim, sem desenhar a lista toda', async () => {
  await act(async () => raiz.render(<Lista />));
  await medir();
  await medir();
  const ultima = () => linhas().at(-1)!;
  // Só o foco anda, sem rolagem nem tempo: é o pior caso de quem segura Tab.
  while (ultima().textContent !== `${quantas - 1}`) {
    const antes = Number(ultima().textContent);
    act(() => ultima().focus());
    expect(Number(ultima().textContent)).toBeGreaterThan(antes);
    expect(linhas().length).toBeLessThan(50);
  }
  // Na volta também há uma linha anterior.
  const indiceDaFocada = linhas().indexOf(
    document.activeElement as HTMLElement,
  );
  const numeroDaFocada = Number(document.activeElement!.textContent);
  expect(linhas()[indiceDaFocada - 1]!.textContent).toBe(
    `${numeroDaFocada - 1}`,
  );
});
