import { CATALOGO } from './catalogo';

const POSICAO_PILAR = new Map(CATALOGO.pilares.map((p, i) => [p.codigo, i]));
const POSICAO_PARTE = new Map(
  CATALOGO.pilares.flatMap((p) =>
    p.partes.map((x, i) => [`${p.codigo}\u0000${x.codigo}`, i] as const),
  ),
);
const POSICAO_EMOCAO = new Map(CATALOGO.emocoes.map((e, i) => [e.codigo, i]));

// Código fora do catálogo vai para o fim, sem quebrar.
const pos = (m: Map<string, number>, k: string) => m.get(k) ?? m.size;

/** Partes marcadas na ordem do catálogo: ordem do pilar, depois da parte. Não altera a lista de entrada. */
export function ordenarPilares<T extends { pilar: string; parte: string }>(
  itens: readonly T[],
): T[] {
  return [...itens].sort(
    (a, b) =>
      pos(POSICAO_PILAR, a.pilar) - pos(POSICAO_PILAR, b.pilar) ||
      pos(POSICAO_PARTE, `${a.pilar}\u0000${a.parte}`) -
        pos(POSICAO_PARTE, `${b.pilar}\u0000${b.parte}`),
  );
}

/** Emoções marcadas na ordem do catálogo. Não altera a lista de entrada. */
export function ordenarEmocoes<T extends { emocao: string }>(
  itens: readonly T[],
): T[] {
  return [...itens].sort(
    (a, b) => pos(POSICAO_EMOCAO, a.emocao) - pos(POSICAO_EMOCAO, b.emocao),
  );
}

/** Código do pilar do ícone do registro: o primeiro pilar marcado na ordem do catálogo. */
export function pilarDoIcone(
  itens: readonly { pilar: string; parte: string }[],
): string | undefined {
  return ordenarPilares(itens)[0]?.pilar;
}
