import { Slot, usePathname } from 'expo-router';
import { EstruturaDeNavegacao } from '../../ui/estrutura-de-navegacao';
import { FaixaLigada } from '../../ui/faixa-ligada';

// Em Meu diário a faixa fica logo antes das abas (guia p. 16): quem a desenha
// é o layout da própria área, para não aparecer duas vezes.
export default function LayoutDasAreas() {
  const caminho = usePathname();
  const emMeuDiario =
    caminho === '/meu-diario' || caminho.startsWith('/meu-diario/');
  return (
    <EstruturaDeNavegacao faixa={emMeuDiario ? undefined : <FaixaLigada />}>
      <Slot />
    </EstruturaDeNavegacao>
  );
}
