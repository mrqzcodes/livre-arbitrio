import { useEffect, useRef } from 'react';
import { Slot, usePathname } from 'expo-router';
import { EstruturaDeNavegacao } from '../../ui/estrutura-de-navegacao';
import { focarTituloSeFocoPerdido } from '../../ui/foco-ao-voltar';
import { FaixaLigada } from '../../ui/faixa-ligada';

// Meu diário e suas abas não mostram a faixa das baterias (decisão do Eli em
// 05/12/2026, apesar da p. 16 do guia). A Linha do tempo rola pela própria
// lista virtualizada (MD-01).
export default function LayoutDasAreas() {
  const caminho = usePathname();
  const emMeuDiario =
    caminho === '/meu-diario' || caminho.startsWith('/meu-diario/');
  // Ao mudar de tela, se o foco se perdeu, ele vai ao título da tela nova
  // (WCAG 2.4.3); vale também ao sair do modo vitrine, quando o menu volta.
  const anterior = useRef(caminho);
  useEffect(() => {
    if (anterior.current === caminho) return;
    anterior.current = caminho;
    return focarTituloSeFocoPerdido();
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
