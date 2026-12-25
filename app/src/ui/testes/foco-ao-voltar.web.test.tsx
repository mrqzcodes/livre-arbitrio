import { focarTituloDaTela, focarTituloSeFocoPerdido } from '../foco-ao-voltar';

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
