// Seletor de data do navegador (MD-05). Uma só entrada `type="date"` vive no
// documento enquanto o calendário está montado, fora da ordem de Tab e do
// leitor de tela. Cancelar é não receber `change`. A data nunca vai a log nem
// a URL.
import { useEffect, useRef, type RefObject } from 'react';

type Elemento = { focus?: () => void; getBoundingClientRect?: () => DOMRect };

/** Devolve `abrir(valorInicial)`: chame direto do toque, antes de qualquer `await`. */
export function useSeletorDeData(
  botao: RefObject<unknown>,
  diaMaximo: string,
  aoEscolher: (dia: string) => void,
) {
  const entrada = useRef<HTMLInputElement | null>(null);
  const aoEscolherAtual = useRef(aoEscolher);
  const diaMaximoAtual = useRef(diaMaximo);
  useEffect(() => {
    aoEscolherAtual.current = aoEscolher;
    diaMaximoAtual.current = diaMaximo;
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const nova = document.createElement('input');
    nova.type = 'date';
    nova.tabIndex = -1;
    nova.setAttribute('aria-hidden', 'true');
    // Pelo CSSOM, não pelo atributo style (CSP).
    Object.assign(nova.style, {
      position: 'fixed',
      opacity: '0',
      pointerEvents: 'none',
    });
    // O `max` não barra a digitação: a data futura é ignorada aqui também.
    nova.addEventListener('change', () => {
      const dia = nova.value;
      if (/^\d{4}-\d{2}-\d{2}$/.test(dia) && dia <= diaMaximoAtual.current) {
        aoEscolherAtual.current(dia);
      }
    });
    // Sem `showPicker` o foco fica na entrada invisível: Esc e Tab o devolvem
    // ao botão. Só aqui o foco é mexido, nunca no meio de um ajuste.
    nova.addEventListener('keydown', (evento) => {
      if (evento.key !== 'Escape' && evento.key !== 'Tab') return;
      evento.preventDefault();
      (botao.current as Elemento | null)?.focus?.();
    });
    document.body.appendChild(nova);
    entrada.current = nova;
    return () => {
      nova.remove();
      entrada.current = null;
    };
  }, [botao]);

  return (valorInicial: string) => {
    const atual = entrada.current;
    if (!atual) return;
    const caixa = (botao.current as Elemento | null)?.getBoundingClientRect?.();
    Object.assign(atual.style, {
      left: `${caixa?.left ?? 0}px`,
      top: `${caixa?.top ?? 0}px`,
      width: `${caixa?.width ?? 1}px`,
      height: `${caixa?.height ?? 1}px`,
    });
    atual.max = diaMaximo;
    // Vazio quando não há dia aberto: qualquer escolha gera `change`.
    atual.value = valorInicial;
    try {
      atual.showPicker();
    } catch {
      // Sem `showPicker` ou recusado: foco e clique abrem o seletor nos
      // navegadores que o abrem assim.
      atual.focus();
      atual.click();
    }
  };
}
