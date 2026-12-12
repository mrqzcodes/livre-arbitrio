import type { PeriodoDaEvolucao } from '@livre-arbitrio/dominio';

// Todos os textos da Evolução (MD-04) num só lugar. Os marcados PENDENTE ainda
// não foram aprovados: valor de trabalho, a trocar quando o Eli decidir.

export const nomesDoPeriodo: Record<PeriodoDaEvolucao, string> = {
  semana: 'Semana',
  mes: 'Mês',
};

// PENDENTE: texto não aprovado (#33)
export const nomeDoGrupoDePeriodo = 'Período';

export const tituloDaSecao = 'Peso por período';
export const rotuloSoEscolhas = 'Só escolhas';
export const descricaoSoEscolhas = 'Inclui os retornos.';
export const tituloDasEstatisticas = 'Estatísticas';
export const semRegistros = 'Sem registros';

export const rotulosDasEstatisticas = {
  registros: 'Registros',
  escolhas: 'Escolhas',
  emocao: 'Emoção mais presente',
  pilar: 'Pilar mais presente',
} as const;

// PENDENTE: texto não aprovado (#33)
// Leitor de tela do traço de emoção e pilar sem registros.
export const estatisticaSemValor = 'Sem registros';
export const traco = '—';

export const rotuloDoPeriodoAnterior: Record<PeriodoDaEvolucao, string> = {
  semana: 'Semana anterior',
  // PENDENTE: texto não aprovado (#33)
  mes: 'Mês anterior',
};

export const rotuloDoPeriodoAtual: Record<PeriodoDaEvolucao, string> = {
  semana: 'Esta semana',
  // PENDENTE: texto não aprovado (#33)
  mes: 'Este mês',
};

export const rotuloLeve = (percentual: number) => `Leve ${percentual}%`;
export const rotuloPesado = (percentual: number) => `Pesado ${percentual}%`;

export function destaque(
  periodo: PeriodoDaEvolucao,
  percentualLeve: number,
): string {
  return periodo === 'semana'
    ? `${percentualLeve}% Leve nesta semana`
    : // PENDENTE: texto não aprovado (#33)
      `${percentualLeve}% Leve neste mês`;
}

export function diferenca(periodo: PeriodoDaEvolucao, pontos: number): string {
  const anterior =
    periodo === 'semana' ? 'na semana anterior' : 'no mês anterior';
  if (pontos === 0) {
    // PENDENTE: texto não aprovado (#33)
    return `Mesmo percentual Leve que ${anterior}.`;
  }
  const quantidade = Math.abs(pontos);
  const unidade = quantidade === 1 ? 'ponto' : 'pontos';
  // PENDENTE: texto não aprovado (#33) ("a menos", singular e mês)
  const sentido = pontos > 0 ? 'a mais' : 'a menos';
  return `${quantidade} ${unidade} ${sentido} que ${anterior}.`;
}

export const semComparacao: Record<PeriodoDaEvolucao, string> = {
  semana: 'Sem comparação: a semana anterior não tem registros.',
  mes: 'Sem comparação: o mês anterior não tem registros.',
};

export const periodoVazio: Record<PeriodoDaEvolucao, string> = {
  semana: 'Nenhum registro nesta semana.',
  mes: 'Nenhum registro neste mês.',
};
