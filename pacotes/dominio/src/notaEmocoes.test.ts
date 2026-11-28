import { describe, expect, it } from '@jest/globals';
import { CATALOGO } from './catalogo';
import { PESO_POR_INTENSIDADE, notaDasEmocoes } from './notaEmocoes';

describe('notaDasEmocoes', () => {
  it('pesos cobrem exatamente as intensidades do catálogo', () => {
    expect(Object.keys(PESO_POR_INTENSIDADE).sort()).toEqual(
      CATALOGO.intensidades.map((i) => i.codigo).sort(),
    );
  });

  it('só leves vale 100', () => {
    expect(
      notaDasEmocoes([
        { codigo: 'alegria', intensidade: 'baixa' },
        { codigo: 'calma', intensidade: 'alta' },
      ]),
    ).toBe(100);
  });

  it('só pesadas vale 0', () => {
    expect(
      notaDasEmocoes([
        { codigo: 'tristeza', intensidade: 'alta' },
        { codigo: 'medo', intensidade: 'baixa' },
      ]),
    ).toBe(0);
  });

  it('só neutro vale 50, com qualquer intensidade', () => {
    expect(notaDasEmocoes([{ codigo: 'neutro', intensidade: 'alta' }])).toBe(
      50,
    );
    expect(notaDasEmocoes([{ codigo: 'neutro' }])).toBe(50);
  });

  it('mistura pondera pela intensidade', () => {
    // leve alta 2 contra pesada baixa 1: 2/3
    expect(
      notaDasEmocoes([
        { codigo: 'alegria', intensidade: 'alta' },
        { codigo: 'raiva', intensidade: 'baixa' },
      ]),
    ).toBeCloseTo(66.6667, 4);
  });

  it('mistura com neutro divide o peso', () => {
    // leve 1 + neutro 2/2 = 2 de 1 + 2 + 1,5 = 4,5
    expect(
      notaDasEmocoes([
        { codigo: 'alegria', intensidade: 'baixa' },
        { codigo: 'neutro', intensidade: 'alta' },
        { codigo: 'culpa', intensidade: 'media' },
      ]),
    ).toBeCloseTo((2 / 4.5) * 100, 10);
  });

  it('intensidade em branco vale média', () => {
    expect(
      notaDasEmocoes([
        { codigo: 'alegria' },
        { codigo: 'tristeza', intensidade: null },
      ]),
    ).toBe(50);
    expect(
      notaDasEmocoes([
        { codigo: 'alegria' },
        { codigo: 'tristeza', intensidade: 'alta' },
      ]),
    ).toBeCloseTo((1.5 / 3.5) * 100, 10);
  });

  it('não arredonda', () => {
    const n = notaDasEmocoes([
      { codigo: 'alegria', intensidade: 'baixa' },
      { codigo: 'medo', intensidade: 'baixa' },
      { codigo: 'raiva', intensidade: 'baixa' },
    ]);
    expect(Number.isInteger(n)).toBe(false);
  });

  it('lista vazia lança erro', () => {
    expect(() => notaDasEmocoes([])).toThrow('emocoes: lista vazia');
  });

  it('código fora do catálogo lança erro só com o código', () => {
    expect(() => notaDasEmocoes([{ codigo: 'xyz' }])).toThrow(
      'emocao fora do catalogo: xyz',
    );
  });

  it('intensidade inválida lança erro sem repetir o valor', () => {
    for (const ruim of ['', 'forte', 'toString', '__proto__']) {
      expect(() =>
        notaDasEmocoes([{ codigo: 'alegria', intensidade: ruim }]),
      ).toThrow('intensidade invalida para alegria');
    }
  });
});
