import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { ritmo, useMovimentoReduzido } from '../../ui/movimento';
import { useTema } from '../../ui/tema';
import {
  curva,
  duracao,
  espaco,
  registroEmPassos,
  type Cores,
} from '../../ui/tokens';

// Registro guardado (redesenho, tabela de movimento): o visto se desenha e a barra
// de peso se abre, uma vez, quando a tela nasce. Com "reduzir movimento", os dois já
// nascem no estado final.

const { visto } = registroEmPassos;

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    visto: { paddingHorizontal: espaco.p16 },
    corte: { overflow: 'hidden' },
    cobertura: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: paleta.fundo,
    },
  }),
);

// De 0 a 1, uma vez. Se "reduzir movimento" for ligado no meio, vai direto ao fim.
function useEntrada(
  tempo: number,
  espera: number,
  forma: Parameters<typeof ritmo>[1],
) {
  const reduzido = useMovimentoReduzido();
  const entrada = useSharedValue(reduzido ? 1 : 0);
  useEffect(() => {
    entrada.value = reduzido
      ? 1
      : withDelay(
          espera,
          withTiming(1, ritmo(tempo, forma, false)),
          ReduceMotion.Never,
        );
  }, [entrada, tempo, espera, forma, reduzido]);
  return entrada;
}

// O visto do protótipo, na grade de 24, e o comprimento dele, com folga: um traço e
// um vão desse tamanho escondem o desenho inteiro.
const caminho = 'M20 6 9 17l-5-5';
const comprimento = 23;

const Traco = Animated.createAnimatedComponent(Path);

// Decorativo: o título ao lado diz que o registro foi guardado.
export function VistoQueSeDesenha() {
  const estilos = useEstilos();
  const { cores } = useTema();
  const entrada = useEntrada(duracao.visto, duracao.esperaDoVisto, curva.saida);
  const propriedadesDoTraco = useAnimatedProps(() => ({
    strokeDashoffset: comprimento * (1 - entrada.value),
  }));
  return (
    <View aria-hidden testID="visto" style={estilos.visto}>
      <Svg
        width={visto.tamanho}
        height={visto.tamanho}
        viewBox="0 0 24 24"
        fill="none"
        stroke={cores.liquidoLeve}
        strokeWidth={visto.traco}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <Traco
          d={caminho}
          strokeDasharray={comprimento}
          animatedProps={propriedadesDoTraco}
        />
      </Svg>
    </View>
  );
}

// Uma cobertura da cor do fundo sai para a direita e descobre a barra de peso.
export function BarraQueSeAbre({ children }: { children: ReactNode }) {
  const estilos = useEstilos();
  const entrada = useEntrada(
    duracao.barraDePeso,
    duracao.esperaDaBarraDePeso,
    curva.nivel,
  );
  const estilo = useAnimatedStyle(() => ({
    transform: [{ translateX: `${100 * entrada.value}%` }],
  }));
  return (
    <View aria-hidden style={estilos.corte}>
      {children}
      <Animated.View
        testID="cobertura-da-barra"
        style={[estilos.cobertura, estilo]}
      />
    </View>
  );
}
