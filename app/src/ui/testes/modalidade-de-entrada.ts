// jsdom não implementa :focus-visible. Este espião imita o navegador: o foco
// é visível só se a última entrada do usuário foi o teclado.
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
      return seletor === ':focus-visible'
        ? teclado
        : original.call(this, seletor);
    } as never);
  return () => {
    espiao.mockRestore();
    document.removeEventListener('keydown', porTeclado, true);
    document.removeEventListener('pointerdown', porPonteiro, true);
    document.removeEventListener('mousedown', porPonteiro, true);
  };
}
