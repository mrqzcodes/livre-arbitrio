import {
  selecaoInicialDoRetorno,
  type SelecaoDoRegistro,
} from './escolhas-e-retornos';

/** Limite único de caracteres (como a pessoa vê) do texto de um registro. */
export const LIMITE_DE_CARACTERES = 5000;

const segmentador = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

function grafemas(texto: string): string[] {
  return Array.from(segmentador.segment(texto), (segmento) => segmento.segment);
}

/** Conta os caracteres como a pessoa vê, por grafema. */
export function contarCaracteres(texto: string): number {
  return grafemas(texto).length;
}

/** Diz se o texto cabe no limite. */
export function dentroDoLimite(texto: string): boolean {
  // Para no primeiro grafema além do limite: texto enorme não é percorrido inteiro.
  let contagem = 0;
  const grafemasDoTexto = segmentador.segment(texto)[Symbol.iterator]();
  while (!grafemasDoTexto.next().done)
    if (++contagem > LIMITE_DE_CARACTERES) return false;
  return true;
}

/** Corta o texto no limite sem quebrar um grafema. */
export function cortarNoLimite(texto: string): string {
  const grafemasDoTexto = grafemas(texto);
  return grafemasDoTexto.length <= LIMITE_DE_CARACTERES
    ? texto
    : grafemasDoTexto.slice(0, LIMITE_DE_CARACTERES).join('');
}

export type RascunhoDeContinuacao = SelecaoDoRegistro & {
  texto: string;
  continuacao_de: string;
};

/** Rascunho do novo registro: seleção copiada, texto vazio, ligado ao anterior. */
export function rascunhoDeContinuacao(
  registro: SelecaoDoRegistro & { id: string },
): RascunhoDeContinuacao {
  return {
    ...selecaoInicialDoRetorno(registro),
    texto: '',
    continuacao_de: registro.id,
  };
}
