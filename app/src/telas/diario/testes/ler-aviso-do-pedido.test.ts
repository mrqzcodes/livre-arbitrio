import {
  definirAvisoDeApagado,
  lerAvisoDoPedidoApagado,
  limparAvisoDeApagado,
} from '../aviso-de-apagado';

afterEach(() => limparAvisoDeApagado());

describe('lerAvisoDoPedidoApagado', () => {
  it('devolve o aviso do pedido, que continua na tela', () => {
    definirAvisoDeApagado('Pedido de retorno apagado.');
    expect(lerAvisoDoPedidoApagado()).toBe('Pedido de retorno apagado.');
    expect(lerAvisoDoPedidoApagado()).toBe('Pedido de retorno apagado.');
    limparAvisoDeApagado();
    expect(lerAvisoDoPedidoApagado()).toBeNull();
  });

  it('outro aviso, ou nenhum: null', () => {
    expect(lerAvisoDoPedidoApagado()).toBeNull();
    definirAvisoDeApagado('Registro apagado.');
    expect(lerAvisoDoPedidoApagado()).toBeNull();
  });
});
