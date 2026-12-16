import { describe, expect, it } from '@jest/globals';
import { CATALOGO } from '../catalogo';
import { PESO_POR_INTENSIDADE, notaDasEmocoes } from '../nota-das-emocoes';

describe('notaDasEmocoes', () => {
  it('pesos cobrem exatamente as intensidades do catálogo', () => {
    expect(Object.keys(PESO_POR_INTENSIDADE).sort()).toEqual(
      CATALOGO.intensidades.map((intensidade) => intensidade.codigo).sort(),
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
    ).toBeCloseTo((2 / 3) * 100, 10);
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
    const nota = notaDasEmocoes([
      { codigo: 'alegria', intensidade: 'baixa' },
      { codigo: 'medo', intensidade: 'baixa' },
      { codigo: 'raiva', intensidade: 'baixa' },
    ]);
    expect(nota).toBe((1 / 3) * 100);
  });

  it('neutro sem intensidade na mistura vale média', () => {
    // leve 1 + neutro 1,5/2 = 1,75 de 1 + 1,5 + 1 = 3,5
    expect(
      notaDasEmocoes([
        { codigo: 'alegria', intensidade: 'baixa' },
        { codigo: 'neutro' },
        { codigo: 'medo', intensidade: 'baixa' },
      ]),
    ).toBeCloseTo((1.75 / 3.5) * 100, 10);
  });

  it('grupo desconhecido no catálogo lança erro', () => {
    const emocoes = CATALOGO.emocoes as { codigo: string; grupo: string }[];
    const original = emocoes[0]!;
    emocoes[0] = { codigo: original.codigo, grupo: 'xyz' };
    try {
      expect(() => notaDasEmocoes([{ codigo: original.codigo }])).toThrow(
        new RegExp(`^grupo desconhecido para ${original.codigo}$`),
      );
    } finally {
      emocoes[0] = original;
    }
  });

  it('lista vazia lança erro', () => {
    expect(() => notaDasEmocoes([])).toThrow('emocoes: lista vazia');
  });

  it('código fora do catálogo lança erro só com o código', () => {
    expect(() => notaDasEmocoes([{ codigo: 'xyz' }])).toThrow(
      /^emocao fora do catalogo: xyz$/,
    );
  });

  it('intensidade inválida lança erro sem repetir o valor', () => {
    for (const ruim of ['', 'forte', 'toString', '__proto__']) {
      expect(() =>
        notaDasEmocoes([{ codigo: 'alegria', intensidade: ruim }]),
      ).toThrow(/^intensidade invalida para alegria$/);
    }
    expect(() =>
      notaDasEmocoes([{ codigo: 'neutro', intensidade: 'forte' }]),
    ).toThrow(/^intensidade invalida para neutro$/);
  });
});
