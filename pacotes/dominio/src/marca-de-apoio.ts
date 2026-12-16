import { avisaApoio } from './apoio-termos';

/**
 * Marca `alerta_apoio` do registro: só o booleano fica guardado. Texto vazio
 * ou só com espaços não marca; falha do detector vira `false`, sem log.
 */
export function marcaDeApoio(texto: string | null | undefined): boolean {
  if (typeof texto !== 'string' || texto.trim() === '') return false;
  try {
    return avisaApoio(texto);
  } catch {
    return false;
  }
}
