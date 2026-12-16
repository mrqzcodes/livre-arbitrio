/** UUID v7 (RFC 9562): 48 bits de milissegundos Unix + 74 bits aleatórios. */
export function uuidV7(
  agora: number = Date.now(),
  aleatorio: (quantidade: number) => Uint8Array = (quantidade) =>
    crypto.getRandomValues(new Uint8Array(quantidade)),
): string {
  const bytes = aleatorio(16);
  let milissegundos = agora;
  for (let posicao = 5; posicao >= 0; posicao--) {
    bytes[posicao] = milissegundos % 256;
    milissegundos = Math.floor(milissegundos / 256);
  }
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x70;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hexadecimal = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  return `${hexadecimal.slice(0, 8)}-${hexadecimal.slice(8, 12)}-${hexadecimal.slice(12, 16)}-${hexadecimal.slice(16, 20)}-${hexadecimal.slice(20)}`;
}
