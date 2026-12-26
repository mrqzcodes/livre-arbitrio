import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Aviso } from '../../ui/aviso';
import { useInteracao } from '../../ui/interacao';
import { ritmo, useMovimentoReduzido } from '../../ui/movimento';
import { useTema } from '../../ui/tema';
import {
  avisoEmPopUp,
  curva,
  deslocamento,
  duracao,
  espaco,
  raio,
} from '../../ui/tokens';
import { avisoDoPedidoApagado } from '../registro-aberto/textos-do-pedido';

// O pop-up "Registro apagado." (D-03, VF-25) e "Pedido de retorno apagado." (D-04):
// aparece embaixo do conteúdo e some sozinho. Vive só na memória, e só enquanto a
// pessoa está na tela para onde voltou. O texto nunca carrega conteúdo de registro.

// `vez`: dois avisos seguidos com o mesmo texto são dois avisos.
type AvisoNaTela = { texto: string; vez: number };

let aviso: AvisoNaTela | null = null;
let vezes = 0;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((ouvinte) => ouvinte());
const assinar = (ouvinte: () => void) => {
  ouvintes.add(ouvinte);
  return () => void ouvintes.delete(ouvinte);
};

export function definirAvisoDeApagado(texto: string) {
  vezes += 1;
  aviso = { texto, vez: vezes };
  avisar();
}

export function limparAvisoDeApagado() {
  if (aviso === null) return;
  aviso = null;
  avisar();
}

/** Para a escolha aberta (D-04): o texto, se o que saiu foi o pedido de retorno. */
export const lerAvisoDoPedidoApagado = () =>
  aviso?.texto === avisoDoPedidoApagado ? aviso.texto : null;

/**
 * Para as listas, que levam o foco ao título na volta e tiram o aviso ao sair da
 * tela. O do pedido apagado é do registro aberto.
 */
export function useAvisoDeApagado() {
  useEffect(() => limparAvisoDeApagado, []);
  return useSyncExternalStore(
    assinar,
    () => (lerAvisoDoPedidoApagado() ? null : (aviso?.texto ?? null)),
    () => null,
  );
}

// Fora do StyleSheet, para não mudar o CSS do HTML estático (CSP): lá não há aviso.
const lugar: ViewStyle = {
  position: 'absolute',
  left: espaco.p16,
  right: espaco.p16,
  bottom: espaco.p16,
  maxWidth: avisoEmPopUp.larguraMaxima,
};

// Um aviso, do primeiro ao último quadro. O tempo para com o mouse em cima e depois
// segue de onde estava. Sem ação, o aviso não recebe foco (#321).
function PopUp({
  aviso: { texto, vez },
  saindo,
  aoSair,
}: {
  aviso: AvisoNaTela;
  saindo: boolean;
  aoSair: (vez: number) => void;
}) {
  const { cores } = useTema();
  const reduzido = useMovimentoReduzido();
  const {
    sobre,
    eventos: { onPointerEnter, onPointerLeave },
  } = useInteracao();
  const parado = saindo || sobre;
  const falta = useRef<number>(avisoEmPopUp.tempo);
  useEffect(() => {
    if (parado) return;
    const comeco = performance.now();
    const espera = setTimeout(limparAvisoDeApagado, falta.current);
    return () => {
      clearTimeout(espera);
      falta.current -= performance.now() - comeco;
    };
  }, [parado]);

  const presenca = useSharedValue(reduzido ? 1 : 0);
  useEffect(() => {
    presenca.value = withTiming(
      saindo ? 0 : 1,
      ritmo(duracao.registroAoLado, curva.saida, reduzido),
      (terminou) => {
        'worklet';
        if (terminou && saindo) scheduleOnRN(aoSair, vez);
      },
    );
  }, [presenca, saindo, reduzido, aoSair, vez]);
  const estilo = useAnimatedStyle(() => ({
    opacity: presenca.value,
    transform:
      presenca.value === 1
        ? []
        : [{ translateY: deslocamento.registroAoLado * (1 - presenca.value) }],
  }));
  return (
    <Animated.View
      testID="aviso-de-apagado"
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      style={[
        {
          borderWidth: avisoEmPopUp.borda,
          borderColor: cores.bordaDaOpcao,
          borderRadius: raio.grande + avisoEmPopUp.borda,
        },
        estilo,
      ]}
    >
      <Aviso icone="feito" texto={texto} />
    </Animated.View>
  );
}

// Montado uma vez, por cima da área (app/(areas)/_layout.tsx). A região fica sempre
// na página, vazia: é o texto que entra nela que o leitor de tela anuncia. O foco vai
// ao título da tela, nunca ao aviso.
export function AvisoDeApagado() {
  const reduzido = useMovimentoReduzido();
  const atual = useSyncExternalStore(
    assinar,
    () => aviso,
    () => null,
  );
  // O que sai continua na página até acabar de sair.
  const [naPagina, definirNaPagina] = useState(atual);
  if (naPagina !== atual && (atual || (naPagina && reduzido)))
    definirNaPagina(atual);
  // Só o que acabou de sair: outro já pode ter tomado o lugar dele.
  const tirar = useCallback(
    (vez: number) =>
      definirNaPagina((visto) => (visto?.vez === vez ? null : visto)),
    [],
  );
  return (
    <View accessible role="status" style={lugar}>
      {naPagina ? (
        <PopUp
          key={naPagina.vez}
          aviso={naPagina}
          saindo={atual === null}
          aoSair={tirar}
        />
      ) : null}
    </View>
  );
}
