import { dentroDoLimite, marcaDeApoio } from '@livre-arbitrio/dominio';

/** Tempo máximo seguido de análise antes de devolver a vez à tela. */
export const ORCAMENTO_SEM_PAUSA_MS = 30;

const pausaDaTela = (): Promise<void> =>
  new Promise((resolver) => setTimeout(resolver, 0));

/**
 * Ids dos registros em que o detector encontra um termo. Só os ids ficam em
 * memória; o texto e o termo não saem daqui. Devolve a vez por tempo gasto,
 * porque o custo cresce com o tamanho do texto.
 */
export async function idsComMarcaDeApoio(
  registros: ReadonlyArray<{ id: string; texto?: string | null }>,
  pausa: () => Promise<void> = pausaDaTela,
  agora: () => number = Date.now,
): Promise<Set<string>> {
  const marcados = new Set<string>();
  let inicioDoTrecho = agora();
  for (const registro of registros) {
    // Texto acima do limite é recusado no plano: não vale analisar.
    const texto = registro.texto ?? '';
    if (dentroDoLimite(texto) && marcaDeApoio(texto)) marcados.add(registro.id);
    if (agora() - inicioDoTrecho >= ORCAMENTO_SEM_PAUSA_MS) {
      await pausa();
      inicioDoTrecho = agora();
    }
  }
  return marcados;
}
