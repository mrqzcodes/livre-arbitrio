import { useEffect, useState } from 'react';

// Meu diário e Evolução se apresentam uma vez a cada carregamento do app
// (redesenho, tabela de movimento): baterias enchendo e registros subindo; barras
// e números saindo do ponto de partida. Voltar de outra área ou de um registro não
// repete. Só um sinal na memória; nada é gravado.
const apresentadas = new Set<string>();

/** Só para os testes: as próximas telas voltam a se apresentar. */
export function esquecerAberturas() {
  apresentadas.clear();
}

/**
 * `true` só no primeiro desenho com os dados prontos. Quem se move guarda a
 * resposta ao nascer, para uma linha que volta com a rolagem não se mover de novo.
 */
export function useAbertura(
  area: 'diario' | 'evolucao',
  pronto: boolean,
): boolean {
  const [abrindo, definirAbrindo] = useState(!apresentadas.has(area));
  useEffect(() => {
    if (!pronto) return;
    apresentadas.add(area);
    definirAbrindo(false);
  }, [area, pronto]);
  return abrindo;
}
