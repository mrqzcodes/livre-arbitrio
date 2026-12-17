import { useEffect, useRef } from 'react';
import {
  DiarioApagadoErro,
  type RepositorioDoDiario,
} from '../../dados/repositorio';
import { identificadorConhecido } from '../boas-vindas/diario-apagado-em-outra-aba';

type Fonte = Pick<RepositorioDoDiario, 'lerIdentificadorDoDiario'>;

/**
 * Lê o identificador do diário uma vez, ao abrir o fluxo. Quem grava espera
 * `esperado()` e o passa a `guardarRegistro`. Leitura pendente: espera. Nunca
 * devolve `undefined`, que desligaria a conferência.
 * Leitura com falha: o texto fica e nada é gravado. Na tentativa seguinte, uma
 * nova leitura só vale se igual ao identificador que a aba já conhecia (então o
 * diário não foi apagado desde que o fluxo abriu); se diferente, o diário foi
 * apagado; sem identificador conhecido, a falha continua.
 */
export function useDiarioEsperado(
  repositorio: Fonte,
): () => Promise<string | null> {
  const leitura = useRef<Promise<string | null> | null>(null);
  useEffect(() => {
    if (leitura.current) return;
    leitura.current = Promise.resolve().then(() =>
      repositorio.lerIdentificadorDoDiario(),
    );
    leitura.current.catch(() => {});
  }, [repositorio]);
  return async () => {
    try {
      return await leitura.current!;
    } catch {
      const atual = await repositorio.lerIdentificadorDoDiario();
      const conhecido = identificadorConhecido();
      if (conhecido === undefined)
        throw new Error('sem identificador conhecido');
      if (atual !== conhecido) throw new DiarioApagadoErro();
      leitura.current = Promise.resolve(atual);
      return atual;
    }
  };
}
