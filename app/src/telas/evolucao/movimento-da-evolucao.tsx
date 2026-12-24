import { createContext, useContext, useEffect, useState } from 'react';
import type { StyleProp, TextStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useAbertura } from '../../ui/abertura';
import {
  ritmo,
  useMovimentoReduzido,
  useNumeroQueConta,
} from '../../ui/movimento';
import { curva, duracao } from '../../ui/tokens';

// Movimento da Evolução (redesenho, tabela de movimento): números que contam,
// barras que andam e textos que entram com fade.

export type ValorQueConta = {
  // O que o desenho lê, quadro a quadro.
  valor: SharedValue<number>;
  // O inteiro escrito na tela, junto com o desenho.
  visivel: number;
};

/**
 * Anda até `destino` a partir de onde estiver, também se ele mudar no meio do
 * caminho. Na primeira abertura, e quando ainda não houve valor, sai de `partida`.
 * `null`: sem registros; o valor espera onde está.
 */
export function useValorQueConta(
  destino: number | null,
  partida: number,
): ValorQueConta {
  const reduzido = useMovimentoReduzido();
  const abrindo = useAbertura('evolucao', true);
  const [inicial] = useState(
    destino === null || (abrindo && !reduzido) ? partida : destino,
  );
  const valor = useSharedValue(inicial);
  const visivel = useNumeroQueConta(valor, inicial);
  useEffect(() => {
    if (destino !== null)
      valor.value = withTiming(
        destino,
        ritmo(duracao.valor, curva.valor, reduzido),
      );
  }, [valor, destino, reduzido]);
  return { valor, visivel: reduzido ? (destino ?? visivel) : visivel };
}

/** `false` no primeiro desenho da tela: o que nasce com ela não tem fade. */
export const TelaJaDesenhada = createContext(false);

function TextoQueEntra({ texto, estilo }: PropsDoTexto) {
  const reduzido = useMovimentoReduzido();
  const jaDesenhada = useContext(TelaJaDesenhada);
  const presenca = useSharedValue(jaDesenhada && !reduzido ? 0 : 1);
  useEffect(() => {
    presenca.value = withTiming(
      1,
      ritmo(duracao.textoQueMuda, curva.cor, reduzido),
    );
  }, [presenca, reduzido]);
  const opacidade = useAnimatedStyle(() => ({ opacity: presenca.value }));
  return (
    <Animated.Text testID="texto-que-muda" style={[estilo, opacidade]}>
      {texto}
    </Animated.Text>
  );
}

type PropsDoTexto = { texto: string; estilo: StyleProp<TextStyle> };

// Texto que muda com o período ou com o filtro. A chave refaz o elemento: o novo
// já nasce transparente, sem um quadro à vista.
export function TextoQueMuda(props: PropsDoTexto) {
  return <TextoQueEntra key={props.texto} {...props} />;
}
