import { useEffect, useRef } from 'react';
import { Navigator, Slot, usePathname } from 'expo-router';
import { EstruturaDeNavegacao } from '../../ui/estrutura-de-navegacao';
import { focarTituloSeFocoPerdido } from '../../ui/foco-ao-voltar';
import { FaixaDaLeitura, useLeituraDaFaixa } from '../../ui/faixa-ligada';
import { useLayoutDeCelular } from '../../ui/layout';

// Meu diário e suas abas não mostram a faixa das baterias (decisão do Eli em
// 05/12/2026, apesar da p. 16 do guia). A Linha do tempo rola pela própria
// lista virtualizada (MD-01).
export default function LayoutDasAreas() {
  const caminho = usePathname();
  const emMeuDiario =
    caminho === '/meu-diario' || caminho.startsWith('/meu-diario/');
  // No celular a faixa e a área entram juntas, quando a primeira leitura do
  // diário chega (VF-20). Meu diário não tem a faixa e não espera; no
  // computador a faixa fica na tela e a área não espera por esta leitura.
  const emCelular = useLayoutDeCelular();
  const leitura = useLeituraDaFaixa(emCelular && caminho !== '/modo-vitrine');
  const conteudoPronto =
    !emCelular || emMeuDiario || leitura.estado !== 'carregando';
  // Ao mudar de tela, se o foco se perdeu, ele vai ao título da tela nova
  // (WCAG 2.4.3); vale também ao sair do modo vitrine, quando o menu volta. Só
  // com a área já na tela: antes disso não há título para receber o foco.
  const anterior = useRef(caminho);
  useEffect(() => {
    if (!conteudoPronto || anterior.current === caminho) return;
    anterior.current = caminho;
    return focarTituloSeFocoPerdido();
  }, [caminho, conteudoPronto]);
  const emLinhaDoTempo =
    caminho === '/meu-diario' || caminho === '/meu-diario/linha-do-tempo';
  // O Navigator guarda a rota e fica sempre montado; o Slot só desenha a tela.
  // Sem ele, o Slot é o próprio navegador: ao sair da tela durante a leitura,
  // perdia a rota escolhida e voltava em Pilares (VF-22).
  return (
    <Navigator>
      {caminho === '/modo-vitrine' ? (
        // Modo vitrine: tela cheia do app, sem menu, cabeçalho nem faixa (PV-02).
        <Slot />
      ) : (
        <EstruturaDeNavegacao
          faixa={emMeuDiario ? undefined : <FaixaDaLeitura leitura={leitura} />}
          conteudoPronto={conteudoPronto}
          rolagemPropria={emLinhaDoTempo}
        >
          <Slot />
        </EstruturaDeNavegacao>
      )}
    </Navigator>
  );
}
