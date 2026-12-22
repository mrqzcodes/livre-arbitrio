import { useEffect, useRef } from 'react';
import { Navigator, Slot, usePathname } from 'expo-router';
import { abreNaFolha } from '../../ui/areas';
import { EstruturaDeNavegacao } from '../../ui/estrutura-de-navegacao';
import { focarTituloSeFocoPerdido } from '../../ui/foco-ao-voltar';
import { useFolha } from '../../ui/folha';
import { TrocaDeArea } from '../../ui/troca-de-area';

// Dentro do Navigator: a folha e a área de trás saem da mesma pilha de rotas.
function AreasComFolha() {
  const folha = useFolha();
  return (
    <EstruturaDeNavegacao folha={folha}>
      <TrocaDeArea comFolha={folha.desenho !== null} />
    </EstruturaDeNavegacao>
  );
}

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
    // Ao abrir e ao fechar a folha do registro, quem cuida do foco é ela.
    const comFolha = abreNaFolha(anterior.current) || abreNaFolha(caminho);
    anterior.current = caminho;
    return comFolha ? undefined : focarTituloSeFocoPerdido();
  }, [caminho]);
  // O Navigator guarda a rota e fica sempre montado; a tela é desenhada pelo
  // Slot, pela TrocaDeArea ou pela Folha. Sem ele, o Slot é o próprio navegador:
  // ao sair da tela durante a leitura, perdia a rota escolhida (VF-22).
  return (
    <Navigator>
      {caminho === '/modo-vitrine' ? (
        // Modo vitrine: tela cheia do app, sem menu, barra nem faixa (PV-02).
        <Slot />
      ) : (
        <AreasComFolha />
      )}
    </Navigator>
  );
}
