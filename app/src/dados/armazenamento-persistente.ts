import { repositorioDoApp } from './repositorio-do-app';
import type { RepositorioDoDiario } from './repositorio';

/**
 * Pede ao navegador que não apague os dados do site (F0-09) e guarda o
 * resultado (boolean) na preferência `armazenamento_persistente`.
 * Sem a API, ou se o pedido ou a gravação falharem, não grava nada novo e não
 * lança. Nada vai para log: o erro é descartado.
 */
export async function pedirArmazenamentoPersistente(
  repositorio: Pick<
    RepositorioDoDiario,
    'gravarPreferencia'
  > = repositorioDoApp,
): Promise<void> {
  try {
    const armazenamento =
      typeof navigator === 'undefined' ? undefined : navigator.storage;
    if (typeof armazenamento?.persist !== 'function') return;
    const concedido = await armazenamento.persist();
    await repositorio.gravarPreferencia(
      'armazenamento_persistente',
      concedido === true,
    );
  } catch {
    // Sem log de propósito.
  }
}
