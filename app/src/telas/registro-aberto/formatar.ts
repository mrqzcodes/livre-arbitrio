import type { TipoRegistro } from '@livre-arbitrio/dominio';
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
