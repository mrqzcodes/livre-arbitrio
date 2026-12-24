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

export const lerRascunho = (chave: string) => rascunhos.get(chave);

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

// A continuação, de um registro comum (RG-06) ou de um retorno (ER-04), não toma o
// lugar de um Novo registro já começado. Um rascunho vazio dá lugar a ela.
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
  const novo = rascunhos.get(chaveDoNovoRegistro);
  if (novo?.continuacaoDe && apagados.includes(novo.continuacaoDe))
    rascunhos.set(chaveDoNovoRegistro, { ...novo, continuacaoDe: null });
}

// Diário apagado, nesta aba ou em outra.
export function apagarTodosOsRascunhos() {
  rascunhos.clear();
  limpezas += 1;
}

// Sai da memória enquanto grava: quem fecha e reabre no meio não encontra o que
// já está sendo guardado. A função devolvida o repõe se a gravação falhar, a não
// ser que algo tenha sido apagado ou começado nesse tempo.
export function retirarRascunho(chave: string): () => void {
  const retirado = rascunhos.get(chave);
  rascunhos.delete(chave);
  const limpezasAntes = limpezas;
  return () => {
    if (retirado && limpezas === limpezasAntes && !rascunhos.has(chave))
      rascunhos.set(chave, retirado);
  };
}
