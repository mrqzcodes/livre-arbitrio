import { Slot, usePathname } from 'expo-router';
import { EstruturaDeNavegacao } from '../../ui/estrutura-de-navegacao';
import { FaixaLigada } from '../../ui/faixa-ligada';

// Meu diário e suas abas não mostram a faixa das baterias (decisão do Eli em
// 05/12/2026, apesar da p. 16 do guia).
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
