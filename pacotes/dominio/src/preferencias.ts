import { CATALOGO } from './catalogo';

/**
 * Lista fechada de preferências. Cada chave tem o validador do valor aceito.
 * Uma preferência nunca guarda conteúdo de registro. O tema fica no
 * `localStorage` (`la-tema`) e não entra aqui.
 */
/** Sem buraco e sem propriedade própria fora dos índices (nem símbolo). */
const ehListaPura = (lista: unknown[]): boolean => {
  const chaves = Reflect.ownKeys(lista).filter((chave) => chave !== 'length');
  return (
    chaves.length === lista.length &&
    chaves.every((chave, posicao) => chave === String(posicao))
  );
};

export const PREFERENCIAS = Object.freeze({
  /** Resultado do pedido de armazenamento persistente (F0-09). */
  armazenamento_persistente: (valor: unknown): valor is boolean =>
    typeof valor === 'boolean',
  /** As boas-vindas já foram vistas (D-07). `apagarDiario` apaga esta chave. */
  boas_vindas_vista: (valor: unknown): valor is boolean =>
    typeof valor === 'boolean',
  /** Pilares visíveis nas mini baterias: códigos do catálogo, sem repetição. */
  pilares_visiveis: (valor: unknown): valor is string[] =>
    Array.isArray(valor) &&
    // Pelo tamanho, sem percorrer: uma lista maior que o catálogo não vale.
    valor.length <= CATALOGO.pilares.length &&
    ehListaPura(valor) &&
    valor.every((codigo) =>
      CATALOGO.pilares.some((pilar) => pilar.codigo === codigo),
    ) &&
    new Set(valor).size === valor.length,
});

export type ChaveDePreferencia = keyof typeof PREFERENCIAS;

export const ehChaveDePreferencia = (
  chave: unknown,
): chave is ChaveDePreferencia =>
  typeof chave === 'string' && Object.hasOwn(PREFERENCIAS, chave);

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
