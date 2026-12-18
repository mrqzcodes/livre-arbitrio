import { focarTituloDaTela } from '../foco-ao-voltar';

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
