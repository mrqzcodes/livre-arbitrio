import { diaPorExtenso } from './agrupar';

// Textos aprovados no D-04 (docs/desenhos/D-04/LEIAME.md, "Pedido em Meu
// diário"). A data leva o ano quando é de outro ano que o de hoje.

export const tituloDoPedido = 'Como foram suas escolhas?';
export const rotuloResponder = 'Responder';
export const rotuloAgoraNao = 'Agora não';

/** "18 de novembro" ou, em outro ano, "18 de novembro de 2025". */
export function dataDoPedido(dia: string, hoje: string): string {
  return dia.slice(0, 4) === hoje.slice(0, 4)
    ? diaPorExtenso(dia)
    : `${diaPorExtenso(dia)} de ${dia.slice(0, 4)}`;
}

export const escolhaDe = (dia: string, hoje: string) =>
  `Sua escolha de ${dataDoPedido(dia, hoje)}`;

export const prazoDe = (dia: string, hoje: string) =>
  `Prazo: ${dataDoPedido(dia, hoje)}`;

export const outrasEscolhas = (quantas: number) =>
  `Mais ${quantas} ${quantas === 1 ? 'escolha aguardando' : 'escolhas aguardando'} preenchimento do retorno`;
