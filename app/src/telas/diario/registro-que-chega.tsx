import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { ritmo, useMovimentoReduzido } from '../../ui/movimento';
import { curva, diario, duracao, espaco, type Cores } from '../../ui/tokens';

// O registro que a pessoa acabou de guardar, na volta à lista (redesenho, "Volta ao
// diário"): abre o espaço dele, depois de a folha descer, e fica marcado por um
// tempo. Só para quem já nasce com movimento; quem usa não o põe em "reduzir
// movimento".

const { folgaDaMarca } = diario.registro;

// Com `hidden`, o foco que chega ao registro enquanto o espaço abre rola o conteúdo
// dentro dele (BUG-03). Ele fica para quem não tem `clip`: o app nativo e navegadores
// antigos. O `as`: os tipos do React Native não conhecem `clip`.
const corte = (
  globalThis.CSS?.supports?.('overflow', 'clip') ? 'clip' : 'hidden'
) as 'hidden';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    // Até a borda da tela: enquanto abre, o corte não pega a marca dos lados.
    espaco: { marginHorizontal: -espaco.p16, paddingHorizontal: espaco.p16 },
    marca: {
      position: 'absolute',
      top: -folgaDaMarca,
      right: -folgaDaMarca,
      bottom: -folgaDaMarca,
      left: -folgaDaMarca,
      backgroundColor: paleta.navegacaoAtual,
      pointerEvents: 'none',
    },
  }),
);

// Acima do que a pessoa está lendo, a lista rolada desceria sob os olhos dela.
function estaAcimaDaVista(elemento: HTMLElement | null): boolean {
  let rolador = elemento?.parentElement;
  while (rolador && !rolador.scrollTop) rolador = rolador.parentElement;
  return (
    !!elemento &&
    !!rolador &&
    elemento.getBoundingClientRect().top < rolador.getBoundingClientRect().top
  );
}

export function AbreEspaco({ children }: { children: ReactNode }) {
  const estilos = useEstilos();
  const reduzido = useMovimentoReduzido();
  const dentro = useRef<ComponentRef<typeof View>>(null);
  const abertura = useSharedValue(0);
  const altura = useSharedValue(0);
  const [aparece, definirAparece] = useState(false);
  // Acima da vista, já nasce no lugar. Mede no segundo desenho, porque no primeiro a
  // lista ainda não reencontrou a posição (useVoltaAPosicao); os dois vêm antes de a
  // tela ser pintada.
  const [fase, definirFase] = useState<'nasce' | 'mede' | 'no-lugar'>('nasce');
  useLayoutEffect(() => {
    if (fase === 'nasce') definirFase('mede');
    else if (
      fase === 'mede' &&
      estaAcimaDaVista(dentro.current as unknown as HTMLElement | null)
    )
      definirFase('no-lugar');
  }, [fase]);
  useEffect(() => {
    const elemento = dentro.current as unknown as HTMLElement | null;
    altura.value = elemento?.offsetHeight ?? 0;
    abertura.value = reduzido
      ? 1
      : withDelay(
          duracao.folhaFecha,
          withTiming(1, ritmo(duracao.espacoDoRegistro, curva.folha, false)),
          ReduceMotion.Never,
        );
  }, [abertura, altura, reduzido]);
  useAnimatedReaction(
    () => abertura.value > 0,
    (atual, anterior) => {
      if (atual !== anterior) scheduleOnRN(definirAparece, atual);
    },
  );
  // Aberto, a altura volta a ser a do conteúdo e nada é cortado (anel de foco).
  const estilo = useAnimatedStyle(() =>
    abertura.value === 1
      ? { height: 'auto' as const, opacity: 1, overflow: 'visible' as const }
      : {
          height: altura.value * abertura.value,
          opacity: abertura.value,
          overflow: corte,
        },
  );
  if (fase === 'no-lugar') return children;
  return (
    <Animated.View
      testID="registro-que-chega"
      // Enquanto a folha desce, ele está invisível: fora do Tab e do leitor de tela.
      {...({ inert: !aparece && !reduzido } as object)}
      style={[estilos.espaco, estilo]}
    >
      <View ref={dentro}>{children}</View>
    </Animated.View>
  );
}

// Atrás do texto do registro.
export function MarcaDoNovo() {
  const estilos = useEstilos();
  const reduzido = useMovimentoReduzido();
  const presenca = useSharedValue(1);
  useEffect(() => {
    presenca.value = reduzido
      ? 0
      : withDelay(
          duracao.folhaFecha + duracao.marcaCheia,
          withTiming(0, ritmo(duracao.marcaSome, curva.cor, false)),
          ReduceMotion.Never,
        );
  }, [presenca, reduzido]);
  const estilo = useAnimatedStyle(() => ({ opacity: presenca.value }));
  return (
    <Animated.View
      aria-hidden
      testID="marca-do-novo"
      style={[estilos.marca, estilo]}
    />
  );
}
