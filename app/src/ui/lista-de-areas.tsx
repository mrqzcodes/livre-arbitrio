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
    // O segundo grupo desce até o fim da coluna (D-01).
    nav: { flex: 1, justifyContent: 'space-between', gap: espaco.p8 },
    grupo: { gap: navegacao.entreItens },
    divisoria: {
      height: 1,
      marginTop: espaco.p4,
      marginBottom: espaco.p12,
      marginHorizontal: espaco.p12,
      backgroundColor: paleta.linha,
    },
    item: {
      minHeight: navegacao.alturaDoItemNoComputador,
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.p12,
      paddingHorizontal: espaco.p12,
      paddingVertical: espaco.p8,
      borderRadius: raio.media,
    },
    itemAtual: { backgroundColor: paleta.navegacaoAtual },
    nome: {
      flexShrink: 1,
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: navegacao.tamanhoDoTextoDoItem,
    },
  }),
);

type PropsDoCorpo = PressableProps & { area: Area; atual: boolean };

// O Link entrega ao filho href, onPress e ref. Os estilos em lista ficam aqui
// dentro: o Slot do Expo Router não aceita lista de estilos no filho.
function CorpoDoItem({ area, atual, ...resto }: PropsDoCorpo) {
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

function Item({ area, atual }: { area: Area; atual: boolean }) {
  return (
    <Link href={destinoDaArea(area)} asChild>
      <CorpoDoItem
        area={area}
        atual={atual}
        // Tela cheia só vale dentro do gesto da pessoa (PV-02).
        onPress={() => {
          if (area.chave === 'modo-vitrine') pedirTelaCheia();
        }}
      />
    </Link>
  );
}

// Menu lateral do computador: as áreas, em dois grupos separados por uma linha
// (guia p. 11; D-05), com Evolução depois de Meu diário (redesenho, N1). No
// celular, a barra inferior faz esse papel. `caminhoMarcado`: o da área que ele
// marca, quando não é o da página (registro ao lado da lista).
export function ListaDeAreas({ caminhoMarcado }: { caminhoMarcado?: string }) {
  const estilos = useEstilos();
  const daPagina = usePathname();
  const caminho = caminhoMarcado ?? daPagina;
  return (
    <View role="navigation" aria-label="Menu" style={estilos.nav}>
      {gruposDeAreas.map((grupo, indice) => (
        <View key={indice}>
          {indice > 0 && <View aria-hidden style={estilos.divisoria} />}
          <View role="list" style={estilos.grupo}>
            {grupo.map((area) => (
              <View role="listitem" key={area.chave}>
                <Item area={area} atual={areaEstaAtiva(area, caminho)} />
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
