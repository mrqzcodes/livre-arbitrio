import { CATALOGO } from './catalogo';
import { type EmocaoMarcada, notaDasEmocoes } from './nota-das-emocoes';

export const PESO_DA_IA = 0.6;
export const PESO_DAS_EMOCOES = 0.4;

export type PesoFinal = {
  nota_emocoes: number;
  /** null quando não há leitura pela IA. */
  nota_ia: number | null;
  peso_final: number;
};

/**
 * % Leve do nível da IA pela régua do catálogo.
 * Lança Error se o nível não for inteiro de 1 a 5; a mensagem não traz o valor.
 */
export function notaDaIaPeloNivel(nivel: number): number {
  const item = Number.isInteger(nivel)
    ? CATALOGO.regua.find((nivelDaRegua) => nivelDaRegua.nivel === nivel)
    : undefined;
  if (!item) throw new Error('nivel da ia invalido');
  return item.percentual_leve;
}

/**
 * Peso final do registro, sem arredondar: 60% nota da IA + 40% nota das
 * emoções. Sem nivel_ia (ausente, null ou undefined), vale a nota das emoções.
 * As duas notas voltam separadas, nos campos da tabela `registro`.
 */
export function pesoFinal(
  emocoes: readonly EmocaoMarcada[],
  nivelIa?: number | null,
): PesoFinal {
  const nota_emocoes = notaDasEmocoes(emocoes);
  if (nivelIa == null) {
    return { nota_emocoes, nota_ia: null, peso_final: nota_emocoes };
  }
  const nota_ia = notaDaIaPeloNivel(nivelIa);
  return {
    nota_emocoes,
    nota_ia,
    peso_final: PESO_DA_IA * nota_ia + PESO_DAS_EMOCOES * nota_emocoes,
  };
}
