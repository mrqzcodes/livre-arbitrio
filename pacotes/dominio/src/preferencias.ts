import { CATALOGO } from './catalogo';

/**
 * Lista fechada de preferências. Cada chave tem o validador do valor aceito.
 * Uma preferência nunca guarda conteúdo de registro. O tema fica no
 * `localStorage` (`la-tema`) e não entra aqui.
 */
export const PREFERENCIAS = {
  /** Resultado do pedido de armazenamento persistente (F0-09). */
  armazenamento_persistente: (v: unknown): v is boolean =>
    typeof v === 'boolean',
  /** Pilares visíveis nas mini baterias: códigos do catálogo, sem repetição. */
  pilares_visiveis: (v: unknown): v is string[] =>
    Array.isArray(v) &&
    v.every((c) => CATALOGO.pilares.some((p) => p.codigo === c)) &&
    new Set(v).size === v.length,
} as const;

export type ChaveDePreferencia = keyof typeof PREFERENCIAS;

export const ehChaveDePreferencia = (c: unknown): c is ChaveDePreferencia =>
  typeof c === 'string' && Object.hasOwn(PREFERENCIAS, c);

/** Motivo da recusa (nunca o valor), ou `undefined` se chave e valor valem. */
export function erroDePreferencia(
  chave: unknown,
  valor: unknown,
): string | undefined {
  if (!ehChaveDePreferencia(chave)) return 'preferência: chave fora da lista';
  if (!PREFERENCIAS[chave](valor)) return 'preferência: valor fora do tipo';
  return undefined;
}
