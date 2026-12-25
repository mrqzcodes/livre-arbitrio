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
// Gravações ainda sem resposta, cada uma pela função que devolve o rascunho: pode
// haver mais de uma por fluxo.
type Gravacao = {
  chave: string;
  retirado: RascunhoEmMemoria | undefined;
  // A folha foi aberta de novo enquanto gravava: o lugar é do que se escreve nela.
  reaberta: boolean;
};
const gravacoes = new Map<() => void, Gravacao>();

// Rascunhos inteiros que perderam o lugar no fluxo deles, para a continuação do
// retorno (ER-04) ou para o que foi escrito enquanto uma gravação falhava (RG-07):
// volta primeiro o último que saiu.
const guardadosAParte = new Map<string, RascunhoEmMemoria[]>();
// Só do Novo registro (ER-04): as continuações de retornos já guardados, à espera
// de que ele abra.
const continuacoesDoRetorno: RascunhoEmMemoria[] = [];

function guardarAParte(chave: string, emMemoria: RascunhoEmMemoria) {
  guardadosAParte.set(chave, [
    ...(guardadosAParte.get(chave) ?? []),
    emMemoria,
  ]);
}

// Chamada quando o fluxo abre. A troca de rascunho só acontece aqui: com a folha
// aberta, o que está na tela cobriria o que entrou. O que está sendo gravado ainda
// pode falhar e voltar: até lá, nada toma o lugar dele.
export function lerRascunho(chave: string) {
  const gravacoesDaChave = [...gravacoes.values()].filter(
    (gravacao) => gravacao.chave === chave,
  );
  for (const gravacao of gravacoesDaChave) gravacao.reaberta = true;
  if (gravacoesDaChave.length === 0) escolherRascunho(chave);
  return rascunhos.get(chave);
}

// A continuação do retorno abre logo, e o rascunho já começado volta depois que
// ela for guardada ou descartada.
function escolherRascunho(chave: string) {
  if (chave === chaveDoNovoRegistro)
    for (const continuacao of continuacoesDoRetorno.splice(0)) {
      const novo = rascunhos.get(chave);
      if (novo && foiComecado(chave, novo)) guardarAParte(chave, novo);
      rascunhos.set(chave, continuacao);
    }
  const aParte = guardadosAParte.get(chave) ?? [];
  while (aParte.length > 0 && !haRascunhoComecado(chave))
    rascunhos.set(chave, aParte.pop()!);
}

export function receberContinuacaoDoRetorno(continuacao: RascunhoEmMemoria) {
  continuacoesDoRetorno.push(continuacao);
}

export function guardarRascunho(chave: string, rascunho: RascunhoEmMemoria) {
  rascunhos.set(chave, rascunho);
}

// Novo registro começado: tem texto, marcação, "É uma escolha" ligada ou ligação
// a outro registro. No retorno, as marcações vêm da escolha: só o texto é da
// pessoa. É quando há o que descartar.
export const foiComecado = (
  chave: string,
  {
    rascunho: { texto, pilares, emocoes, escolha },
    continuacaoDe,
  }: Pick<RascunhoEmMemoria, 'rascunho' | 'continuacaoDe'>,
) =>
  texto !== '' ||
  (chave === chaveDoNovoRegistro &&
    (pilares.length + emocoes.length > 0 || escolha || continuacaoDe !== null));

function haRascunhoComecado(chave: string) {
  const emMemoria = rascunhos.get(chave);
  return emMemoria !== undefined && foiComecado(chave, emMemoria);
}

// A continuação de um registro comum (RG-06) não toma o lugar de um Novo registro
// começado enquanto ele era gravado. Um rascunho vazio dá lugar a ela.
export const haNovoRegistroComecado = () =>
  haRascunhoComecado(chaveDoNovoRegistro);

// Só o da folha: outro do mesmo fluxo, ainda sendo gravado ou guardado à parte,
// volta depois.
export function descartarRascunho(chave: string) {
  rascunhos.delete(chave);
}

// Registro apagado: o retorno de uma escolha apagada não espera nem volta.
export function apagarRascunhos(chaves: readonly string[]) {
  for (const chave of chaves) {
    rascunhos.delete(chave);
    guardadosAParte.delete(chave);
  }
  for (const [devolver, { chave }] of gravacoes)
    if (chaves.includes(chave)) gravacoes.delete(devolver);
}

// Registro apagado: a continuação dele, ainda em rascunho, fica sem a ligação
// (D-03).
export function desligarContinuacao(apagados: readonly string[]) {
  for (const emMemoria of [
    ...rascunhos.values(),
    ...continuacoesDoRetorno,
    ...[...guardadosAParte.values()].flat(),
    ...[...gravacoes.values()].map(({ retirado }) => retirado),
  ])
    if (emMemoria?.continuacaoDe && apagados.includes(emMemoria.continuacaoDe))
      emMemoria.continuacaoDe = null;
}

// Diário apagado, nesta aba ou em outra.
export function apagarTodosOsRascunhos() {
  rascunhos.clear();
  continuacoesDoRetorno.length = 0;
  guardadosAParte.clear();
  gravacoes.clear();
}

// Sai da memória enquanto grava: quem fecha e reabre no meio não encontra o que
// já está sendo guardado. A função devolvida o repõe se a gravação falhar, a não
// ser que ele tenha sido apagado ou descartado nesse tempo; se o lugar já é de
// outro, ele espera à parte. Com ou sem falha, a gravação acaba em
// `encerrarGravacao`.
export function retirarRascunho(chave: string): () => void {
  const gravacao: Gravacao = {
    chave,
    retirado: rascunhos.get(chave),
    reaberta: false,
  };
  rascunhos.delete(chave);
  const devolver = () => {
    const { retirado, reaberta } = gravacao;
    if (!gravacoes.delete(devolver) || !retirado) return;
    if (reaberta || rascunhos.has(chave)) guardarAParte(chave, retirado);
    else rascunhos.set(chave, retirado);
  };
  gravacoes.set(devolver, gravacao);
  return devolver;
}

// A pessoa mudou, na mesma folha, o que já está sendo gravado: se a gravação
// falhar, é isto que volta.
export function mudarOQueSeGrava(
  devolver: () => void,
  emMemoria: RascunhoEmMemoria,
) {
  const gravacao = gravacoes.get(devolver);
  if (gravacao) gravacao.retirado = emMemoria;
}

export function encerrarGravacao(devolver: () => void) {
  gravacoes.delete(devolver);
}
