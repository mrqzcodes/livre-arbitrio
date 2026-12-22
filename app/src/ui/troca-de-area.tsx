import { Navigator } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { abreNaFolha, posicaoNaBarra } from './areas';
import { useCaminhoDaArea } from './caminho-da-area';
import { useLayoutDeCelular } from './layout';
import { Palco } from './palco';

const estilos = StyleSheet.create({ tela: { flex: 1 } });

const nomesDasCamadas = { atual: 'tela-da-area', saindo: 'tela-saindo' };

// Quem tem lista virtualizada rola por conta própria (a Linha do tempo, MD-01):
// a página só reserva a altura, senão a lista perderia a virtualização dentro
// do ScrollView.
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
  caminho === '/meu-diario' || caminho === '/meu-diario/linha-do-tempo';

// Troca de área na barra (redesenho, tabela de movimento): a tela inteira
// desliza na ordem da barra, a antiga sai e a nova entra, e a barra fica
// parada. Só no celular, entre áreas da barra. Com a folha do registro aberta,
// a área continua sendo a de trás: a última da pilha que não abre na folha. Se
// ela mudar com a folha na tela ("Voltar ao diário"), quem anda é só a folha.
export function TrocaDeArea({ comFolha }: { comFolha: boolean }) {
  const { state: estado, descriptors: descritores } = Navigator.useContext();
  const caminho = useCaminhoDaArea();
  const celular = useLayoutDeCelular();
  const rota = estado.routes
    .slice(0, estado.index + 1)
    .filter(({ name: nome }) => !abreNaFolha(`/${nome}`))
    .pop();
  const descritor = rota ? descritores[rota.key] : undefined;
  const propria = temRolagemPropria(caminho);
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
            }
          : null
      }
      nomes={nomesDasCamadas}
      desliza={celular && !comFolha}
    />
  );
}
