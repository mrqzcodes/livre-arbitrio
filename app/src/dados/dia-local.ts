/** Dia (AAAA-MM-DD) no fuso do aparelho no instante dado. */
export function diaLocalDe(data: Date): string {
  const preencher = (numero: number, tamanho: number) =>
    String(numero).padStart(tamanho, '0');
  return `${preencher(data.getFullYear(), 4)}-${preencher(data.getMonth() + 1, 2)}-${preencher(data.getDate(), 2)}`;
}
