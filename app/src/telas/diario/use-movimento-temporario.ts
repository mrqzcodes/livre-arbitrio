import { useEffect, useState } from 'react';
import { movimentoDaBateria } from '../../ui/tokens';

// A onda se move por cerca de 5 s ao aparecer e quando a chave muda; depois para
// (V5). "Reduzir movimento" é tratado no CSS da onda. `coberto`: com a folha do
// registro na frente ninguém vê a onda; a mudança espera a pessoa voltar.
export function useMovimentoTemporario(chave: string | null, coberto = false) {
  const [vista, definirVista] = useState(chave);
  if (!coberto && vista !== chave) definirVista(chave);
  const [parada, definirParada] = useState<string | null>(null);
  useEffect(() => {
    if (vista === null) return;
    definirParada(null);
    const tempo = setTimeout(
      () => definirParada(vista),
      movimentoDaBateria.duracao,
    );
    return () => clearTimeout(tempo);
  }, [vista]);
  return vista !== null && parada !== vista;
}
