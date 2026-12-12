import {
  consumirAvisoDeApagado,
  definirAvisoDeApagado,
  limparAvisoDeApagado,
} from '../aviso-de-apagado';

afterEach(() => limparAvisoDeApagado());

describe('consumirAvisoDeApagado', () => {
  it('devolve o aviso esperado e limpa o painel global', () => {
    definirAvisoDeApagado('Pedido de retorno apagado.');
    expect(consumirAvisoDeApagado('Pedido de retorno apagado.')).toBe(
      'Pedido de retorno apagado.',
    );
    // Já consumido: outra tela não o encontra.
    expect(consumirAvisoDeApagado('Pedido de retorno apagado.')).toBeNull();
  });

  it('outro aviso fica no painel, para a lista mostrar', () => {
    definirAvisoDeApagado('Registro apagado.');
    expect(consumirAvisoDeApagado('Pedido de retorno apagado.')).toBeNull();
    expect(consumirAvisoDeApagado('Registro apagado.')).toBe(
      'Registro apagado.',
    );
  });

  it('sem aviso, devolve null', () => {
    expect(consumirAvisoDeApagado('Pedido de retorno apagado.')).toBeNull();
  });
});
