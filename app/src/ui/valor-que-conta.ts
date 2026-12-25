import { useEffect, useState } from 'react';
import {
  ReduceMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { ritmo, useMovimentoReduzido, useNumeroQueConta } from './movimento';
import { curva, duracao } from './tokens';

export type ValorQueConta = {
  // O que o desenho lê, quadro a quadro.
  valor: SharedValue<number>;
  // O inteiro escrito na tela, junto com o desenho.
  visivel: number;
};

/**
 * Anda até `destino` a partir de onde estiver, também se ele mudar no meio do
 * caminho. Ao entrar na área, e enquanto não houve valor, sai de `partida`.
 * `null`: sem registros, nada na tela; o valor termina de ir ao último destino e
 * é de lá que o próximo sai. `espera`: ms parado antes de sair, lida só quando o
 * destino muda.
 */
export function useValorQueConta(
  destino: number | null,
  partida: number,
  { tempo = duracao.valor, forma = curva.valor, espera = 0 }: Andamento = {},
): ValorQueConta {
  const reduzido = useMovimentoReduzido();
  const [inicial] = useState(reduzido ? (destino ?? partida) : partida);
  const valor = useSharedValue(inicial);
  const visivel = useNumeroQueConta(valor, inicial);
  useEffect(() => {
    if (destino === null) return;
    const ida = withTiming(destino, ritmo(tempo, forma, reduzido));
    valor.value =
      espera > 0 && !reduzido
        ? withDelay(espera, ida, ReduceMotion.Never)
        : ida;
    // Uma espera nova, com o mesmo destino, não recomeça a contagem.
  }, [valor, destino, reduzido]);
  return { valor, visivel: reduzido ? (destino ?? visivel) : visivel };
}

type Andamento = {
  tempo?: number;
  forma?: Parameters<typeof ritmo>[1];
  espera?: number;
};
