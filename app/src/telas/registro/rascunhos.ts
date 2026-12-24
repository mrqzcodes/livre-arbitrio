import type { EmocaoMarcada } from '../../ui/seletor-de-emocoes';
import type { ParteMarcada } from '../../ui/seletor-de-pilar-e-parte';

// O registro ainda não guardado. Os pilares e as emoções seguem a ordem do
// catálogo; o prazo fica escolhido mesmo sem "É uma escolha" e só é gravado com
// ela.
export type RascunhoDoRegistro = {
  texto: string;
  pilares: ParteMarcada[];
  emocoes: EmocaoMarcada[];
  escolha: boolean;
  prazo_retorno: string;
};

export type RascunhoEmMemoria = {
  rascunho: RascunhoDoRegistro;
  // Id do registro que o rascunho continua (RG-06).
  continuacaoDe: string | null;
  // Diário em que o rascunho começou: reaberto depois, ele só é gravado nesse.
  diarioEsperado: () => Promise<string | null>;
};

export const chaveDoNovoRegistro = 'novo';

// Rascunhos por fluxo (redesenho, F2): um do Novo registro e um por escolha, no
// retorno. Só nesta memória: nunca em URL, histórico, localStorage,
// sessionStorage, IndexedDB nem log (dado de saúde). Fechar o app apaga todos.
const rascunhos = new Map<string, RascunhoEmMemoria>();
let limpezas = 0;
// Fluxos com uma gravação ainda sem resposta.
const emGravacao = new Set<string>();

// Só do Novo registro (ER-04). As continuações de retornos já guardados, à espera
// de que ele abra, e os rascunhos que elas encontraram lá, inteiros: volta primeiro
// o último que saiu.
const continuacoesDoRetorno: RascunhoEmMemoria[] = [];
const guardadosAParte: RascunhoEmMemoria[] = [];

// Chamada quando o fluxo abre. A troca de rascunho do Novo registro só acontece
// aqui: com a folha aberta, o que está na tela cobriria o que entrou.
export function lerRascunho(chave: string) {
  if (chave === chaveDoNovoRegistro) escolherONovoRegistro();
  return rascunhos.get(chave);
}

// A continuação do retorno abre logo, e o rascunho já começado volta depois que
// ela for guardada ou descartada. Enquanto ela é gravada, ainda pode falhar: ele
// espera.
function escolherONovoRegistro() {
  for (const continuacao of continuacoesDoRetorno.splice(0)) {
    const novo = rascunhos.get(chaveDoNovoRegistro);
    if (novo && foiComecado(novo)) guardadosAParte.push(novo);
    rascunhos.set(chaveDoNovoRegistro, continuacao);
  }
  while (
    guardadosAParte.length > 0 &&
    !haNovoRegistroComecado() &&
    !emGravacao.has(chaveDoNovoRegistro)
  )
    rascunhos.set(chaveDoNovoRegistro, guardadosAParte.pop()!);
}

export function receberContinuacaoDoRetorno(continuacao: RascunhoEmMemoria) {
  continuacoesDoRetorno.push(continuacao);
}

export function guardarRascunho(chave: string, rascunho: RascunhoEmMemoria) {
  rascunhos.set(chave, rascunho);
}

// Novo registro começado: tem texto, marcação, "É uma escolha" ligada ou ligação
// a outro registro. É quando há o que descartar.
export const foiComecado = ({
  rascunho: { texto, pilares, emocoes, escolha },
  continuacaoDe,
}: Pick<RascunhoEmMemoria, 'rascunho' | 'continuacaoDe'>) =>
  texto !== '' ||
  pilares.length + emocoes.length > 0 ||
  escolha ||
  continuacaoDe !== null;

// A continuação de um registro comum (RG-06) não toma o lugar de um Novo registro
// começado enquanto ele era gravado. Um rascunho vazio dá lugar a ela.
export function haNovoRegistroComecado() {
  const novo = rascunhos.get(chaveDoNovoRegistro);
  return novo !== undefined && foiComecado(novo);
}

// Descartar, ou registro apagado: o retorno de uma escolha apagada não espera.
export function apagarRascunhos(chaves: readonly string[]) {
  chaves.forEach((chave) => rascunhos.delete(chave));
  limpezas += 1;
}

// Registro apagado: a continuação dele, ainda em rascunho, fica sem a ligação
// (D-03).
export function desligarContinuacao(apagados: readonly string[]) {
  for (const emMemoria of [
    ...rascunhos.values(),
    ...continuacoesDoRetorno,
    ...guardadosAParte,
  ])
    if (emMemoria.continuacaoDe && apagados.includes(emMemoria.continuacaoDe))
      emMemoria.continuacaoDe = null;
}

// Diário apagado, nesta aba ou em outra.
export function apagarTodosOsRascunhos() {
  rascunhos.clear();
  continuacoesDoRetorno.length = 0;
  guardadosAParte.length = 0;
  emGravacao.clear();
  limpezas += 1;
}

// Sai da memória enquanto grava: quem fecha e reabre no meio não encontra o que
// já está sendo guardado. A função devolvida o repõe se a gravação falhar, a não
// ser que algo tenha sido apagado ou começado nesse tempo. Com ou sem falha, a
// gravação acaba em `encerrarGravacao`.
export function retirarRascunho(chave: string): () => void {
  const retirado = rascunhos.get(chave);
  rascunhos.delete(chave);
  emGravacao.add(chave);
  const limpezasAntes = limpezas;
  return () => {
    if (retirado && limpezas === limpezasAntes && !rascunhos.has(chave))
      rascunhos.set(chave, retirado);
  };
}

export function encerrarGravacao(chave: string) {
  emGravacao.delete(chave);
}
