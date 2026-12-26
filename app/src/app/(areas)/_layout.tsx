import { useEffect, useRef } from 'react';
import { Navigator, usePathname } from 'expo-router';
import { AvisoDeApagado } from '../../telas/diario/aviso-de-apagado';
import { idDoTituloAoLado } from '../../telas/registro-aberto/blocos';
import {
  diarioDaRota,
  registroDaRota,
} from '../../telas/diario/rotas-do-diario';
import { TelaDoDiario } from '../../telas/diario/tela-do-diario';
import { abreNaFolha, cobreAJanela, posicaoNaBarra } from '../../ui/areas';
import { useBarraPorBaixo, useRotasDaArea } from '../../ui/caminho-da-area';
import { EstruturaDeNavegacao } from '../../ui/estrutura-de-navegacao';
import { focarTituloSeFocoPerdido } from '../../ui/foco-ao-voltar';
import { useFolha } from '../../ui/folha';
import { useLayoutDeCelular, useTresColunas } from '../../ui/layout';
import { Palco, type Cena } from '../../ui/palco';
import { barraInferior } from '../../ui/tokens';
import { TrocaDeArea } from '../../ui/troca-de-area';

// Dentro do Navigator: a folha e a área de trás saem da mesma pilha de rotas.
function AreasComFolha() {
  const folha = useFolha();
  const celular = useLayoutDeCelular();
  const coberto = abreNaFolha(usePathname());
  const barra = useBarraPorBaixo();
  const tresColunas = useTresColunas();
  const rotas = useRotasDaArea();
  const rota = rotas.at(-1);
  // A Lista, o Calendário e, com três colunas, o registro ao lado são a mesma tela,
  // com endereços próprios: uma cena só, que não remonta ao trocar de endereço. A
  // vista vem da rota guardada na cena, para não mudar enquanto a tela sai para
  // outra área.
  const diario = rota && diarioDaRota(rota, tresColunas);
  const registro = registroDaRota(rotas);
  const cenaDaRota: Partial<Cena> | undefined = diario
    ? {
        chave: 'diario',
        posicao: 0,
        desenhar: () => <TelaDoDiario {...diario} coberto={coberto} />,
      }
    : registro && {
        posicao: posicaoNaBarra(registro.origem),
        porCima: registro.altura,
        cobreORodape: true,
      };
  const aoLadoDaLista = diario?.aoLado && !coberto ? diario.origem : undefined;
  return (
    <EstruturaDeNavegacao
      folha={folha}
      caminhoMarcado={celular ? barra.caminho : aoLadoDaLista}
      barraPorBaixo={barra.porBaixo}
    >
      <TrocaDeArea
        comFolha={folha.desenho !== null}
        cenaDaRota={cenaDaRota}
        rodape={celular && barra.porBaixo ? barraInferior.altura : 0}
        aoAssentar={barra.aoAssentar}
      />
      <AvisoDeApagado />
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
              porCima: 1,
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
  const tresColunas = useTresColunas();
  // Ao mudar de tela, se o foco se perdeu, ele vai ao título da tela nova
  // (WCAG 2.4.3); vale também ao sair do modo vitrine, quando o menu volta, e
  // quando a janela muda de largura e o registro passa para o lado da lista.
  const anterior = useRef({ caminho, tresColunas });
  useEffect(() => {
    const antes = anterior.current;
    if (antes.caminho === caminho && antes.tresColunas === tresColunas) return;
    // Ao abrir e ao fechar a folha do registro, quem cuida do foco é ela.
    const comFolha = abreNaFolha(antes.caminho) || abreNaFolha(caminho);
    anterior.current = { caminho, tresColunas };
    return comFolha
      ? undefined
      : focarTituloSeFocoPerdido(
          caminho === '/registro' && tresColunas
            ? `#${idDoTituloAoLado}`
            : undefined,
        );
  }, [caminho, tresColunas]);
  // O Navigator guarda a rota e fica sempre montado; a tela é desenhada pelo
  // Palco, pela TrocaDeArea ou pela Folha. Sem ele, o Slot é o próprio navegador:
  // ao sair da tela durante a leitura, perdia a rota escolhida (VF-22).
  return (
    <Navigator>
      <AreasOuVitrine />
    </Navigator>
  );
}
