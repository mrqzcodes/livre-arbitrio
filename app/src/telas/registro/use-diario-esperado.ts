import { useEffect, useRef } from 'react';
import {
  DiarioApagadoErro,
  type RepositorioDoDiario,
} from '../../dados/repositorio';
import {
  apagamentosDeOutraAbaVistos,
  identificadorConhecido,
} from '../boas-vindas/diario-apagado-em-outra-aba';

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
  // O que a aba conhecia, e quantos apagamentos tinha visto, quando o fluxo
  // abriu: a comparação é com isso, não com o valor de quando se guarda.
  const aoAbrir = useRef<{
    conhecido: string | null | undefined;
    vistos: number;
  }>({
    conhecido: identificadorConhecido(),
    vistos: apagamentosDeOutraAbaVistos(),
  });
  useEffect(() => {
    if (leitura.current) return;
    leitura.current = Promise.resolve().then(() =>
      repositorio.lerIdentificadorDoDiario(),
    );
    leitura.current.catch(() => {});
  }, [repositorio]);
  // O aviso pode chegar enquanto a leitura está pendente: o fluxo já saiu da
  // tela e não pode gravar.
  const conferirAviso = () => {
    if (apagamentosDeOutraAbaVistos() !== aoAbrir.current.vistos)
      throw new DiarioApagadoErro();
  };
  return async () => {
    let esperado: string | null;
    try {
      esperado = await leitura.current!;
    } catch {
      const atual = await repositorio.lerIdentificadorDoDiario();
      const { conhecido } = aoAbrir.current;
      if (conhecido === undefined)
        throw new Error('sem identificador conhecido');
      if (atual !== conhecido) throw new DiarioApagadoErro();
      esperado = atual;
      leitura.current = Promise.resolve(atual);
    }
    conferirAviso();
    return esperado;
  };
}
