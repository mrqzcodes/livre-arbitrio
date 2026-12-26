import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  devolverFocoAQuemAbriu,
  focarTituloDaTela,
  focarTituloSeFocoPerdido,
  guardarQuemAbriu,
  useFocoDeQuemSome,
} from '../foco-ao-voltar';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('focarTituloDaTela', () => {
  it('foca o h1 da tela', () => {
    document.body.innerHTML =
      '<main role="main"><h1>Meu diário</h1><button>x</button></main>';
    focarTituloDaTela();
    expect(document.activeElement?.tagName).toBe('H1');
  });

  it('sem h1, foca a área principal', () => {
    document.body.innerHTML = '<div role="main"><button>x</button></div>';
    focarTituloDaTela();
    expect(document.activeElement?.getAttribute('role')).toBe('main');
  });

  it('sem nenhum dos dois, não faz nada', () => {
    document.body.innerHTML = '<p>x</p>';
    expect(() => focarTituloDaTela()).not.toThrow();
  });
});

describe('focarTituloSeFocoPerdido', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('com o foco no body, espera o h1 aparecer e o foca', () => {
    document.body.innerHTML = '<main role="main"></main>';
    focarTituloSeFocoPerdido();
    jest.advanceTimersByTime(100);
    expect(document.activeElement).toBe(document.body);
    document.body.innerHTML = '<main role="main"><h1>Meu diário</h1></main>';
    jest.advanceTimersByTime(100);
    expect(document.activeElement?.tagName).toBe('H1');
  });

  it('se outro elemento já tem o foco (o aviso), não mexe', () => {
    document.body.innerHTML =
      '<main role="main"><h1>Escolhas</h1><p id="aviso" tabindex="-1">Apagado</p></main>';
    document.getElementById('aviso')?.focus();
    focarTituloSeFocoPerdido();
    jest.advanceTimersByTime(100);
    expect(document.activeElement?.id).toBe('aviso');
  });

  it('com o título de uma parte da tela, espera por ele; se não vier, vai ao h1', () => {
    document.body.innerHTML = '<main role="main"><h1>Meu diário</h1></main>';
    focarTituloSeFocoPerdido('#ao-lado');
    jest.advanceTimersByTime(100);
    expect(document.activeElement).toBe(document.body);
    document
      .querySelector('main')!
      .insertAdjacentHTML('beforeend', '<h2 id="ao-lado">Escolha</h2>');
    jest.advanceTimersByTime(100);
    expect(document.activeElement?.id).toBe('ao-lado');

    document.body.innerHTML = '<main role="main"><h1>Meu diário</h1></main>';
    focarTituloSeFocoPerdido('#ao-lado');
    jest.advanceTimersByTime(2000);
    expect(document.activeElement?.tagName).toBe('H1');
  });

  it('sem h1 depois de ~1 s, foca a área principal', () => {
    document.body.innerHTML = '<main role="main"></main>';
    focarTituloSeFocoPerdido();
    jest.advanceTimersByTime(2000);
    expect(document.activeElement?.getAttribute('role')).toBe('main');
  });

  it('sem h1, antes do limite, o foco não vai ao main', () => {
    document.body.innerHTML = '<main role="main"></main>';
    focarTituloSeFocoPerdido();
    jest.advanceTimersByTime(500);
    expect(document.activeElement).toBe(document.body);
  });

  it('a pessoa foca um elemento durante a espera: o h1 não rouba o foco', () => {
    document.body.innerHTML =
      '<main role="main"><button id="b">b</button></main>';
    focarTituloSeFocoPerdido();
    jest.advanceTimersByTime(50);
    document.getElementById('b')?.focus();
    document.body.innerHTML =
      '<main role="main"><h1>x</h1><button id="b">b</button></main>';
    document.getElementById('b')?.focus();
    jest.advanceTimersByTime(100);
    expect(document.activeElement?.id).toBe('b');
  });

  it('o aviso toma o foco depois da chamada: o h1 não rouba o foco', () => {
    document.body.innerHTML = '<main role="main"></main>';
    focarTituloSeFocoPerdido();
    jest.advanceTimersByTime(50);
    document.body.innerHTML =
      '<main role="main"><h1>x</h1><p id="aviso" tabindex="-1">ok</p></main>';
    document.getElementById('aviso')?.focus();
    jest.advanceTimersByTime(100);
    expect(document.activeElement?.id).toBe('aviso');
  });

  it('com o foco na tela que está saindo, a tela nova recebe o foco no título', () => {
    document.body.innerHTML =
      '<main role="main" inert><h1>Mais</h1><a href="/pilares" id="item">Pilares</a></main><main role="main"><h1 id="novo">Pilares</h1></main>';
    document.getElementById('item')?.focus();
    focarTituloSeFocoPerdido();
    jest.advanceTimersByTime(100);
    expect(document.activeElement?.id).toBe('novo');
  });

  it('com o foco na barra inferior, a área nova recebe o foco no título', () => {
    document.body.innerHTML =
      '<div role="main"></div><div role="navigation" aria-label="Áreas"><a href="/evolucao" id="item">Evolução</a></div>';
    document.getElementById('item')?.focus();
    focarTituloSeFocoPerdido();
    jest.advanceTimersByTime(100);
    expect(document.activeElement?.id).toBe('item');
    document
      .querySelector('[role="main"]')!
      .insertAdjacentHTML('afterbegin', '<h1>Evolução</h1>');
    jest.advanceTimersByTime(100);
    expect(document.activeElement?.tagName).toBe('H1');
  });

  it('o h1 da tela que sai, inerte durante a troca, não recebe o foco', () => {
    document.body.innerHTML =
      '<div role="main"><div inert><h1 id="antigo">Meu diário</h1></div><h1 id="novo">Evolução</h1></div>';
    focarTituloSeFocoPerdido();
    jest.advanceTimersByTime(100);
    expect(document.activeElement?.id).toBe('novo');
  });

  it('o cancelamento impede o foco', () => {
    document.body.innerHTML = '<main role="main"><h1>x</h1></main>';
    focarTituloSeFocoPerdido()();
    jest.advanceTimersByTime(100);
    expect(document.activeElement).toBe(document.body);
  });
});

describe('useFocoDeQuemSome', () => {
  const Guarda = () => {
    useFocoDeQuemSome();
    return null;
  };
  let raiz: Root;
  beforeEach(async () => {
    jest.useFakeTimers();
    raiz = createRoot(document.createElement('div'));
    await act(async () => raiz.render(<Guarda />));
    document.body.innerHTML = `
      <main role="main">
        <h1>Meu diário</h1>
        <button id="pedido">Responder</button>
        <button id="outro">Novo registro</button>
        <section role="region" aria-labelledby="ao-lado">
          <h2 id="ao-lado">Escolha</h2>
          <button id="acao">Responder antes do prazo</button>
        </section>
      </main>`;
  });
  afterEach(async () => {
    await act(async () => raiz.unmount());
    jest.useRealTimers();
  });
  const elemento = (id: string) => document.getElementById(id)!;
  // A observação da página é uma microtarefa; a espera pelo título, um quadro.
  const passar = async () => {
    await Promise.resolve();
    jest.advanceTimersByTime(100);
  };

  it('o controle com o foco some: o foco vai ao título da tela, sem rolar a página', async () => {
    const focar = jest.spyOn(HTMLElement.prototype, 'focus');
    elemento('pedido').focus();
    elemento('pedido').remove();
    expect(document.activeElement).toBe(document.body);
    await passar();
    expect(document.activeElement?.tagName).toBe('H1');
    expect(focar).toHaveBeenLastCalledWith({ preventScroll: true });
    focar.mockRestore();
  });

  it('dentro de uma região com título, vai ao dela, já antes do próximo quadro', async () => {
    elemento('acao').focus();
    elemento('acao').remove();
    await Promise.resolve();
    expect(document.activeElement?.id).toBe('ao-lado');
  });

  it('outro controle recebe o foco antes do próximo quadro, como quem abriu um diálogo que fecha: fica nele', async () => {
    elemento('pedido').focus();
    guardarQuemAbriu();
    elemento('outro').focus();
    elemento('outro').remove();
    await Promise.resolve();
    // Se o título já tivesse o foco, ele não voltaria a quem abriu.
    devolverFocoAQuemAbriu();
    await passar();
    expect(document.activeElement?.id).toBe('pedido');
  });

  it('a região some junto: vai ao título da tela', async () => {
    elemento('acao').focus();
    document.querySelector('section')!.remove();
    await passar();
    expect(document.activeElement?.tagName).toBe('H1');
  });

  it('a tela inteira troca: o foco é de quem a trocou, que pode querer outro título', async () => {
    elemento('pedido').focus();
    document.querySelector('main')!.outerHTML =
      '<main role="main"><h1>Evolução</h1></main>';
    await passar();
    expect(document.activeElement).toBe(document.body);
  });

  it('o navegador avisa do foco perdido enquanto tira o controle: o título o recebe do mesmo jeito', async () => {
    // O Chromium manda `focusout` com o controle ainda na página; o jsdom, não.
    elemento('pedido').focus();
    elemento('pedido').blur();
    elemento('pedido').remove();
    await passar();
    expect(document.activeElement?.tagName).toBe('H1');
  });

  it('some um controle que não tem o foco: nada muda', async () => {
    elemento('outro').focus();
    elemento('pedido').remove();
    await passar();
    expect(document.activeElement?.id).toBe('outro');
  });

  it('a pessoa já tinha tirado o foco do controle: nada muda', async () => {
    elemento('pedido').focus();
    elemento('pedido').blur();
    await passar();
    elemento('pedido').remove();
    await passar();
    expect(document.activeElement).toBe(document.body);
  });

  it('quem abriu a folha recebe o foco de volta e some logo depois: vai ao título', async () => {
    elemento('pedido').focus();
    guardarQuemAbriu();
    elemento('pedido').blur();
    devolverFocoAQuemAbriu();
    expect(document.activeElement?.id).toBe('pedido');
    elemento('pedido').remove();
    await passar();
    expect(document.activeElement?.tagName).toBe('H1');
  });
});
