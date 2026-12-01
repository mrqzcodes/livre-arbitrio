/** Dia (AAAA-MM-DD) no fuso do aparelho no instante dado. */
export function diaLocalDe(data: Date): string {
  const p = (n: number, t: number) => String(n).padStart(t, '0');
  return `${p(data.getFullYear(), 4)}-${p(data.getMonth() + 1, 2)}-${p(data.getDate(), 2)}`;
}
