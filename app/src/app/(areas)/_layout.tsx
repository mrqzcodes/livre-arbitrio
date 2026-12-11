import { Slot, usePathname } from 'expo-router';
import { EstruturaDeNavegacao } from '../../ui/estrutura-de-navegacao';
import { FaixaLigada } from '../../ui/faixa-ligada';

// Meu diário e suas abas não mostram a faixa das baterias (decisão do Eli em
// 05/12/2026, apesar da p. 16 do guia). A Linha do tempo rola pela própria
// lista virtualizada (MD-01).
export default function LayoutDasAreas() {
  const caminho = usePathname();
  const emMeuDiario =
    caminho === '/meu-diario' || caminho.startsWith('/meu-diario/');
  const emLinhaDoTempo =
    caminho === '/meu-diario' || caminho === '/meu-diario/linha-do-tempo';
  return (
    <EstruturaDeNavegacao
      faixa={emMeuDiario ? undefined : <FaixaLigada />}
      rolagemPropria={emLinhaDoTempo}
    >
      <Slot />
    </EstruturaDeNavegacao>
  );
}
