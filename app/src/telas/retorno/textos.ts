import { dataDoPedido } from '../diario/pedido-do-retorno-textos';

// Textos aprovados no D-04 (docs/desenhos/D-04/LEIAME.md, "Responder o
// retorno"). A data leva o ano quando é de outro ano que o de hoje.

export const tituloDoRetorno = 'Retorno';
export const tituloDaRevisaoDoRetorno = 'Revisar retorno';
export const tituloDoRetornoGuardado = 'Retorno guardado';
export const ajudaDoRetorno =
  'Os pilares e as emoções vêm marcados da escolha. Você pode mudar.';
export const tituloDaEscolhaDoRetorno = 'Escolha deste retorno';

export const escolhaDeOrigem = (dia: string, hoje: string) =>
  `Sua escolha de ${dataDoPedido(dia, hoje)}`;

export const retornoDaEscolha = (dia: string, hoje: string) =>
  `Retorno da escolha de ${dataDoPedido(dia, hoje)}`;

// Rótulo da anotação no retorno (redesenho, passo Escrever).
export const rotuloDaAnotacaoDoRetorno = (dia: string, hoje: string) =>
  `${retornoDaEscolha(dia, hoje)} (anotação opcional)`;
