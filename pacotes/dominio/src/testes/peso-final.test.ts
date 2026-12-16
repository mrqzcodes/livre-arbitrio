import { describe, expect, it } from '@jest/globals';
import { CATALOGO } from '../catalogo';
import { notaDasEmocoes } from '../nota-das-emocoes';
import { notaDaIaPeloNivel, pesoFinal } from '../peso-final';

// alegria (leve) alta + tristeza (pesada) alta = 50 exato.
const EMOCOES_50 = [
  { codigo: 'alegria', intensidade: 'alta' },
  { codigo: 'tristeza', intensidade: 'alta' },
];
const EMOCOES_100 = [{ codigo: 'alegria', intensidade: 'alta' }];

describe('notaDaIaPeloNivel', () => {
  it('segue a régua do catálogo nos 5 níveis', () => {
    expect([1, 2, 3, 4, 5].map(notaDaIaPeloNivel)).toEqual([
      0, 25, 50, 75, 100,
    ]);
    for (const nivel of CATALOGO.regua)
      expect(notaDaIaPeloNivel(nivel.nivel)).toBe(nivel.percentual_leve);
  });

  it.each([0, 6, -1, 2.5, NaN, Infinity])(
    'rejeita nível inválido %p',
    (nivel) => {
      expect(() => notaDaIaPeloNivel(nivel)).toThrow(/^nivel da ia invalido$/);
    },
  );
});

describe('pesoFinal', () => {
  it('emoções de apoio dão nota 50', () => {
    expect(notaDasEmocoes(EMOCOES_50)).toBe(50);
  });

  it('nível 2 (25) e emoções 50 dão 35', () => {
    const resultado = pesoFinal(EMOCOES_50, 2);
    expect(resultado.nota_emocoes).toBe(50);
    expect(resultado.nota_ia).toBe(25);
    expect(resultado.peso_final).toBe(35);
  });

  it.each([
    [1, 20],
    [2, 35],
    [3, 50],
    [4, 65],
    [5, 80],
  ])('nível %i com emoções 50 dá %p', (nivel, esperado) => {
    expect(pesoFinal(EMOCOES_50, nivel).peso_final).toBe(esperado);
  });

  it('com nota da IA devolve as duas notas separadas', () => {
    const resultado = pesoFinal(EMOCOES_100, 1);
    expect(resultado.nota_emocoes).toBe(100);
    expect(resultado.nota_ia).toBe(0);
    expect(resultado.peso_final).toBeCloseTo(40, 10);
  });

  it.each([undefined, null])(
    'sem leitura pela IA (%p) vale a nota das emoções',
    (nivel) => {
      expect(pesoFinal(EMOCOES_50, nivel)).toEqual({
        nota_emocoes: 50,
        nota_ia: null,
        peso_final: 50,
      });
    },
  );

  it('registro sem texto (sem nível) vale a nota das emoções, sem arredondar', () => {
    const emocoes = [
      { codigo: 'alegria', intensidade: 'baixa' },
      { codigo: 'tristeza', intensidade: 'alta' },
    ];
    const resultado = pesoFinal(emocoes);
    expect(resultado.nota_ia).toBeNull();
    expect(resultado.peso_final).toBe(resultado.nota_emocoes);
    expect(resultado.peso_final).toBeCloseTo(100 / 3, 10);
  });

  it('nível inválido lança sem o valor na mensagem', () => {
    expect(() => pesoFinal(EMOCOES_50, 7)).toThrow(/^nivel da ia invalido$/);
  });

  it.each([0, 2.5, NaN, 7])(
    'nível %p inválido lança e nunca vale sem leitura',
    (nivel) => {
      expect(() => pesoFinal(EMOCOES_50, nivel)).toThrow(
        /^nivel da ia invalido$/,
      );
    },
  );

  it('emoções vazias lançam, mesmo com nível', () => {
    expect(() => pesoFinal([], 3)).toThrow(/^emocoes: lista vazia$/);
  });
});
