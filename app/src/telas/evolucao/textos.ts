import type { PeriodoDaEvolucao } from '@livre-arbitrio/dominio';

// Todos os textos da Evolução (MD-04) num só lugar, aprovados pelo Eli em
// 15/12/2026 (comentários da issue #33).

export const titulo = 'Evolução';

export const nomesDoPeriodo: Record<PeriodoDaEvolucao, string> = {
  semana: 'Semana',
  mes: 'Mês',
};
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
// Leitor de tela do traço de emoção e pilar sem registros.
export const estatisticaSemValor = 'Sem registros';
export const traco = '—';

export const rotuloDoPeriodoAnterior: Record<PeriodoDaEvolucao, string> = {
  semana: 'Semana anterior',
  mes: 'Mês anterior',
};

export const rotuloDoPeriodoAtual: Record<PeriodoDaEvolucao, string> = {
  semana: 'Esta semana',
  mes: 'Este mês',
};

export const rotuloLeve = (percentual: number) => `Leve ${percentual}%`;
export const rotuloPesado = (percentual: number) => `Pesado ${percentual}%`;

// O percentual conta e o resto da frase entra com fade: ficam separados.
export const percentual = (numero: number) => `${numero}%`;
export const complementoDoDestaque: Record<PeriodoDaEvolucao, string> = {
  semana: 'Leve nesta semana',
  mes: 'Leve neste mês',
};
export const destaque = (periodo: PeriodoDaEvolucao, percentualLeve: number) =>
  `${percentual(percentualLeve)} ${complementoDoDestaque[periodo]}`;

export function diferenca(periodo: PeriodoDaEvolucao, pontos: number): string {
  const anterior =
    periodo === 'semana' ? 'na semana anterior' : 'no mês anterior';
  if (pontos === 0) {
    return `Mesmo percentual Leve que ${anterior}.`;
  }
  const quantidade = Math.abs(pontos);
  const unidade = quantidade === 1 ? 'ponto' : 'pontos';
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
