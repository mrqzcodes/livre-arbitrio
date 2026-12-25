import { Navigator } from 'expo-router';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { abrePorCima, posicaoNaBarra } from './areas';
import { useCaminhoDaArea, useRotasDaArea } from './caminho-da-area';
import { useLayoutDeCelular, useTresColunas } from './layout';
import { Palco, type Cena } from './palco';

const estilos = StyleSheet.create({ tela: { flex: 1 } });

const nomesDasCamadas = { atual: 'tela-da-area', saindo: 'tela-saindo' };

// Quem tem lista virtualizada rola por conta própria (Escolhas): a página só
// reserva a altura, senão a lista perderia a virtualização dentro do ScrollView.
function Rolagem({
  propria,
  children,
}: {
  propria: boolean;
  children: ReactNode;
}) {
  return propria ? (
    <View style={estilos.tela}>{children}</View>
  ) : (
    <ScrollView>{children}</ScrollView>
  );
}

const temRolagemPropria = (caminho: string) =>
  caminho === '/escolhas-e-retornos';

type Props = {
  comFolha: boolean;
  // O que a tela da rota sabe da própria cena, no lugar do que vale para todas.
  cenaDaRota?: Partial<Cena>;
  rodape?: number;
  aoAssentar?: () => void;
};

// Troca de área na barra (redesenho, tabela de movimento): a tela inteira
// desliza na ordem da barra, a antiga sai e a nova entra, e a barra fica
// parada. Só no celular, entre áreas da barra. Pilares entra por cima de Mais, que
// recua; o registro, por cima da lista, também no computador enquanto ocupa a tela
// inteira (RD-09). Com a folha do registro ou o Modo vitrine aberto, a área continua
// sendo a de trás: a última da pilha que não é nenhum dos dois. Se ela mudar com a
// folha na tela ("Voltar ao diário"), quem anda é só a folha.
export function TrocaDeArea({
  comFolha,
  cenaDaRota,
  rodape,
  aoAssentar,
}: Props) {
  const { descriptors: descritores } = Navigator.useContext();
  const caminho = useCaminhoDaArea();
  const celular = useLayoutDeCelular();
  const tresColunas = useTresColunas();
  const rota = useRotasDaArea().at(-1);
  const descritor = rota ? descritores[rota.key] : undefined;
  const propria = temRolagemPropria(caminho);
  // A mesma rota pode trocar de cena quando a janela muda de largura: não é
  // navegação, e nada desliza.
  const rotaDesenhada = useRef(rota?.key);
  useLayoutEffect(() => {
    rotaDesenhada.current = rota?.key;
  });
  const parada = comFolha || tresColunas || rotaDesenhada.current === rota?.key;
  return (
    <Palco
      cena={
        rota && descritor
          ? {
              chave: rota.key,
              // A rota que sai pode já não estar no estado (voltar no
              // histórico): o descritor guardado ainda a desenha.
              desenhar: () => (
                <Rolagem propria={propria}>{descritor.render()}</Rolagem>
              ),
              posicao: posicaoNaBarra(caminho),
              porCima: celular && abrePorCima(caminho) ? 1 : 0,
              ...cenaDaRota,
            }
          : null
      }
      nomes={nomesDasCamadas}
      desliza={parada ? false : celular || 'so-por-cima'}
      rodape={rodape}
      aoAssentar={aoAssentar}
    />
  );
}
