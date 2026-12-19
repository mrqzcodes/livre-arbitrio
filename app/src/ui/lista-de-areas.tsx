import { Link, usePathname } from 'expo-router';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
} from 'react-native';
import {
  areaEstaAtiva,
  destinoDaArea,
  gruposDeAreas,
  type Area,
} from './areas';
import { pedirTelaCheia } from './tela-cheia';
import { criarEstilosDoTema } from './estilos-do-tema';
import { Icone } from './icone';
import { estiloDeFoco, useInteracao } from './interacao';
import { useTema } from './tema';
import { espaco, familiaDeFonte, navegacao, raio, type Cores } from './tokens';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    nav: { gap: espaco.p8 },
    navCompleto: { flex: 1, justifyContent: 'space-between' },
    grupo: { gap: navegacao.entreItens },
    divisoria: {
      height: 1,
      marginTop: espaco.p4,
      marginBottom: espaco.p12,
      marginHorizontal: espaco.p12,
      backgroundColor: paleta.linha,
    },
    item: {
      minHeight: navegacao.alturaDoItem,
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.p12,
      paddingHorizontal: espaco.p12,
      paddingVertical: espaco.p8,
      borderRadius: raio.media,
    },
    itemNoComputador: { minHeight: navegacao.alturaDoItemNoComputador },
    itemAtual: { backgroundColor: paleta.navegacaoAtual },
    nome: {
      flexShrink: 1,
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: navegacao.tamanhoDoTextoDoItem,
    },
  }),
);

type PropsDoCorpo = PressableProps & {
  area: Area;
  atual: boolean;
  noComputador: boolean;
};

// O Link entrega ao filho href, onPress e ref. Os estilos em lista ficam aqui
// dentro: o Slot do Expo Router não aceita lista de estilos no filho.
function CorpoDoItem({ area, atual, noComputador, ...resto }: PropsDoCorpo) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, sobre, eventos } = useInteracao();
  return (
    <Pressable
      role="link"
      aria-current={atual ? 'page' : undefined}
      {...resto}
      {...eventos}
      style={[
        estilos.item,
        noComputador && estilos.itemNoComputador,
        sobre && { backgroundColor: cores.painel },
        atual && estilos.itemAtual,
        estiloDeFoco(cores, focado),
      ]}
    >
      <Icone
        nome={area.icone}
        cor={cores.texto}
        tamanho={navegacao.tamanhoDoIcone}
      />
      <Text style={estilos.nome}>{area.nome}</Text>
    </Pressable>
  );
}

type PropsDoItem = {
  area: Area;
  atual: boolean;
  noComputador: boolean;
  aoEscolher: () => void;
};

function Item({ area, atual, noComputador, aoEscolher }: PropsDoItem) {
  return (
    <Link href={destinoDaArea(area)} asChild>
      <CorpoDoItem
        area={area}
        atual={atual}
        noComputador={noComputador}
        onPress={() => {
          // Tela cheia só vale dentro do gesto da pessoa (PV-02).
          if (area.chave === 'modo-vitrine') pedirTelaCheia();
          aoEscolher();
        }}
      />
    </Link>
  );
}

type Props = {
  // Chamado ao tocar numa área (o menu do celular fecha).
  aoEscolher?: () => void;
  // No menu lateral o segundo grupo desce até o fim da coluna (D-01).
  ocupaAColuna?: boolean;
};

// Os seis itens, em dois grupos separados por uma linha (guia p. 11; D-05).
export function ListaDeAreas({
  aoEscolher = () => {},
  ocupaAColuna = false,
}: Props) {
  const estilos = useEstilos();
  const caminho = usePathname();
  return (
    <View
      role="navigation"
      aria-label="Menu"
      style={[estilos.nav, ocupaAColuna && estilos.navCompleto]}
    >
      {gruposDeAreas.map((grupo, indice) => (
        <View key={indice}>
          {indice > 0 && <View aria-hidden style={estilos.divisoria} />}
          <View role="list" style={estilos.grupo}>
            {grupo.map((area) => (
              <View role="listitem" key={area.chave}>
                <Item
                  area={area}
                  atual={areaEstaAtiva(area, caminho)}
                  noComputador={ocupaAColuna}
                  aoEscolher={aoEscolher}
                />
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
