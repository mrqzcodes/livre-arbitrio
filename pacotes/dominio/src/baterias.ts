import { lerDia, type PilarEscolhido } from './escolhas-e-retornos';

export const MEIA_VIDA_DIAS = 30;

/** Tipo mínimo de registro para as baterias. */
export type RegistroDaBateria = {
  dia_local: string;
  peso_final: number;
  pilares: PilarEscolhido[];
};

export type PercentuaisExibidos = { leve: number; pesado: number };

const MS_POR_DIA = 86_400_000;

export function validarPeso(valor: number): number {
  if (!Number.isFinite(valor) || valor < 0 || valor > 100) {
    throw new Error('peso invalido: esperado numero de 0 a 100');
  }
  return valor;
}

/** Dias inteiros de `dia` até `hoje` (AAAA-MM-DD), sem fuso. Futuro vale 0. */
function idadeEmDias(dia: string, hoje: string): number {
  const [ano, mes, diaDoMes] = lerDia(dia);
  const [anoDeHoje, mesDeHoje, diaDeHoje] = lerDia(hoje);
  const dias =
    (Date.UTC(anoDeHoje, mesDeHoje - 1, diaDeHoje) -
      Date.UTC(ano, mes - 1, diaDoMes)) /
    MS_POR_DIA;
  return Math.max(0, dias);
}

/**
 * % Leve ponderado por recência (peso 0,5^(idade/30)), sem arredondar.
 * null sem registros. Lança Error se alguma data for inválida.
 */
export function bateriaPrincipal(
  registros: readonly RegistroDaBateria[],
  hoje: string,
): number | null {
  let soma = 0;
  let pesos = 0;
  for (const registro of registros) {
    const peso =
      0.5 ** (idadeEmDias(registro.dia_local, hoje) / MEIA_VIDA_DIAS);
    soma += peso * validarPeso(registro.peso_final);
    pesos += peso;
  }
  // O arredondamento pode passar de 100 (100.00000000000001); abaixo de 0 não há como.
  return pesos === 0 ? null : Math.min(100, soma / pesos);
}

/** Mesma conta da principal, só com os registros que marcam o pilar (código). */
export function bateriaDoPilar(
  registros: readonly RegistroDaBateria[],
  pilar: string,
  hoje: string,
): number | null {
  return bateriaPrincipal(
    registros.filter((registro) =>
      registro.pilares.some(
        (pilarDoRegistro) => pilarDoRegistro.pilar === pilar,
      ),
    ),
    hoje,
  );
}

/** Média simples do % Leve dos registros de um `dia_local`; null sem registros. */
export function bateriaDoDia(
  registros: readonly RegistroDaBateria[],
  dia: string,
): number | null {
  lerDia(dia);
  for (const registro of registros) {
    lerDia(registro.dia_local);
    validarPeso(registro.peso_final);
  }
  const doDia = registros.filter((registro) => registro.dia_local === dia);
  if (doDia.length === 0) return null;
  return (
    doDia.reduce(
      (somaParcial, registro) => somaParcial + registro.peso_final,
      0,
    ) / doDia.length
  );
}

/** Exibição: Leve inteiro e Pesado = 100 − Leve. null sem valor. */
export function percentuaisExibidos(
  leve: number | null,
): PercentuaisExibidos | null {
  if (leve === null) return null;
  const inteiro = Math.round(validarPeso(leve));
  return { leve: inteiro, pesado: 100 - inteiro };
}
