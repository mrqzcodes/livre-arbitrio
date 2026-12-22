import { Link } from 'expo-router';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
} from 'react-native';
import { areasDeMais, type Area } from '../../ui/areas';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { Icone } from '../../ui/icone';
import {
  estiloDeFoco,
  registroSobOMouse,
  useInteracao,
} from '../../ui/interacao';
import { pedirTelaCheia } from '../../ui/tela-cheia';
import { useTema } from '../../ui/tema';
import { TituloDaArea } from '../../ui/titulo-da-area';
import {
  espaco,
  estadoDeInteracao,
  familiaDeFonte,
  linhaDeMais,
  navegacao,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    pagina: { width: '100%', maxWidth: 640 },
    lista: { paddingHorizontal: espaco.p16, paddingBottom: espaco.p24 },
    linha: {
      minHeight: linhaDeMais.altura,
      flexDirection: 'row',
      alignItems: 'center',
      gap: espaco.p12,
      borderBottomWidth: linhaDeMais.borda,
      borderBottomColor: paleta.linha,
    },
    nome: {
      flex: 1,
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
      fontWeight: '600',
    },
  }),
);

type PropsDoCorpo = PressableProps & { area: Area };

// O Link entrega ao filho href, onPress e ref. Os estilos em lista ficam aqui
// dentro: o Slot do Expo Router não aceita lista de estilos no filho.
function CorpoDaLinha({ area, ...resto }: PropsDoCorpo) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, pressionado, sobre, eventos } = useInteracao();
  return (
    <Pressable
      role="link"
      {...resto}
      {...eventos}
      style={[
        estilos.linha,
        pressionado && { opacity: estadoDeInteracao.opacidadePressionado },
        estiloDeFoco(cores, focado),
      ]}
    >
      <Icone
        nome={area.icone}
        cor={cores.texto}
        tamanho={navegacao.tamanhoDoIcone}
      />
      <Text style={[estilos.nome, sobre && registroSobOMouse]}>
        {area.nome}
      </Text>
      <Icone
        nome="setaParaDireita"
        cor={cores.texto}
        tamanho={navegacao.tamanhoDoIcone}
      />
    </Pressable>
  );
}

// Mais (redesenho, N1 e T1): no celular, as áreas que não cabem na barra.
export function TelaMais() {
  const estilos = useEstilos();
  return (
    <View style={estilos.pagina}>
      <TituloDaArea titulo="Mais" />
      <View role="list" style={estilos.lista}>
        {areasDeMais.map((area) => (
          <View role="listitem" key={area.chave}>
            <Link href={area.href} asChild>
              <CorpoDaLinha
                area={area}
                // Tela cheia só vale dentro do gesto da pessoa (PV-02).
                onPress={() => {
                  if (area.chave === 'modo-vitrine') pedirTelaCheia();
                }}
              />
            </Link>
          </View>
        ))}
      </View>
    </View>
  );
}
