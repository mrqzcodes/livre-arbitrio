import { useEffect, useRef } from 'react';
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
  // Ao sair do modo vitrine o menu volta ao DOM: o foco vai à área principal.
  const anterior = useRef(caminho);
  useEffect(() => {
    const veioDaVitrine = anterior.current === '/modo-vitrine';
    anterior.current = caminho;
    if (!veioDaVitrine || typeof document === 'undefined') return;
    const principal = document.querySelector<HTMLElement>('[role="main"]');
    principal?.setAttribute('tabindex', '-1');
    principal?.focus({ preventScroll: true });
  }, [caminho]);
  // Modo vitrine: tela cheia do app, sem menu, cabeçalho nem faixa (PV-02).
  if (caminho === '/modo-vitrine') return <Slot />;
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
