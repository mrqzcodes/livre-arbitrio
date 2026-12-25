import { createContext, useContext, useEffect } from 'react';
import type { StyleProp, TextStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { ritmo, useMovimentoReduzido } from '../../ui/movimento';
import { curva, duracao } from '../../ui/tokens';

// Movimento da Evolução (redesenho, tabela de movimento): os textos que entram com
// fade. Os números que contam e as barras que andam vêm de ui/valor-que-conta.ts.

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
