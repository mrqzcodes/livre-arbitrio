import { act } from 'react';

// O jsdom não tem layout, e sem medidas a lista virtualizada só desenha as primeiras
// linhas. Medidas de mentira: uma janela de 5 linhas, todas da mesma altura. Pede
// relógio falso.
export const alturaDaLinha = 100;
export const alturaDaJanela = 5 * alturaDaLinha;
const observados = new Map<Element, () => void>();

export function abrirJanela({
  lista,
  linha,
}: {
  lista: string;
  linha: string;
}) {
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
    if (dataset.testid === lista) return alturaDaJanela;
    if (elemento.getAttribute('role') === linha) return alturaDaLinha;
    return estilo.height
      ? parseFloat(estilo.height)
      : somar(Array.from(elemento.children));
  };
  const somar = (elementos: Element[]) =>
    elementos.reduce((total, elemento) => total + alturaDe(elemento), 0);
  const medidas: Record<string, (elemento: HTMLElement) => unknown> = {
    offsetHeight: alturaDe,
    scrollHeight: (elemento) => somar(Array.from(elemento.children)),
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
}

/** Entrega as medidas de agora à lista e deixa passar o tempo de um lote. */
export const medir = () =>
  act(async () => {
    observados.forEach((avisar) => avisar());
    jest.advanceTimersByTime(200);
  });
