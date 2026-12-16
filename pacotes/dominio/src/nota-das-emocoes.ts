import { CATALOGO } from './catalogo';

export type EmocaoMarcada = {
  /** Código da emoção no catálogo. */
  codigo: string;
  /** Código da intensidade no catálogo; ausente vale média. */
  intensidade?: string | null;
};

/** Peso por código de intensidade (R-02). */
export const PESO_POR_INTENSIDADE: Readonly<Record<string, number>> = {
  baixa: 1,
  media: 1.5,
  alta: 2,
};

const INTENSIDADE_PADRAO = 'media';

/**
 * Nota das emoções em % Leve (0 a 100), sem arredondar.
 * Neutro leva metade do peso para cada lado.
 * Lança Error se a lista for vazia, o código não estiver no catálogo ou a
 * intensidade for inválida. A mensagem traz só o motivo e o código.
 */
export function notaDasEmocoes(emocoes: readonly EmocaoMarcada[]): number {
  if (emocoes.length === 0) throw new Error('emocoes: lista vazia');
  let leve = 0;
  let total = 0;
  for (const { codigo, intensidade } of emocoes) {
    const emocao = CATALOGO.emocoes.find(
      (emocaoDoCatalogo) => emocaoDoCatalogo.codigo === codigo,
    );
    if (!emocao) throw new Error(`emocao fora do catalogo: ${codigo}`);
    const codigoDaIntensidade = intensidade ?? INTENSIDADE_PADRAO;
    const peso = Object.hasOwn(PESO_POR_INTENSIDADE, codigoDaIntensidade)
      ? PESO_POR_INTENSIDADE[codigoDaIntensidade]
      : undefined;
    if (peso === undefined)
      throw new Error(`intensidade invalida para ${codigo}`);
    total += peso;
    if (emocao.grupo === 'leve') leve += peso;
    else if (emocao.grupo === 'neutro') leve += peso / 2;
    else if (emocao.grupo !== 'pesada')
      throw new Error(`grupo desconhecido para ${codigo}`);
  }
  return (leve / total) * 100;
}
