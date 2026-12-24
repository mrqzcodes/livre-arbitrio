import { useEffect, useRef } from 'react';
import { Navigator, usePathname } from 'expo-router';
import { abreNaFolha, cobreAJanela } from '../../ui/areas';
import { EstruturaDeNavegacao } from '../../ui/estrutura-de-navegacao';
import { focarTituloSeFocoPerdido } from '../../ui/foco-ao-voltar';
import { useFolha } from '../../ui/folha';
import { Palco } from '../../ui/palco';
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

const nomesDasCamadas = { atual: 'janela', saindo: 'janela-saindo' };

// O Modo vitrine ocupa a janela, sem menu, barra nem faixa (PV-02): entra da
// direita por cima das áreas, que recuam e só então saem (redesenho, tabela de
// movimento).
function AreasOuVitrine() {
  const { state: estado, descriptors: descritores } = Navigator.useContext();
  const rota = estado.routes[estado.index]!;
  const descritor = descritores[rota.key]!;
  return (
    <Palco
      cena={
        cobreAJanela(`/${rota.name}`)
          ? {
              chave: rota.key,
              posicao: 0,
              porCima: true,
              desenhar: () => descritor.render(),
            }
          : { chave: 'areas', posicao: 0, desenhar: () => <AreasComFolha /> }
      }
      nomes={nomesDasCamadas}
    />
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
  // Palco, pela TrocaDeArea ou pela Folha. Sem ele, o Slot é o próprio navegador:
  // ao sair da tela durante a leitura, perdia a rota escolhida (VF-22).
  return (
    <Navigator>
      <AreasOuVitrine />
    </Navigator>
  );
}
