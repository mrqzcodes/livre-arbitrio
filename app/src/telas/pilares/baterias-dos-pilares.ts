import {
  bateriaDoPilar,
  CATALOGO,
  percentuaisExibidos,
  type PercentuaisExibidos,
} from '@livre-arbitrio/dominio';
import type { RegistroCompleto } from '../../dados/repositorio';

// Leve e Pesado de cada pilar pelas regras do domínio (R-04). Pilar sem
// registros: null. Ignora registro sem peso_final, como a bateria principal.
export function bateriasDosPilares(
  registros: readonly RegistroCompleto[],
  hoje: string,
): Record<string, PercentuaisExibidos | null> {
  const validos = registros.flatMap(({ registro, pilares }) =>
    typeof registro.peso_final === 'number'
      ? [
          {
            dia_local: registro.dia_local,
            peso_final: registro.peso_final,
            pilares,
          },
        ]
      : [],
  );
  return Object.fromEntries(
    CATALOGO.pilares.map((pilar) => [
      pilar.codigo,
      percentuaisExibidos(bateriaDoPilar(validos, pilar.codigo, hoje)),
    ]),
  );
}
