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
