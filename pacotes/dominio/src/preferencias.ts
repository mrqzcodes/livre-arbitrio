import { CATALOGO } from './catalogo';

/**
 * Lista fechada de preferências. Cada chave tem o validador do valor aceito.
 * Uma preferência nunca guarda conteúdo de registro. O tema fica no
 * `localStorage` (`la-tema`) e não entra aqui.
 */
/** Sem buraco e sem propriedade própria fora dos índices (nem símbolo). */
const ehListaPura = (v: unknown[]): boolean => {
  const chaves = Reflect.ownKeys(v).filter((k) => k !== 'length');
  return chaves.length === v.length && chaves.every((k, i) => k === String(i));
};

export const PREFERENCIAS = Object.freeze({
  /** Resultado do pedido de armazenamento persistente (F0-09). */
  armazenamento_persistente: (v: unknown): v is boolean =>
    typeof v === 'boolean',
  /** As boas-vindas já foram vistas (D-07). `apagarDiario` apaga esta chave. */
  boas_vindas_vista: (v: unknown): v is boolean => typeof v === 'boolean',
  /** Pilares visíveis nas mini baterias: códigos do catálogo, sem repetição. */
  pilares_visiveis: (v: unknown): v is string[] =>
    Array.isArray(v) &&
    ehListaPura(v) &&
    v.every((c) => CATALOGO.pilares.some((p) => p.codigo === c)) &&
    new Set(v).size === v.length,
});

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

/** Cópia de um valor já validado: nunca passa adiante a referência recebida. */
export const copiaDoValor = (valor: unknown): unknown =>
  Array.isArray(valor) ? [...valor] : valor;
