import { lerDia } from '@livre-arbitrio/dominio';
import { diaLocalDe } from '../../dados/dia-local';
import type { RegistroCompleto } from '../../dados/repositorio';

// Só apresentação da lista: ordenar por dia e escrever o rótulo. Nenhuma regra
// do domínio é refeita aqui.

export type ItemDaLinha = {
  chave: string;
  dados: RegistroCompleto;
  // Só no primeiro registro de cada dia: o título do dia para o leitor de tela.
  rotuloDoDia?: string;
};

const meses = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

const diasDaSemana = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

// Dia na margem da lista (redesenho, V2).
const diasNaMargem = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** Dia do mês e dia da semana abreviado, a partir de AAAA-MM-DD. */
export function diaNaMargem(dia: string): { numero: number; semana: string } {
  const [ano, mes, diaDoMes] = lerDia(dia);
  return {
    numero: diaDoMes,
    semana: diasNaMargem[new Date(ano, mes - 1, diaDoMes).getDay()]!,
  };
}

/** "20 de novembro", a partir de AAAA-MM-DD. */
export function diaPorExtenso(dia: string): string {
  const [, mes, diaDoMes] = lerDia(dia);
  return `${diaDoMes} de ${meses[mes - 1]}`;
}

/** "Sexta-feira, 20 de novembro de 2026" (linha acima do título, p. 11). */
export function dataCompleta(data: Date): string {
  return `${diasDaSemana[data.getDay()]}, ${data.getDate()} de ${
    meses[data.getMonth()]
  } de ${data.getFullYear()}`;
}

function diaAnterior(dia: string): string {
  const [ano, mes, diaDoMes] = lerDia(dia);
  return diaLocalDe(new Date(ano, mes - 1, diaDoMes - 1));
}

/** "Hoje, 20 de novembro", "Ontem, 19 de novembro", "18 de novembro" ou, em outro ano, "18 de novembro de 2025". */
export function rotuloDoDia(dia: string, hoje: string): string {
  if (dia === hoje) return `Hoje, ${diaPorExtenso(dia)}`;
  if (dia === diaAnterior(hoje)) return `Ontem, ${diaPorExtenso(dia)}`;
  // Dia de outro ano mostra o ano (decisão do Eli, #30).
  const comAno = dia.slice(0, 4) !== hoje.slice(0, 4);
  return comAno
    ? `${diaPorExtenso(dia)} de ${dia.slice(0, 4)}`
    : diaPorExtenso(dia);
}

/** "09h20", no fuso do aparelho. */
export function horario(criadoEm: string): string {
  const data = new Date(criadoEm);
  const doisDigitos = (numero: number) => String(numero).padStart(2, '0');
  return `${doisDigitos(data.getHours())}h${doisDigitos(data.getMinutes())}`;
}

/**
 * Lista plana para a lista virtualizada, do mais recente para o mais antigo. O
 * primeiro registro de cada dia leva o título do dia.
 */
export function agruparPorDia(
  registros: readonly RegistroCompleto[],
  hoje: string,
): ItemDaLinha[] {
  // Ordem decrescente: o mais novo primeiro.
  const ordenados = [...registros].sort(
    (registroAnterior, registroSeguinte) =>
      registroSeguinte.registro.dia_local.localeCompare(
        registroAnterior.registro.dia_local,
      ) ||
      registroSeguinte.registro.criado_em.localeCompare(
        registroAnterior.registro.criado_em,
      ) ||
      registroSeguinte.registro.id.localeCompare(registroAnterior.registro.id),
  );
  return ordenados.map((dados, posicao) => {
    const dia = dados.registro.dia_local;
    const abreODia = dia !== ordenados[posicao - 1]?.registro.dia_local;
    return {
      chave: `registro-${dados.registro.id}`,
      dados,
      ...(abreODia ? { rotuloDoDia: rotuloDoDia(dia, hoje) } : {}),
    };
  });
}
