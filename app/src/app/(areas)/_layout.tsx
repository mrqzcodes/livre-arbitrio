import { useEffect, useRef } from 'react';
import { Navigator, Slot, usePathname } from 'expo-router';
import { EstruturaDeNavegacao } from '../../ui/estrutura-de-navegacao';
import { focarTituloSeFocoPerdido } from '../../ui/foco-ao-voltar';
import { TrocaDeArea } from '../../ui/troca-de-area';

// No celular nenhuma área mostra a faixa das baterias (decisão do Eli,
// 18/12/2026): as baterias ficam no Diário e no Modo vitrine. No computador a
// faixa é da tela (Calendário, Evolução e Pilares).
export default function LayoutDasAreas() {
  const caminho = usePathname();
  // Ao mudar de tela, se o foco se perdeu, ele vai ao título da tela nova
  // (WCAG 2.4.3); vale também ao sair do modo vitrine, quando o menu volta.
  const anterior = useRef(caminho);
  useEffect(() => {
    if (anterior.current === caminho) return;
    anterior.current = caminho;
    return focarTituloSeFocoPerdido();
  }, [caminho]);
  // O Navigator guarda a rota e fica sempre montado; a tela é desenhada pelo
  // Slot ou pela TrocaDeArea. Sem ele, o Slot é o próprio navegador: ao sair da
  // tela durante a leitura, perdia a rota escolhida (VF-22).
  return (
    <Navigator>
      {caminho === '/modo-vitrine' ? (
        // Modo vitrine: tela cheia do app, sem menu, barra nem faixa (PV-02).
        <Slot />
      ) : (
        <EstruturaDeNavegacao>
          <TrocaDeArea />
        </EstruturaDeNavegacao>
      )}
    </Navigator>
  );
}
