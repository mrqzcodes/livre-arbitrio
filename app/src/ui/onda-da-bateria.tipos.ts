// Props da onda, iguais no web e no nativo.
export type PropsDaOnda = {
  // Percentual inteiro de 1 a 100 (com 0 a bateria nem chama a onda).
  nivel: number;
  cor: string;
  crista: string;
  // Duração de uma volta da onda, em ms.
  ciclo: number;
  // Altura do desenho da onda, em px.
  altura: number;
  // Posição do SVG em relação ao topo do líquido, em px (negativa = acima).
  // Com -altura/2 a linha média da onda fica no topo do líquido, e a média da
  // onda coincide com o percentual (decisão 17 da #157). O compacto segue com
  // 1 - altura (#148).
  topo: number;
  emMovimento: boolean;
};
