import {
  desfazerTelaCheia,
  esperandoASaidaPedida,
  pedirTelaCheia,
} from '../tela-cheia';

afterEach(() => {
  delete (document.documentElement as { requestFullscreen?: unknown })
    .requestFullscreen;
  delete (document as { fullscreenElement?: unknown }).fullscreenElement;
  delete (document as { exitFullscreen?: unknown }).exitFullscreen;
});

describe('pedirTelaCheia', () => {
  it('pede a tela cheia ao elemento raiz, uma vez', () => {
    const pedir = jest.fn(async () => {});
    document.documentElement.requestFullscreen = pedir;
    pedirTelaCheia();
    expect(pedir).toHaveBeenCalledTimes(1);
  });

  it('pedido que rejeita não deixa rejeição sem tratamento', async () => {
    const naoTratadas = jest.fn();
    process.on('unhandledRejection', naoTratadas);
    document.documentElement.requestFullscreen = jest.fn(() =>
      Promise.reject(new Error('negada')),
    );
    expect(() => pedirTelaCheia()).not.toThrow();
    await new Promise((resolver) => setTimeout(resolver, 20));
    process.off('unhandledRejection', naoTratadas);
    expect(naoTratadas).not.toHaveBeenCalled();
  });

  it('pedido que lança de forma síncrona é engolido', () => {
    document.documentElement.requestFullscreen = jest.fn(() => {
      throw new Error('proibida');
    });
    expect(() => pedirTelaCheia()).not.toThrow();
  });

  it('sem a API, nada acontece', () => {
    expect(() => pedirTelaCheia()).not.toThrow();
    expect(() => desfazerTelaCheia()).not.toThrow();
  });
});

describe('desfazerTelaCheia', () => {
  beforeEach(() => {
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => document.documentElement,
    });
  });

  // Reaberta logo depois de sair: os avisos da saída e da entrada chegam juntos.
  it('o aviso que chega com a tela cheia já de volta também encerra a espera', () => {
    document.exitFullscreen = async () => {};
    desfazerTelaCheia();
    expect(esperandoASaidaPedida()).toBe(true);
    document.dispatchEvent(new Event('fullscreenchange', { bubbles: true }));
    expect(esperandoASaidaPedida()).toBe(false);
  });

  it('saída recusada pelo navegador: não fica à espera do aviso', async () => {
    document.exitFullscreen = () => Promise.reject(new Error('recusada'));
    desfazerTelaCheia();
    expect(esperandoASaidaPedida()).toBe(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(esperandoASaidaPedida()).toBe(false);
  });

  it('saída que lança de forma síncrona é engolida, e não fica à espera do aviso', () => {
    const sair = jest.fn(() => {
      throw new Error('proibida');
    });
    document.exitFullscreen = sair;
    expect(() => desfazerTelaCheia()).not.toThrow();
    expect(sair).toHaveBeenCalledTimes(1);
    expect(esperandoASaidaPedida()).toBe(false);
  });
});
