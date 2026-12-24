import { useEffect, useState } from 'react';

// O diário se apresenta uma vez a cada carregamento do app (redesenho, tabela de
// movimento): baterias enchendo e registros subindo. Voltar de outra área ou de
// um registro não repete. Só um sinal na memória; nada é gravado.
let apresentado = false;

/** Só para os testes: o próximo diário volta a se apresentar. */
export function esquecerAbertura() {
  apresentado = false;
}

/**
 * `true` só no primeiro desenho com os dados prontos. Quem se move guarda a
 * resposta ao nascer, para uma linha que volta com a rolagem não se mover de novo.
 */
export function useAberturaDoDiario(pronto: boolean): boolean {
  const [abrindo, definirAbrindo] = useState(!apresentado);
  useEffect(() => {
    if (!pronto) return;
    apresentado = true;
    definirAbrindo(false);
  }, [pronto]);
  return abrindo;
}
