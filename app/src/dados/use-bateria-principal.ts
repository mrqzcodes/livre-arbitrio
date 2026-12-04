import { useEffect, useState } from 'react';
import {
  observarBateriaPrincipal,
  type BateriaPrincipal,
  type FonteDeRegistros,
} from './bateria-principal';
import { repositorioDoApp } from './repositorio-do-app';

/**
 * Estado do hook:
 * - `carregando`: ainda sem a primeira leitura.
 * - `valor`: `{ leve, pesado }` ou 'sem-valor'.
 * - `falha`: a leitura no aparelho falhou. Sem detalhe do erro, de propósito.
 */
export type EstadoBateriaPrincipal =
  | { estado: 'carregando' }
  | { estado: 'valor'; valor: BateriaPrincipal }
  | { estado: 'falha' };

const CARREGANDO: EstadoBateriaPrincipal = { estado: 'carregando' };

/**
 * `fonte` precisa ter referência estável (o padrão já tem): o efeito
 * reinscreve quando ela muda. O erro não vai para console nem log.
 */
export function useBateriaPrincipal(
  fonte: FonteDeRegistros = repositorioDoApp,
): EstadoBateriaPrincipal {
  const [estado, setEstado] = useState<EstadoBateriaPrincipal>(CARREGANDO);
  useEffect(
    () =>
      observarBateriaPrincipal(
        fonte,
        (valor) => setEstado({ estado: 'valor', valor }),
        undefined,
        () => setEstado({ estado: 'falha' }),
      ),
    [fonte],
  );
  return estado;
}
