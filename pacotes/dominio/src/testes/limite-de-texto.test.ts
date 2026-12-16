import { describe, expect, it, jest } from '@jest/globals';
import {
  LIMITE_DE_CARACTERES,
  contarCaracteres,
  cortarNoLimite,
  dentroDoLimite,
  rascunhoDeContinuacao,
} from '../limite-de-texto';

const TOM_DE_PELE = '👍🏽';
const FAMILIA = '👨‍👩‍👧';
const BANDEIRA = '🇧🇷';

describe('contarCaracteres', () => {
  it('conta emojis compostos como 1', () => {
    expect(contarCaracteres(TOM_DE_PELE)).toBe(1);
    expect(contarCaracteres(FAMILIA)).toBe(1);
    expect(contarCaracteres(BANDEIRA)).toBe(1);
    expect(contarCaracteres(TOM_DE_PELE + FAMILIA + BANDEIRA)).toBe(3);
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
    const textoNoLimite = 'a'.repeat(5000);
    expect(cortarNoLimite(textoNoLimite)).toBe(textoNoLimite);
  });
  it('corta em 5.000 grafemas', () => {
    expect(contarCaracteres(cortarNoLimite('a'.repeat(6000)))).toBe(5000);
  });
  it('corta em cima de emoji composto sem quebrá-lo', () => {
    const texto = 'a'.repeat(4999) + FAMILIA + BANDEIRA;
    const corte = cortarNoLimite(texto);
    expect(corte).toBe('a'.repeat(4999) + FAMILIA);
    expect(contarCaracteres(corte)).toBe(5000);
    expect(cortarNoLimite('a'.repeat(4999) + TOM_DE_PELE + 'b')).toBe(
      'a'.repeat(4999) + TOM_DE_PELE,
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
    const rascunho = rascunhoDeContinuacao(anterior);
    expect(rascunho.continuacao_de).toBe('r1');
    expect(rascunho.texto).toBe('');
    expect(rascunho.pilares).toEqual(anterior.pilares);
    expect(rascunho.emocoes).toEqual(anterior.emocoes);
  });
  it('não compartilha referência', () => {
    const rascunho = rascunhoDeContinuacao(anterior);
    expect(rascunho.pilares).not.toBe(anterior.pilares);
    expect(rascunho.pilares[0]).not.toBe(anterior.pilares[0]);
    expect(rascunho.emocoes).not.toBe(anterior.emocoes);
    expect(rascunho.emocoes[0]).not.toBe(anterior.emocoes[0]);
  });
});

describe('dentroDoLimite: para ao passar do limite', () => {
  it('não percorre o texto inteiro depois do limite', () => {
    const segmentarOriginal = Intl.Segmenter.prototype.segment;
    let grafemasLidos = 0;
    const espiao = jest
      .spyOn(Intl.Segmenter.prototype, 'segment')
      .mockImplementation(function (this: Intl.Segmenter, texto: string) {
        const segmentos = segmentarOriginal.call(this, texto);
        return {
          containing: segmentos.containing.bind(segmentos),
          *[Symbol.iterator](): Generator<Intl.SegmentData, undefined> {
            for (const segmento of segmentos) {
              grafemasLidos++;
              yield segmento;
            }
            return undefined;
          },
        };
      });
    const resultado = dentroDoLimite('a'.repeat(100000));
    espiao.mockRestore();
    expect(resultado).toBe(false);
    expect(grafemasLidos).toBe(LIMITE_DE_CARACTERES + 1);
  });
  it('mesmo resultado com acentos decompostos e emojis, no limite e acima', () => {
    const acentoDecomposto = 'é'.normalize('NFD');
    for (const grafema of [acentoDecomposto, TOM_DE_PELE, BANDEIRA]) {
      expect(dentroDoLimite(grafema.repeat(5000))).toBe(true);
      expect(dentroDoLimite(grafema.repeat(5001))).toBe(false);
    }
    expect(dentroDoLimite('')).toBe(true);
  });
});
