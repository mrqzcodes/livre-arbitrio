import { dataDoPedido } from '../diario/pedido-do-retorno-textos';

// Textos aprovados no D-04 (docs/desenhos/D-04/LEIAME.md, "Escolha aberta" e
// "Apagar o pedido de retorno"). A data leva o ano quando é de outro ano.

export const rotuloAguardando = 'Aguardando preenchimento do retorno';
export const rotuloSemRetorno = 'Sem retorno';
export const textoDoPedidoApagado = 'O pedido de retorno foi apagado.';
export const rotuloResponder = 'Responder';
export const rotuloResponderAntes = 'Responder antes do prazo';
export const rotuloApagarPedidoLink = 'Apagar pedido de retorno';

export const retornoEm = (dia: string, hoje: string) =>
  `Retorno em ${dataDoPedido(dia, hoje)}`;
export const prazoAte = (dia: string, hoje: string) =>
  `Prazo: ${dataDoPedido(dia, hoje)}`;

export const tituloDaConfirmacaoDoPedido = 'Apagar o pedido de retorno?';
export const frasesDaConfirmacaoDoPedido = [
  'A escolha continua guardada, sem retorno, e o app não vai mais pedir o retorno dela.',
  'Não há como desfazer.',
];
export const botaoApagarPedido = 'Apagar pedido';
export const avisoDoPedidoApagado = 'Pedido de retorno apagado.';

// Aprovado pelo Eli em 15/12/2026 (D-04).
export const erroAoApagarPedido =
  'Não foi possível apagar o pedido de retorno. Tente novamente.';
