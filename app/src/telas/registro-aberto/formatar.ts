import type {
  PercentuaisExibidos,
  TipoRegistro,
} from '@livre-arbitrio/dominio';
import type { Registro } from '../../dados/repositorio';
import { dataCompleta, diaPorExtenso, horario } from '../diario/agrupar';

export const nomesDoTipo: Record<TipoRegistro, string> = {
  vivencia: 'Vivência',
  escolha: 'Escolha',
  retorno: 'Retorno',
};

/** "Sexta-feira, 20 de novembro de 2026 · 09h20" (D-03). */
export function diaEHoraCompletos(registro: Registro): string {
  return `${dataCompleta(new Date(registro.criado_em))} · ${horario(registro.criado_em)}`;
}

/** "27 de novembro, 18h10" (cartões ligados e resumo da confirmação). */
export function diaEHoraCurtos(registro: Registro): string {
  return `${diaPorExtenso(registro.dia_local)}, ${horario(registro.criado_em)}`;
}

/** "Retorno · 27 de novembro, 18h10". */
export function tipoDiaEHora(registro: Registro): string {
  return `${nomesDoTipo[registro.tipo]} · ${diaEHoraCurtos(registro)}`;
}

/** "Leve 85%, Pesado 15%", o formato do nome do dia no Calendário (domínio). */
export const nomeDoPeso = ({ leve, pesado }: PercentuaisExibidos) =>
  `Leve ${leve}%, Pesado ${pesado}%`;

/**
 * Junta o que se vê num nome para o leitor de tela, com a pontuação do sistema
 * (VF-21): o texto da pessoa não precisa terminar em ponto para haver pausa, e o
 * que já termina em pontuação não ganha outro ponto.
 */
export const emFrases = (blocos: string[]) =>
  blocos
    .map((bloco) => (/[.!?…]$/.test(bloco) ? bloco : `${bloco}.`))
    .join(' ');
