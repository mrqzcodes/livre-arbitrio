import { useEffect, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';
import { Aviso } from '../../ui/aviso';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { espaco } from '../../ui/tokens';
import { avisoDoPedidoApagado } from '../registro-aberto/textos-do-pedido';

// O painel "Registro apagado." (D-03): fica no topo da lista de onde o registro
// foi aberto. Vive só na memória, e só enquanto a pessoa está na lista: some
// quando ela sai da tela. O texto nunca carrega conteúdo de registro.

let aviso: string | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((ouvinte) => ouvinte());

export function definirAvisoDeApagado(texto: string) {
  aviso = texto;
  avisar();
}

export function limparAvisoDeApagado() {
  if (aviso === null) return;
  aviso = null;
  avisar();
}

/**
 * Para a escolha aberta (D-04): pega o aviso só se for o esperado e o tira do
 * painel global, para outras telas não o mostrarem.
 */
export function consumirAvisoDeApagado(esperado: string): string | null {
  if (aviso !== esperado) return null;
  limparAvisoDeApagado();
  return esperado;
}

/** O aviso das listas. O do pedido apagado é do registro aberto, que o consome. */
export function useAvisoDeApagado() {
  return useSyncExternalStore(
    (ouvinte) => {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },
    () => (aviso === avisoDoPedidoApagado ? null : aviso),
    () => null,
  );
}

const useEstilos = criarEstilosDoTema(() =>
  StyleSheet.create({
    caixa: { paddingHorizontal: espaco.p16, paddingTop: espaco.p16 },
  }),
);

// Painel anunciado pelo leitor de tela (role="status"). Não recebe o foco: o
// foco vai ao título da tela.
export function PainelDeAviso({ texto }: { texto: string }) {
  const estilos = useEstilos();
  return (
    <View accessible role="status" style={estilos.caixa}>
      <Aviso icone="feito" texto={texto} />
    </View>
  );
}

// O foco vai ao título da tela (ver `useAvisoDeApagado` em tela-do-diario.tsx).
export function AvisoDeApagado() {
  const texto = useAvisoDeApagado();
  // Ao sair da lista, o painel some.
  useEffect(() => limparAvisoDeApagado, []);
  if (!texto) return null;
  return <PainelDeAviso texto={texto} />;
}
