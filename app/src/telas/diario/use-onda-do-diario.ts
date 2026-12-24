import { useState } from 'react';
import { useOndaQueDescansa } from '../../ui/onda-que-descansa';

// A onda se move por cerca de 5 s ao abrir o diário e a cada registro guardado;
// depois para (V5). Apagar não a move, nem na volta à lista. `coberto`: com a
// folha do registro na frente ninguém vê a onda; ela espera a pessoa voltar.
export function useOndaDoDiario(
  quantosRegistros: number | null,
  { coberto, voltouDeApagar }: { coberto: boolean; voltouDeApagar: boolean },
): boolean {
  const [vistos, definirVistos] = useState<number | null>(null);
  // Uma vez por abertura do diário e por registro guardado.
  const [vez, definirVez] = useState(0);
  if (!coberto && quantosRegistros !== null && quantosRegistros !== vistos) {
    definirVistos(quantosRegistros);
    if (vistos === null ? !voltouDeApagar : quantosRegistros > vistos)
      definirVez(vez + 1);
  }
  return useOndaQueDescansa(vez);
}
