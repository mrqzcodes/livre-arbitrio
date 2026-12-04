// jsdom não implementa :focus-visible. Este espião imita o navegador: o foco
// é visível só se a última entrada do usuário foi o teclado.
//
// Simplificações em relação aos navegadores reais:
// - qualquer keydown conta como teclado, inclusive tecla modificadora
//   (Shift, Ctrl) sozinha;
// - foco programático (element.focus()) usa a última entrada: depois de um
//   clique não é visível; depois de Tab, é;
// - input e textarea sempre têm foco visível, também após clique ou toque
//   (decisão do Eli, como o navegador real);
// - sem nenhuma entrada ainda, conta como teclado.
export function simularFocoVisivel() {
  let teclado = true;
  const porTeclado = () => (teclado = true);
  const porPonteiro = () => (teclado = false);
  document.addEventListener('keydown', porTeclado, true);
  document.addEventListener('pointerdown', porPonteiro, true);
  document.addEventListener('mousedown', porPonteiro, true);
  const original = Element.prototype.matches;
  const espiao = jest
    .spyOn(Element.prototype, 'matches')
    .mockImplementation(function (this: Element, seletor: string) {
      if (seletor !== ':focus-visible') return original.call(this, seletor);
      // Campo de texto sempre mostra o foco, como o navegador faz.
      return teclado || this.matches('input, textarea');
    } as never);
  return () => {
    espiao.mockRestore();
    document.removeEventListener('keydown', porTeclado, true);
    document.removeEventListener('pointerdown', porPonteiro, true);
    document.removeEventListener('mousedown', porPonteiro, true);
  };
}
