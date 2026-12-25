import { Link, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type PressableProps,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {
  destinoDaArea,
  itensDaBarra,
  posicaoNaBarra,
  type Area,
} from './areas';
import { useCaminhoDaArea } from './caminho-da-area';
import { criarEstilosDoTema } from './estilos-do-tema';
import { Icone } from './icone';
import { estiloDeFoco, useInteracao } from './interacao';
import {
  PressionavelAnimado,
  ritmo,
  useEncolherAoToque,
  useMovimentoReduzido,
} from './movimento';
import { useTema } from './tema';
import {
  barraInferior,
  curva,
  duracao,
  estadoDeInteracao,
  familiaDeFonte,
  navegacao,
  raio,
  type Cores,
} from './tokens';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    barra: {
      height: barraInferior.altura,
      flexDirection: 'row',
      borderTopWidth: 1,
      borderTopColor: paleta.linha,
      backgroundColor: paleta.fundo,
    },
    // O item ocupa a altura da barra; o ícone fica na altura da pílula.
    item: {
      flex: 1,
      alignItems: 'center',
      paddingTop: barraInferior.marca.topo,
      borderRadius: raio.media,
    },
    marca: {
      position: 'absolute',
      top: barraInferior.marca.topo,
      left: 0,
      width: barraInferior.marca.largura,
      height: barraInferior.marca.altura,
      borderRadius: raio.pilula,
      backgroundColor: paleta.navegacaoAtual,
    },
    icone: {
      height: barraInferior.marca.altura,
      justifyContent: 'center',
    },
    rotulo: {
      color: paleta.textoDeApoio,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: barraInferior.tamanhoDoRotulo,
    },
    rotuloAtual: { color: paleta.texto, fontWeight: '600' },
    meio: {
      width: barraInferior.larguraDoMeio,
      alignItems: 'center',
      justifyContent: 'center',
    },
    novoRegistro: {
      width: barraInferior.diametroDoNovoRegistro,
      height: barraInferior.diametroDoNovoRegistro,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: raio.pilula,
      backgroundColor: paleta.acaoPrincipal,
    },
  }),
);

type PropsDoCorpo = PressableProps & { area: Area; atual: boolean };

// O Link entrega ao filho href, onPress e ref. Os estilos em lista ficam aqui
// dentro: o Slot do Expo Router não aceita lista de estilos no filho.
function CorpoDoItem({ area, atual, ...resto }: PropsDoCorpo) {
  const estilos = useEstilos();
  const { cores } = useTema();
  const { focado, pressionado, eventos } = useInteracao();
  return (
    <Pressable
      role="link"
      aria-current={atual ? 'page' : undefined}
      {...resto}
      {...eventos}
      style={[
        estilos.item,
        pressionado && { opacity: estadoDeInteracao.opacidadePressionado },
        estiloDeFoco(cores, focado),
      ]}
    >
      <View style={estilos.icone}>
        <Icone
          nome={area.icone}
          cor={atual ? cores.texto : cores.textoDeApoio}
          tamanho={navegacao.tamanhoDoIcone}
        />
      </View>
      <Text style={[estilos.rotulo, atual && estilos.rotuloAtual]}>
        {area.nome}
      </Text>
    </Pressable>
  );
}

function Item({ area, atual }: { area: Area; atual: boolean }) {
  return (
    <Link href={destinoDaArea(area)} asChild>
      <CorpoDoItem area={area} atual={atual} />
    </Link>
  );
}

function NovoRegistro() {
  const estilos = useEstilos();
  const { cores } = useTema();
  const roteador = useRouter();
  const { focado, pressionado, eventos } = useInteracao();
  const encolher = useEncolherAoToque(pressionado);
  return (
    <View style={estilos.meio}>
      <PressionavelAnimado
        role="button"
        accessibilityLabel="Novo registro"
        onPress={() => roteador.push('/novo-registro')}
        {...eventos}
        style={[
          estilos.novoRegistro,
          encolher,
          estiloDeFoco(cores, focado, true),
        ]}
      >
        <Icone
          nome="mais"
          cor={cores.textoSobreAcaoPrincipal}
          tamanho={navegacao.tamanhoDoIcone}
        />
      </PressionavelAnimado>
    </View>
  );
}

// Centro do item na barra: dois itens, o espaço do Novo registro, dois itens.
function centroDoItem(posicao: number, largura: number) {
  const larguraDoItem = (largura - barraInferior.larguraDoMeio) / 4;
  const antesDoMeio = posicao < 2 ? 0 : barraInferior.larguraDoMeio;
  return antesDoMeio + (posicao + 0.5) * larguraDoItem;
}

// Pílula da área atual. Só existe depois da medição da barra (nada de estilo
// no HTML estático) e nasce no lugar; depois corre até o ícone da área nova.
function Marca({ posicao, largura }: { posicao: number; largura: number }) {
  const estilos = useEstilos();
  const reduzido = useMovimentoReduzido();
  const destino =
    centroDoItem(posicao, largura) - barraInferior.marca.largura / 2;
  const deslocamento = useSharedValue(destino);
  const desenhada = useRef(false);
  useEffect(() => {
    deslocamento.value = desenhada.current
      ? withTiming(destino, ritmo(duracao.vista, curva.folha, reduzido))
      : destino;
    desenhada.current = true;
  }, [deslocamento, destino, reduzido]);
  const estilo = useAnimatedStyle(() => ({
    transform: [{ translateX: deslocamento.value }],
  }));
  return (
    <Animated.View
      aria-hidden
      testID="marca-da-area"
      style={[estilos.marca, estilo]}
    />
  );
}

// Barra inferior do celular (redesenho, N1): Diário, Evolução, Escolhas e Mais,
// com Novo registro no meio. Fica parada enquanto o conteúdo troca de área.
// `caminhoMarcado`: o da área que ela marca, quando não é o da tela de agora.
export function BarraInferior({ caminhoMarcado }: { caminhoMarcado?: string }) {
  const estilos = useEstilos();
  const daArea = useCaminhoDaArea();
  const caminho = caminhoMarcado ?? daArea;
  const posicao = posicaoNaBarra(caminho);
  const [largura, definirLargura] = useState(0);
  const medir = (evento: LayoutChangeEvent) =>
    definirLargura(evento.nativeEvent.layout.width);
  const [diario, evolucao, escolhas, mais] = itensDaBarra;
  const item = (area: Area | undefined, indice: number) =>
    area ? <Item area={area} atual={indice === posicao} /> : null;
  return (
    <View
      role="navigation"
      aria-label="Áreas"
      onLayout={medir}
      style={estilos.barra}
    >
      {largura > 0 && posicao >= 0 ? (
        <Marca posicao={posicao} largura={largura} />
      ) : null}
      {item(diario, 0)}
      {item(evolucao, 1)}
      <NovoRegistro />
      {item(escolhas, 2)}
      {item(mais, 3)}
    </View>
  );
}
