import {
  percentuaisExibidos,
  type RegistroDaBateria,
  validarPeso,
} from './baterias';
import {
  type EmocaoEscolhida,
  lerDia,
  type TipoRegistro,
} from './escolhas-e-retornos';

export type PeriodoDaEvolucao = 'semana' | 'mes';

/** Registro existente (não apagado) com o que a Evolução precisa. */
export type RegistroDaEvolucao = RegistroDaBateria & {
  tipo: TipoRegistro;
  /** Instante de criação em ISO 8601; desempata "mais presente". */
  criado_em: string;
  emocoes: EmocaoEscolhida[];
};

export type ComparacaoDaEvolucao =
  { tipo: 'sem_comparacao' } | { tipo: 'diferenca'; pontos: number };

export type EstatisticasDaEvolucao = {
  total_registros: number;
  total_escolhas: number;
  /** Código da emoção; null sem registros. */
  emocao_mais_presente: string | null;
  /** Código do pilar; null sem registros. */
  pilar_mais_presente: string | null;
};

export type Evolucao = {
  /** Primeiro e último dia do período (AAAA-MM-DD). */
  inicio: string;
  fim: string;
  /** % Leve médio, inteiro; null sem registros no período (estado vazio). */
  percentual_leve: number | null;
  comparacao: ComparacaoDaEvolucao;
  estatisticas: EstatisticasDaEvolucao;
};

const DIA_MS = 86_400_000;

const texto = (milissegundos: number): string =>
  new Date(milissegundos).toISOString().slice(0, 10);

/** Primeiro e último dia do período que contém `dia`. Semana: domingo a sábado. */
function limites(periodo: PeriodoDaEvolucao, dia: string): [string, string] {
  const [ano, mes, diaDoMes] = lerDia(dia);
  if (periodo === 'mes') {
    return [texto(Date.UTC(ano, mes - 1, 1)), texto(Date.UTC(ano, mes, 0))];
  }
  const milissegundos = Date.UTC(ano, mes - 1, diaDoMes);
  const inicio = milissegundos - new Date(milissegundos).getUTCDay() * DIA_MS;
  return [texto(inicio), texto(inicio + 6 * DIA_MS)];
}

function diaAnterior(dia: string): string {
  const [ano, mes, diaDoMes] = lerDia(dia);
  return texto(Date.UTC(ano, mes - 1, diaDoMes - 1));
}

function maisPresente(
  registros: readonly RegistroDaEvolucao[],
  codigos: (registro: RegistroDaEvolucao) => string[],
): string | null {
  const placar = new Map<string, { n: number; recente: string }>();
  for (const registro of registros) {
    for (const codigo of new Set(codigos(registro))) {
      const atual = placar.get(codigo) ?? { n: 0, recente: '' };
      atual.n += 1;
      if (registro.criado_em > atual.recente)
        atual.recente = registro.criado_em;
      placar.set(codigo, atual);
    }
  }
  let vencedor: string | null = null;
  let melhor = { n: 0, recente: '' };
  for (const [codigo, placarDoCodigo] of placar) {
    if (
      placarDoCodigo.n > melhor.n ||
      (placarDoCodigo.n === melhor.n && placarDoCodigo.recente > melhor.recente)
    ) {
      vencedor = codigo;
      melhor = placarDoCodigo;
    }
  }
  return vencedor;
}

function estatisticas(
  registros: readonly RegistroDaEvolucao[],
): EstatisticasDaEvolucao {
  return {
    total_registros: registros.length,
    total_escolhas: registros.filter((registro) => registro.tipo === 'escolha')
      .length,
    emocao_mais_presente: maisPresente(registros, (registro) =>
      registro.emocoes.map((emocao) => emocao.emocao),
    ),
    pilar_mais_presente: maisPresente(registros, (registro) =>
      registro.pilares.map((pilar) => pilar.pilar),
    ),
  };
}

/** % Leve médio (média simples do peso_final) arredondado; null sem registros. */
function leveMedio(registros: readonly RegistroDaEvolucao[]): number | null {
  if (registros.length === 0) return null;
  const soma = registros.reduce(
    (somaParcial, registro) => somaParcial + validarPeso(registro.peso_final),
    0,
  );
  return percentuaisExibidos(soma / registros.length)?.leve ?? null;
}

/**
 * Evolução da semana (domingo a sábado) ou do mês de `referencia`, pelo
 * `dia_local`. `soEscolhas` mantém escolhas e retornos, nas estatísticas e no
 * % Leve. Diferença em pontos = % Leve inteiro do período menos o do anterior;
 * sem registros no anterior (ou no atual), "sem comparação".
 * Lança Error se alguma data for inválida.
 */
export function evolucao(
  registros: readonly RegistroDaEvolucao[],
  periodo: PeriodoDaEvolucao,
  referencia: string,
  soEscolhas = false,
): Evolucao {
  const [inicio, fim] = limites(periodo, referencia);
  const [inicioAnterior, fimAnterior] = limites(periodo, diaAnterior(inicio));
  for (const registro of registros) lerDia(registro.dia_local);
  const conjunto = soEscolhas
    ? registros.filter(
        (registro) =>
          registro.tipo === 'escolha' || registro.tipo === 'retorno',
      )
    : registros;
  const entre = (diaInicial: string, diaFinal: string) =>
    conjunto.filter(
      (registro) =>
        registro.dia_local >= diaInicial && registro.dia_local <= diaFinal,
    );
  const doPeriodo = entre(inicio, fim);
  const atual = leveMedio(doPeriodo);
  const anterior = leveMedio(entre(inicioAnterior, fimAnterior));
  return {
    inicio,
    fim,
    percentual_leve: atual,
    comparacao:
      atual === null || anterior === null
        ? { tipo: 'sem_comparacao' }
        : { tipo: 'diferenca', pontos: atual - anterior },
    estatisticas: estatisticas(doPeriodo),
  };
}
