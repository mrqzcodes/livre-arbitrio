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
  emMovimento: boolean;
};
