import { useEffect, useState } from 'react';
import { movimentoDaBateria } from './tokens';

// A onda se move por cerca de 5 s a cada `vez` nova, depois para (V5). Com 0,
// ainda não se moveu. "Reduzir movimento" é tratado no CSS da onda.
export function useOndaQueDescansa(vez: number): boolean {
  const [parada, definirParada] = useState(0);
  useEffect(() => {
    if (vez === 0) return;
    const tempo = setTimeout(
      () => definirParada(vez),
      movimentoDaBateria.duracao,
    );
    return () => clearTimeout(tempo);
  }, [vez]);
  return vez !== parada;
}
