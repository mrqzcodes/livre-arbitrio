import { useEffect, useRef } from 'react';
import type { RepositorioDoDiario } from '../../dados/repositorio';

/**
 * Lê o identificador do diário uma vez, ao abrir o fluxo. Quem grava espera
 * `esperado()` e o passa a `guardarRegistro`. Leitura pendente: espera. Leitura
 * com falha: `esperado()` rejeita, a gravação cai na falha de sempre (o texto
 * fica e nada é gravado); nunca vira `undefined`, que desligaria a conferência.
 */
export function useDiarioEsperado(
  repositorio: Pick<RepositorioDoDiario, 'lerIdentificadorDoDiario'>,
): () => Promise<string | null> {
  const leitura = useRef<Promise<string | null> | null>(null);
  useEffect(() => {
    if (leitura.current) return;
    leitura.current = Promise.resolve().then(() =>
      repositorio.lerIdentificadorDoDiario(),
    );
    leitura.current.catch(() => {});
  }, [repositorio]);
  return () => leitura.current ?? Promise.reject(new Error('sem leitura'));
}
