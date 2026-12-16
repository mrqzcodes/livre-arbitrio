import {
  bateriaPrincipal,
  percentuaisExibidos,
  type PercentuaisExibidos,
} from '@livre-arbitrio/dominio';
import { diaLocalDe } from './dia-local';
import type { RegistroCompleto } from './repositorio';

/** Sem registros: sem valor. Distinto de { leve: 0, pesado: 100 }. */
export const SEM_VALOR = 'sem-valor' as const;
export type BateriaPrincipal = PercentuaisExibidos | typeof SEM_VALOR;

/** Fonte mínima: o que `RepositorioDexie` já oferece. */
export type FonteDeRegistros = {
  observarRegistros(
    ouvinte: (registros: RegistroCompleto[]) => void,
    aoFalhar?: (erro: unknown) => void,
  ): () => void;
};

/** Regras da R-04 sobre os registros; `hoje` é AAAA-MM-DD. Ignora registro sem peso_final. */
export function calcularBateriaPrincipal(
  registros: readonly RegistroCompleto[],
  hoje: string,
): BateriaPrincipal {
  const validos = registros.flatMap(({ registro: registro }) =>
    typeof registro.peso_final === 'number'
      ? [
          {
            dia_local: registro.dia_local,
            peso_final: registro.peso_final,
            pilares: [],
          },
        ]
      : [],
  );
  return percentuaisExibidos(bateriaPrincipal(validos, hoje)) ?? SEM_VALOR;
}

/**
 * Assinatura observável: `ouvinte` recebe o valor agora e depois de cada
 * registro guardado ou apagado. Devolve a função que cancela.
 */
export function observarBateriaPrincipal(
  fonte: FonteDeRegistros,
  ouvinte: (valor: BateriaPrincipal) => void,
  agora: () => Date = () => new Date(),
  aoFalhar?: (erro: unknown) => void,
): () => void {
  return fonte.observarRegistros((registros) => {
    let valor: BateriaPrincipal;
    try {
      valor = calcularBateriaPrincipal(registros, diaLocalDe(agora()));
    } catch (erro) {
      // Dado inválido no cálculo vira falha; sem isso o Dexie a deixa
      // como rejeição não tratada no console.
      aoFalhar?.(erro);
      return;
    }
    ouvinte(valor);
  }, aoFalhar);
}
