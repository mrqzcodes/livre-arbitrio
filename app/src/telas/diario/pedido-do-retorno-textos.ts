import { diaPorExtenso } from './agrupar';

// Textos do pedido de retorno em Meu diário: a pergunta é do redesenho (T1, Eli,
// 18/12/2026); "Responder" e o prazo (revisão do registro) vêm do D-04. A data
// leva o ano quando é de outro ano que o de hoje.

export const rotuloResponder = 'Responder';

/** "18 de novembro" ou, em outro ano, "18 de novembro de 2025". */
export function dataDoPedido(dia: string, hoje: string): string {
  return dia.slice(0, 4) === hoje.slice(0, 4)
    ? diaPorExtenso(dia)
    : `${diaPorExtenso(dia)} de ${dia.slice(0, 4)}`;
}

export const perguntaDoPedido = (dia: string, hoje: string) =>
  `Como foi sua escolha de ${dataDoPedido(dia, hoje)}?`;

export const prazoDe = (dia: string, hoje: string) =>
  `Prazo: ${dataDoPedido(dia, hoje)}`;
