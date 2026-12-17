import { calcularDisposicao, escalaMinima } from '../disposicao';

const livre = (largura: number, altura: number) => ({ largura, altura });
const emLinha = { largura: 300, altura: 200 };
const emColuna = { largura: 150, altura: 450 };

describe('calcularDisposicao', () => {
  it('sem medida, escala 1 lado a lado', () => {
    expect(calcularDisposicao(null, emLinha, emColuna)).toEqual({
      empilhado: false,
      escala: 1,
    });
    expect(calcularDisposicao(livre(900, 600), null, null)).toEqual({
      empilhado: false,
      escala: 1,
    });
  });

  it('natural com tamanho zero: escala 1', () => {
    expect(
      calcularDisposicao(livre(900, 600), { largura: 0, altura: 0 }, null),
    ).toEqual({ empilhado: false, escala: 1 });
  });

  it('limitada pela largura', () => {
    expect(calcularDisposicao(livre(600, 2000), emLinha, emColuna)).toEqual({
      empilhado: false,
      escala: 2,
    });
  });

  it('limitada pela altura', () => {
    expect(calcularDisposicao(livre(2000, 400), emLinha, emColuna)).toEqual({
      empilhado: false,
      escala: 2,
    });
  });

  it('abaixo do piso, empilha e a escala não passa de 1', () => {
    const resultado = calcularDisposicao(livre(200, 900), emLinha, {
      largura: 100,
      altura: 400,
    });
    expect(resultado).toEqual({ empilhado: true, escala: 1 });
  });

  it('empilhada, o piso vale mesmo com janela mais estreita', () => {
    const resultado = calcularDisposicao(livre(60, 900), emLinha, emColuna);
    expect(resultado).toEqual({ empilhado: true, escala: escalaMinima });
  });

  it('empilhada, sem a medida da coluna, escala 1', () => {
    expect(calcularDisposicao(livre(100, 900), emLinha, null)).toEqual({
      empilhado: true,
      escala: 1,
    });
  });

  it('o piso mantém o rótulo em pelo menos o texto do celular', () => {
    expect(escalaMinima * 22).toBeCloseTo(16);
  });
});
