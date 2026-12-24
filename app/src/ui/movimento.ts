import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform, Pressable } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { curva, deslocamento, duracao } from './tokens';

// Base do movimento (RD-02). Quem anima usa `useAnimatedStyle` com `ritmo`; nada
// daqui pode sair no HTML estático, porque leva `style=` e a CSP recusa.

const consulta = '(prefers-reduced-motion: reduce)';
const naWeb = Platform.OS === 'web';
let reduzidoNoAparelho = false;

function assinar(avisar: () => void) {
  if (naWeb) {
    const lista = window.matchMedia(consulta);
    lista.addEventListener('change', avisar);
    return () => lista.removeEventListener('change', avisar);
  }
  const guardar = (reduzido: boolean) => {
    reduzidoNoAparelho = reduzido;
    avisar();
  };
  // A resposta pode chegar depois de a tela sair.
  let ativa = true;
  void AccessibilityInfo.isReduceMotionEnabled().then((reduzido) => {
    if (ativa) guardar(reduzido);
  });
  const assinatura = AccessibilityInfo.addEventListener(
    'reduceMotionChanged',
    guardar,
  );
  return () => {
    ativa = false;
    assinatura.remove();
  };
}

const lerMovimentoReduzido = () =>
  naWeb ? window.matchMedia(consulta).matches : reduzidoNoAparelho;

// Único lugar que lê "reduzir movimento". Muda com o app aberto, ao contrário do
// useReducedMotion da Reanimated. No servidor e na hidratação vale `false`, para
// os dois desenharem igual.
export function useMovimentoReduzido(): boolean {
  return useSyncExternalStore(assinar, lerMovimentoReduzido, () => false);
}

type CurvaDeBezier = readonly [number, number, number, number];

// Configuração do withTiming. `reduzido` vem de useMovimentoReduzido e leva o
// valor direto ao fim; sem ele, a Reanimated usaria a leitura única dela.
export function ritmo(
  duracaoEmMs: number,
  curvaDeBezier: CurvaDeBezier,
  reduzido: boolean,
) {
  return {
    duration: duracaoEmMs,
    easing: Easing.bezier(...curvaDeBezier),
    reduceMotion: reduzido ? ReduceMotion.Always : ReduceMotion.Never,
  };
}

// Valor de 0 (desligado) a 1 (ligado) que anda quando `ligado` muda. Nasce no
// lugar certo: o primeiro desenho não anima.
export function useProgresso(
  ligado: boolean,
  duracaoEmMs: number,
  curvaDeBezier: CurvaDeBezier,
) {
  const reduzido = useMovimentoReduzido();
  const progresso = useSharedValue(ligado ? 1 : 0);
  const desenhado = useRef(false);
  useEffect(() => {
    if (desenhado.current)
      progresso.value = withTiming(
        ligado ? 1 : 0,
        ritmo(duracaoEmMs, curvaDeBezier, reduzido),
      );
    desenhado.current = true;
  }, [progresso, ligado, duracaoEmMs, curvaDeBezier, reduzido]);
  return progresso;
}

// Inteiro escrito de um valor que anda: o número conta junto com o desenho que lê
// o mesmo valor. `escala` leva o valor à unidade escrita.
export function useNumeroQueConta(
  valor: SharedValue<number>,
  inicial: number,
  escala = 1,
): number {
  const [visivel, definirVisivel] = useState(inicial);
  useAnimatedReaction(
    () => Math.round(escala * valor.value),
    (atual, anterior) => {
      if (atual !== anterior) scheduleOnRN(definirVisivel, atual);
    },
  );
  return visivel;
}

// Cor entre duas, para useAnimatedStyle. Nas pontas devolve a cor como veio:
// antes da hidratação ela é uma variável CSS, que não se interpola.
export function corEntre(progresso: number, de: string, ate: string): string {
  'worklet';
  if (progresso <= 0) return de;
  if (progresso >= 1) return ate;
  return interpolateColor(progresso, [0, 1], [de, ate]);
}

export function escalaDoToque(progresso: number): number {
  'worklet';
  return interpolate(progresso, [0, 1], [1, deslocamento.escalaDoToque]);
}

// 0 solto, 1 pressionado. Com "reduzir movimento" nada encolhe: a opacidade do
// estado pressionado já responde ao toque.
export function useToque(pressionado: boolean) {
  const reduzido = useMovimentoReduzido();
  return useProgresso(pressionado && !reduzido, duracao.toque, curva.saida);
}

// Estilo de quem só encolhe ao toque (botões).
export function useEncolherAoToque(pressionado: boolean) {
  const toque = useToque(pressionado);
  return useAnimatedStyle(() => ({
    transform: [{ scale: escalaDoToque(toque.value) }],
  }));
}

export const PressionavelAnimado = Animated.createAnimatedComponent(Pressable);
