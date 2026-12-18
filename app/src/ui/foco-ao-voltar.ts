// Depois do modo vitrine o menu volta ao DOM e o foco estaria perdido: vai ao
// título (h1) da tela, ou à área principal se ela não tiver.
export function focarTituloDaTela() {
  if (typeof document === 'undefined') return;
  const alvo =
    document.querySelector<HTMLElement>('h1') ??
    document.querySelector<HTMLElement>('[role="main"]');
  if (!alvo) return;
  alvo.setAttribute('tabindex', '-1');
  alvo.style.outline = 'none';
  alvo.focus({ preventScroll: true });
}

// 60 quadros, cerca de 1 s a 60 Hz. O requestAnimationFrame pausa com a aba em
// segundo plano: o tempo real pode passar disso, e a espera retoma na volta.
const quadrosMaximosDeEspera = 60;

// Ao mudar de tela, se o foco se perdeu (caiu no body), ele vai ao título da
// tela de destino. A tela pode carregar depois: espera até ~1 s pelo h1 e, se
// outro elemento (como o aviso de resultado) tomar o foco, não mexe. Devolve
// o cancelamento.
export function focarTituloSeFocoPerdido(): () => void {
  if (typeof document === 'undefined') return () => undefined;
  let tentativa = 0;
  let quadro = 0;
  const passo = () => {
    const ativo = document.activeElement;
    if (ativo && ativo !== document.body) return;
    tentativa += 1;
    if (document.querySelector('h1') || tentativa >= quadrosMaximosDeEspera) {
      focarTituloDaTela();
      return;
    }
    quadro = requestAnimationFrame(passo);
  };
  quadro = requestAnimationFrame(passo);
  return () => cancelAnimationFrame(quadro);
}
