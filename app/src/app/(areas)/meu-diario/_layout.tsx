import { Slot } from 'expo-router';

// O topo de Meu diário (título, cartão e abas) vem de CabecalhoDoDiario, que
// cada aba desenha: na Linha do tempo ele é o cabeçalho da lista virtualizada.
export default function LayoutDoDiario() {
  return <Slot />;
}
