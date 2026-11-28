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

/** Dias inteiros de `dia` até `hoje` (AAAA-MM-DD), sem fuso. Futuro vale 0. */
function idadeEmDias(dia: string, hoje: string): number {
  const [a, m, d] = lerDia(dia);
  const [ha, hm, hd] = lerDia(hoje);
  const dias = (Date.UTC(ha, hm - 1, hd) - Date.UTC(a, m - 1, d)) / MS_POR_DIA;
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
  for (const r of registros) {
    const peso = 0.5 ** (idadeEmDias(r.dia_local, hoje) / MEIA_VIDA_DIAS);
    soma += peso * r.peso_final;
    pesos += peso;
  }
  return pesos === 0 ? null : soma / pesos;
}

/** Mesma conta da principal, só com os registros que marcam o pilar (código). */
export function bateriaDoPilar(
  registros: readonly RegistroDaBateria[],
  pilar: string,
  hoje: string,
): number | null {
  return bateriaPrincipal(
    registros.filter((r) => r.pilares.some((p) => p.pilar === pilar)),
    hoje,
  );
}

/** Média simples do % Leve dos registros de um `dia_local`; null sem registros. */
export function bateriaDoDia(
  registros: readonly RegistroDaBateria[],
  dia: string,
): number | null {
  lerDia(dia);
  const doDia = registros.filter((r) => r.dia_local === dia);
  if (doDia.length === 0) return null;
  return doDia.reduce((s, r) => s + r.peso_final, 0) / doDia.length;
}

/** Exibição: Leve inteiro e Pesado = 100 − Leve. null sem valor. */
export function percentuaisExibidos(
  leve: number | null,
): PercentuaisExibidos | null {
  if (leve === null) return null;
  const inteiro = Math.round(leve);
  return { leve: inteiro, pesado: 100 - inteiro };
}
