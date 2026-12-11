// Posição de rolagem de cada lista do diário, só na memória da sessão, para
// que "Voltar" e o fim de "apagar" deixem a lista onde a pessoa estava. A chave
// é a rota da lista; o valor é só um número (nada de conteúdo de registro).

const posicoes = new Map<string, number>();

export function guardarPosicaoDaLista(rota: string, deslocamento: number) {
  posicoes.set(rota, deslocamento);
}

export function posicaoDaLista(rota: string): number {
  return posicoes.get(rota) ?? 0;
}
