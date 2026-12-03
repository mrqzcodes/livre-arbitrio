import { useEffect, useState } from 'react';
import {
  observarBateriaPrincipal,
  type BateriaPrincipal,
  type FonteDeRegistros,
} from './bateria-principal';

/** `undefined` até a primeira leitura; depois `{ leve, pesado }` ou 'sem-valor'. */
export function useBateriaPrincipal(
  fonte: FonteDeRegistros,
): BateriaPrincipal | undefined {
  const [valor, setValor] = useState<BateriaPrincipal>();
  useEffect(() => observarBateriaPrincipal(fonte, setValor), [fonte]);
  return valor;
}
