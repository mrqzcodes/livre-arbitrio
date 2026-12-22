import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ritmo, useMovimentoReduzido } from './movimento';
import { curva, duracao } from './tokens';

type PropsDoConteudo = {
  aberto: boolean;
  // Espaço entre os itens de quem contém este: some junto com o conteúdo.
  espacoDoPai: number;
  referencia?: Ref<ComponentRef<typeof View>>;
  children: ReactNode;
};

// Conteúdo que se abre no lugar e empurra o que vem depois (redesenho: partes do
// pilar e prazo). Fechado, sai da tela. O que já nasce aberto aparece aberto, a
// não ser com `abreAoNascer`. Com "reduzir movimento", abre e fecha na hora.
export function AbreNoLugar({
  aberto,
  abreAoNascer = false,
  ...conteudo
}: PropsDoConteudo & { abreAoNascer?: boolean }) {
  const reduzido = useMovimentoReduzido();
  const [montado, definirMontado] = useState(aberto);
  const [nasceAberto, definirNasceAberto] = useState(!abreAoNascer);
  if (aberto && !montado) definirMontado(true);
  if (!aberto && montado && reduzido) definirMontado(false);
  if (!montado && nasceAberto) definirNasceAberto(false);
  const terminar = useCallback(() => definirMontado(false), []);
  return montado ? (
    <Conteudo
      {...conteudo}
      aberto={aberto}
      nasceAberto={nasceAberto || reduzido}
      reduzido={reduzido}
      aoTerminar={terminar}
    />
  ) : null;
}

function Conteudo({
  aberto,
  nasceAberto,
  reduzido,
  espacoDoPai,
  referencia,
  aoTerminar,
  children,
}: PropsDoConteudo & {
  nasceAberto: boolean;
  reduzido: boolean;
  aoTerminar: () => void;
}) {
  const dentro = useRef<ComponentRef<typeof View>>(null);
  const abertura = useSharedValue(nasceAberto ? 1 : 0);
  const altura = useSharedValue(0);
  useLayoutEffect(() => {
    altura.value =
      (dentro.current as unknown as HTMLElement | null)?.offsetHeight ?? 0;
    abertura.value = withTiming(
      aberto ? 1 : 0,
      ritmo(duracao.abreNoLugar, curva.saida, reduzido),
      (terminou) => {
        'worklet';
        if (terminou && !aberto) scheduleOnRN(aoTerminar);
      },
    );
  }, [abertura, altura, aberto, aoTerminar, reduzido]);
  // Aberto, a altura volta a ser a do conteúdo e nada é cortado (anel de foco).
  const estilo = useAnimatedStyle(() =>
    abertura.value === 1
      ? { height: 'auto' as const, marginTop: 0, overflow: 'visible' as const }
      : {
          height: altura.value * abertura.value,
          marginTop: -espacoDoPai * (1 - abertura.value),
          overflow: 'hidden' as const,
        },
  );
  return (
    <Animated.View
      ref={referencia}
      testID="abre-no-lugar"
      {...({ inert: !aberto } as object)}
      style={[{ width: '100%' }, estilo]}
    >
      <View ref={dentro}>{children}</View>
    </Animated.View>
  );
}
