export type PreferenciaDeTema = 'automatico' | 'claro' | 'escuro';

// Chave do localStorage, lida também pelo script de tema-inicial.ts.
export const chaveDaPreferencia = 'la-tema';

const valores: readonly string[] = ['automatico', 'claro', 'escuro'];

let emMemoria: PreferenciaDeTema = 'automatico';
const ouvintes = new Set<() => void>();

function armazenamento(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function lerPreferencia(): PreferenciaDeTema {
  try {
    const valor = armazenamento()?.getItem(chaveDaPreferencia);
    if (valor && valores.includes(valor)) return valor as PreferenciaDeTema;
  } catch {
    // Sem acesso ao armazenamento: vale o valor em memória (Automático).
  }
  return emMemoria;
}

export function gravarPreferencia(preferencia: PreferenciaDeTema): void {
  emMemoria = preferencia;
  try {
    armazenamento()?.setItem(chaveDaPreferencia, preferencia);
  } catch {
    // Sem acesso: a escolha vale só até fechar o app.
  }
  ouvintes.forEach((ouvinte) => ouvinte());
}

export function assinarPreferencia(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

export function reiniciarPreferenciaEmMemoria(): void {
  emMemoria = 'automatico';
}
