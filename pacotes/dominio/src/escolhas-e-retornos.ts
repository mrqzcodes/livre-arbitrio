import { CATALOGO } from './catalogo';

export type TipoRegistro = 'vivencia' | 'escolha' | 'retorno';

/** Tipo mínimo de `registro`; a DA-01 define a tabela completa. */
export type RegistroMinimo = {
  id: string;
  tipo: TipoRegistro;
  dia_local: string;
  escolha_id?: string | null;
  prazo_retorno?: string | null;
  /** A DA-01 grava esta coluna com o valor de `dataDoRetorno` (decisão na #21). */
  data_retorno?: string | null;
};

export type PilarEscolhido = { pilar: string; parte: string };
export type EmocaoEscolhida = { emocao: string; intensidade?: string };
export type SelecaoDoRegistro = {
  pilares: PilarEscolhido[];
  emocoes: EmocaoEscolhida[];
};

const FORMATO = /^(\d{4})-(\d{2})-(\d{2})$/;

const diasNoMes = (ano: number, mes: number): number =>
  new Date(Date.UTC(ano, mes, 0)).getUTCDate();

const formatar = (ano: number, mes: number, dia: number): string =>
  `${String(ano).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

export function lerDia(dia: string): [number, number, number] {
  const m = FORMATO.exec(dia);
  if (m) {
    const [ano, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (mes >= 1 && mes <= 12 && d >= 1 && d <= diasNoMes(ano, mes)) {
      return [ano, mes, d];
    }
  }
  throw new Error('dia_local inválido: esperado AAAA-MM-DD');
}

/** Data do retorno (AAAA-MM-DD) a partir do `dia_local` e do código do prazo. */
export function dataDoRetorno(diaLocal: string, codigoPrazo: string): string {
  const [ano, mes, dia] = lerDia(diaLocal);
  const prazo = CATALOGO.prazos.find((p) => p.codigo === codigoPrazo);
  if (!prazo) throw new Error('prazo inválido');
  if (prazo.unidade === 'dia') {
    const d = new Date(Date.UTC(ano, mes - 1, dia + prazo.quantidade));
    return formatar(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }
  const total = ano * 12 + (mes - 1) + prazo.quantidade;
  const anoFinal = Math.floor(total / 12);
  const mesFinal = (total % 12) + 1;
  return formatar(
    anoFinal,
    mesFinal,
    Math.min(dia, diasNoMes(anoFinal, mesFinal)),
  );
}

/** Escolha com a data do retorno chegada (hoje >= data) e sem retorno ligado. */
export function pedidoPendente(
  escolha: RegistroMinimo,
  registros: readonly RegistroMinimo[],
  hoje: string,
): boolean {
  if (escolha.tipo !== 'escolha' || !escolha.prazo_retorno) return false;
  lerDia(hoje);
  const data = dataDoRetorno(escolha.dia_local, escolha.prazo_retorno);
  if (hoje < data) return false;
  return !registros.some(
    (r) => r.tipo === 'retorno' && r.escolha_id === escolha.id,
  );
}

/** Seleção inicial do retorno: cópia profunda da seleção da escolha. */
export function selecaoInicialDoRetorno(
  escolha: SelecaoDoRegistro,
): SelecaoDoRegistro {
  return {
    pilares: escolha.pilares.map((p) => ({ ...p })),
    emocoes: escolha.emocoes.map((e) => ({ ...e })),
  };
}

/** IDs a apagar: o registro e, se for escolha, o retorno ligado a ela. */
export function idsParaApagar(
  registro: RegistroMinimo,
  registros: readonly RegistroMinimo[],
): string[] {
  if (registro.tipo !== 'escolha') return [registro.id];
  const retornos = registros
    .filter((r) => r.tipo === 'retorno' && r.escolha_id === registro.id)
    .map((r) => r.id);
  return [registro.id, ...retornos];
}
