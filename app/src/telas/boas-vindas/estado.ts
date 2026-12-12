import { useSyncExternalStore } from 'react';

// Estado das boas-vindas, em memória (D-07). A marca de vista fica no
// IndexedDB (`boas_vindas_vista`); aqui fica só o que a tela e o portão do
// layout precisam saber agora.
// - lendo: a marca ainda está sendo lida (não se mostra nada, para não piscar);
// - mostrar: as boas-vindas aparecem no lugar da área pedida;
// - passar: a área pedida aparece.
export type Fase = 'lendo' | 'mostrar' | 'passar';

let fase: Fase = 'lendo';
let avisoDeApagado = false;
// "Começar" foi tocado: o portão leva a Meu diário depois que a área aparece.
let idaAoDiario = false;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((o) => o());

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

export const useFase = () =>
  useSyncExternalStore(
    assinar,
    () => fase,
    () => 'lendo' as Fase,
  );

export const lerFase = () => fase;

export function definirFase(nova: Fase) {
  if (fase === nova) return;
  fase = nova;
  avisar();
}

export function comecarOUso() {
  idaAoDiario = true;
  definirFase('passar');
}

export function consumirIdaAoDiario() {
  const ida = idaAoDiario;
  idaAoDiario = false;
  return ida;
}

/**
 * Para a PD-05 chamar depois de `apagarDiario`: liga o aviso "O diário foi
 * apagado deste aparelho." e leva a pessoa de volta às boas-vindas. O aviso é
 * consumido ao ser mostrado e vive só na memória: não volta num recarregamento.
 */
export function definirAvisoDeDiarioApagado() {
  avisoDeApagado = true;
  fase = 'mostrar';
  avisar();
}

export const haAvisoDeApagado = () => avisoDeApagado;

export function consumirAvisoDeDiarioApagado() {
  avisoDeApagado = false;
}

/** Só para os testes. */
export function reiniciarBoasVindas() {
  fase = 'lendo';
  avisoDeApagado = false;
  idaAoDiario = false;
  avisar();
}
