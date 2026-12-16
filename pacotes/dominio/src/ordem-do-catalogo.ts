import { CATALOGO } from './catalogo';

const POSICAO_PILAR = new Map(
  CATALOGO.pilares.map((pilar, posicao) => [pilar.codigo, posicao]),
);
const POSICAO_PARTE = new Map(
  CATALOGO.pilares.flatMap((pilar) =>
    pilar.partes.map(
      (parte, posicao) =>
        [`${pilar.codigo}\u0000${parte.codigo}`, posicao] as const,
    ),
  ),
);
const POSICAO_EMOCAO = new Map(
  CATALOGO.emocoes.map((emocao, posicao) => [emocao.codigo, posicao]),
);

// Código fora do catálogo vai para o fim, sem quebrar.
const posicaoNoCatalogo = (
  mapaDePosicoes: Map<string, number>,
  codigo: string,
) => mapaDePosicoes.get(codigo) ?? mapaDePosicoes.size;

/** Partes marcadas na ordem do catálogo: ordem do pilar, depois da parte. Não altera a lista de entrada. */
export function ordenarPilares<T extends { pilar: string; parte: string }>(
  itens: readonly T[],
): T[] {
  return [...itens].sort(
    (primeiro, segundo) =>
      posicaoNoCatalogo(POSICAO_PILAR, primeiro.pilar) -
        posicaoNoCatalogo(POSICAO_PILAR, segundo.pilar) ||
      posicaoNoCatalogo(
        POSICAO_PARTE,
        `${primeiro.pilar}\u0000${primeiro.parte}`,
      ) -
        posicaoNoCatalogo(
          POSICAO_PARTE,
          `${segundo.pilar}\u0000${segundo.parte}`,
        ),
  );
}

/** Emoções marcadas na ordem do catálogo. Não altera a lista de entrada. */
export function ordenarEmocoes<T extends { emocao: string }>(
  itens: readonly T[],
): T[] {
  return [...itens].sort(
    (primeiro, segundo) =>
      posicaoNoCatalogo(POSICAO_EMOCAO, primeiro.emocao) -
      posicaoNoCatalogo(POSICAO_EMOCAO, segundo.emocao),
  );
}

/** Código do pilar do ícone do registro: o primeiro pilar marcado na ordem do catálogo. */
export function pilarDoIcone(
  itens: readonly { pilar: string; parte: string }[],
): string | undefined {
  return ordenarPilares(itens)[0]?.pilar;
}
