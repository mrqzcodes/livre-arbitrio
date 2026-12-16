// Seletor de data do navegador (MD-05). A entrada é criada a cada toque e sai
// do documento ao terminar: não vira segunda parada de Tab nem texto para o
// leitor de tela. A data escolhida nunca vai a log nem a URL.
// Chame direto do toque, antes de qualquer `await`, para o navegador aceitar.

type Terminar = (dia: string | null) => void;
let terminarAnterior: Terminar | null = null;

/** Dia "AAAA-MM-DD" escolhido, ou null se cancelou, escolheu data futura ou não há seletor. */
export function escolherData(
  ancora: Element | null,
  diaInicial: string,
  diaMaximo: string,
): Promise<string | null> {
  if (typeof document === 'undefined') return Promise.resolve(null);
  terminarAnterior?.(null);
  return new Promise((resolver) => {
    const entrada = document.createElement('input');
    entrada.type = 'date';
    entrada.max = diaMaximo;
    entrada.value = diaInicial;
    entrada.tabIndex = -1;
    entrada.setAttribute('aria-hidden', 'true');
    // Pelo CSSOM, não pelo atributo style (CSP). Fica sobre o botão para o
    // seletor abrir ao lado dele.
    const caixa = ancora?.getBoundingClientRect();
    Object.assign(entrada.style, {
      position: 'fixed',
      left: `${caixa?.left ?? 0}px`,
      top: `${caixa?.top ?? 0}px`,
      width: `${caixa?.width ?? 1}px`,
      height: `${caixa?.height ?? 1}px`,
      opacity: '0',
      pointerEvents: 'none',
    });
    const terminar: Terminar = (dia) => {
      if (terminarAnterior === terminar) terminarAnterior = null;
      entrada.remove();
      // O `max` não barra a digitação: a data futura é ignorada aqui também.
      const valida =
        dia !== null && /^\d{4}-\d{2}-\d{2}$/.test(dia) && dia <= diaMaximo;
      resolver(valida ? dia : null);
    };
    terminarAnterior = terminar;
    entrada.addEventListener('change', () => terminar(entrada.value || null));
    entrada.addEventListener('cancel', () => terminar(null));
    // Na página, para o Firefox e o Safari aceitarem o clique.
    document.body.appendChild(entrada);
    try {
      entrada.showPicker();
    } catch {
      // Sem `showPicker` ou recusado: o foco e o clique abrem o seletor nos
      // navegadores que o abrem assim.
      entrada.focus();
      entrada.click();
    }
  });
}
