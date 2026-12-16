import { describe, expect, it } from '@jest/globals';
import {
  LIMITE_DE_CARACTERES,
  contarCaracteres,
  cortarNoLimite,
  dentroDoLimite,
  rascunhoDeContinuacao,
} from '../limite-de-texto';

const TOM = '👍🏽';
const FAMILIA = '👨‍👩‍👧';
const BANDEIRA = '🇧🇷';

describe('contarCaracteres', () => {
  it('conta emojis compostos como 1', () => {
    expect(contarCaracteres(TOM)).toBe(1);
    expect(contarCaracteres(FAMILIA)).toBe(1);
    expect(contarCaracteres(BANDEIRA)).toBe(1);
    expect(contarCaracteres(TOM + FAMILIA + BANDEIRA)).toBe(3);
  });
  it('conta acento composto e decomposto como 1', () => {
    expect(contarCaracteres('ação'.normalize('NFC'))).toBe(4);
    expect(contarCaracteres('ação'.normalize('NFD'))).toBe(4);
  });
  it('texto vazio é 0', () => {
    expect(contarCaracteres('')).toBe(0);
  });
});

describe('limite', () => {
  it('5.000 grafemas está dentro; 5.001 está fora', () => {
    expect(LIMITE_DE_CARACTERES).toBe(5000);
    expect(dentroDoLimite(FAMILIA.repeat(5000))).toBe(true);
    expect(dentroDoLimite(FAMILIA.repeat(5001))).toBe(false);
  });
  it('não corta o que já cabe', () => {
    const t = 'a'.repeat(5000);
    expect(cortarNoLimite(t)).toBe(t);
  });
  it('corta em 5.000 grafemas', () => {
    expect(contarCaracteres(cortarNoLimite('a'.repeat(6000)))).toBe(5000);
  });
  it('corta em cima de emoji composto sem quebrá-lo', () => {
    const texto = 'a'.repeat(4999) + FAMILIA + BANDEIRA;
    const corte = cortarNoLimite(texto);
    expect(corte).toBe('a'.repeat(4999) + FAMILIA);
    expect(contarCaracteres(corte)).toBe(5000);
    expect(cortarNoLimite('a'.repeat(4999) + TOM + 'b')).toBe(
      'a'.repeat(4999) + TOM,
    );
  });
});

describe('rascunhoDeContinuacao', () => {
  const anterior = {
    id: 'r1',
    texto: 'texto fictício',
    pilares: [{ pilar: 'p', parte: 'x' }],
    emocoes: [{ emocao: 'e', intensidade: 'i' }],
  };
  it('liga ao anterior, com texto vazio e seleção copiada', () => {
    const r = rascunhoDeContinuacao(anterior);
    expect(r.continuacao_de).toBe('r1');
    expect(r.texto).toBe('');
    expect(r.pilares).toEqual(anterior.pilares);
    expect(r.emocoes).toEqual(anterior.emocoes);
  });
  it('não compartilha referência', () => {
    const r = rascunhoDeContinuacao(anterior);
    expect(r.pilares).not.toBe(anterior.pilares);
    expect(r.pilares[0]).not.toBe(anterior.pilares[0]);
    expect(r.emocoes).not.toBe(anterior.emocoes);
    expect(r.emocoes[0]).not.toBe(anterior.emocoes[0]);
  });
});
