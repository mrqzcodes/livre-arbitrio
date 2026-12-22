import { Navigator, usePathname } from 'expo-router';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { posicaoNaBarra } from './areas';
import { useLayoutDeCelular } from './layout';
import { ritmo, useMovimentoReduzido } from './movimento';
import { curva, duracao } from './tokens';

const estilos = StyleSheet.create({
  // `clip` na web: o foco numa tela ainda fora do lugar não rola o palco.
  palco: {
    flex: 1,
    overflow: (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden',
  },
  tela: { flex: 1 },
  saindo: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
});

// Quem tem lista virtualizada rola por conta própria (a Linha do tempo, MD-01):
// a página só reserva a altura, senão a lista perderia a virtualização dentro
// do ScrollView.
function Rolagem({
  propria,
  children,
}: {
  propria: boolean;
  children: ReactNode;
}) {
  return propria ? (
    <View style={estilos.tela}>{children}</View>
  ) : (
    <ScrollView>{children}</ScrollView>
  );
}

const temRolagemPropria = (caminho: string) =>
  caminho === '/meu-diario' || caminho === '/meu-diario/linha-do-tempo';

type Tela = {
  chave: string;
  desenhar: () => ReactNode;
  posicao: number;
  rolagemPropria: boolean;
};

// Na web, a tela de uma área que ainda não foi aberta chega depois (o código
// de cada rota é baixado na primeira vez) e desenha vazia por alguns quadros.
// A troca espera o conteúdo aparecer, até cerca de meio segundo.
const quadrosMaximosDeEspera = 30;

function useAvisarQuandoTiverConteudo(
  ativo: boolean,
  aoFicarPronta: () => void,
) {
  const referencia = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!ativo) return;
    let quadro = 0;
    let tentativa = 0;
    const conferir = () => {
      const no = referencia.current as unknown as HTMLElement | null;
      tentativa += 1;
      if (
        Platform.OS !== 'web' ||
        no?.textContent ||
        tentativa >= quadrosMaximosDeEspera
      ) {
        aoFicarPronta();
        return;
      }
      quadro = requestAnimationFrame(conferir);
    };
    conferir();
    return () => cancelAnimationFrame(quadro);
  }, [ativo, aoFicarPronta]);
  return referencia;
}

// Uma tela da área. -1 fora à esquerda, 0 no lugar, 1 fora à direita. A que
// entra nasce fora, do lado para onde a pessoa foi na barra; a que sai vai para
// o outro lado e some ao chegar. As duas andam juntas, quando `andando`.
function Camada({
  tela,
  sentido,
  saindo,
  andando,
  aoFicarPronta,
  aoSair,
}: {
  tela: Tela;
  sentido: number;
  saindo: boolean;
  andando: boolean;
  aoFicarPronta: () => void;
  aoSair: () => void;
}) {
  const reduzido = useMovimentoReduzido();
  const posicao = useSharedValue(sentido);
  const referencia = useAvisarQuandoTiverConteudo(
    !saindo && !andando,
    aoFicarPronta,
  );
  useEffect(() => {
    if (!andando) return;
    posicao.value = withTiming(
      saindo ? -sentido : 0,
      ritmo(duracao.vista, curva.folha, reduzido),
      (terminou) => {
        'worklet';
        if (terminou && saindo) scheduleOnRN(aoSair);
      },
    );
  }, [posicao, andando, saindo, sentido, aoSair, reduzido]);
  // Parada, a tela fica sem transform: nada de bloco de contenção a mais.
  const estilo = useAnimatedStyle(() => ({
    transform:
      posicao.value === 0 ? [] : [{ translateX: `${posicao.value * 100}%` }],
  }));
  return (
    <Animated.View
      ref={referencia}
      // Para o e2e do movimento (troca-de-area.spec.mjs) achar as duas telas.
      testID={saindo ? 'tela-saindo' : 'tela-da-area'}
      // A que sai é só imagem: fora do leitor de tela, do Tab e do toque.
      aria-hidden={saindo}
      // O cast: `inert` chega ao DOM, mas não está nos tipos do React Native.
      {...({ inert: saindo } as object)}
      style={[estilos.tela, saindo && estilos.saindo, estilo]}
    >
      <Rolagem propria={tela.rolagemPropria}>{tela.desenhar()}</Rolagem>
    </Animated.View>
  );
}

// Troca de área na barra (redesenho, tabela de movimento): a tela inteira
// desliza na ordem da barra, a antiga sai e a nova entra, e a barra fica
// parada. Só no celular, entre áreas da barra; com "reduzir movimento", troca
// na hora. As duas telas ficam montadas durante a troca: a antiga continua a
// mesma instância, sem ler os dados de novo.
export function TrocaDeArea() {
  const { state: estado, descriptors: descritores } = Navigator.useContext();
  const caminho = usePathname();
  const celular = useLayoutDeCelular();
  const reduzido = useMovimentoReduzido();
  const rota = estado.routes[estado.index];
  const descritor = rota ? descritores[rota.key] : undefined;
  const atual: Tela | null =
    rota && descritor
      ? {
          chave: rota.key,
          desenhar: () => descritor.render(),
          posicao: posicaoNaBarra(caminho),
          rolagemPropria: temRolagemPropria(caminho),
        }
      : null;

  // A última tela desenhada: é ela que sai quando a rota muda.
  const desenhada = useRef(atual);
  useLayoutEffect(() => {
    desenhada.current = atual;
  });
  const [chaveVista, definirChaveVista] = useState(atual?.chave);
  const [saida, definirSaida] = useState<{
    tela: Tela;
    sentido: number;
  } | null>(null);
  const [entrada, definirEntrada] = useState(0);
  const [andando, definirAndando] = useState(true);
  if (atual && atual.chave !== chaveVista) {
    const antiga = desenhada.current;
    const desliza =
      celular &&
      !reduzido &&
      antiga !== null &&
      antiga.posicao >= 0 &&
      atual.posicao >= 0 &&
      antiga.posicao !== atual.posicao;
    const sentido = desliza ? Math.sign(atual.posicao - antiga.posicao) : 0;
    definirChaveVista(atual.chave);
    definirSaida(desliza ? { tela: antiga, sentido } : null);
    definirEntrada(sentido);
    definirAndando(!desliza);
  }
  const aoSair = useCallback(() => definirSaida(null), []);
  const aoFicarPronta = useCallback(() => definirAndando(true), []);

  if (!atual) return null;
  return (
    <View style={estilos.palco}>
      <Camada
        key={atual.chave}
        tela={atual}
        sentido={entrada}
        saindo={false}
        andando={andando}
        aoFicarPronta={aoFicarPronta}
        aoSair={aoSair}
      />
      {saida ? (
        <Camada
          key={saida.tela.chave}
          // A rota que sai pode já não estar no estado (voltar no histórico):
          // então o descritor guardado ainda a desenha.
          tela={
            descritores[saida.tela.chave]
              ? {
                  ...saida.tela,
                  desenhar: () => descritores[saida.tela.chave]?.render(),
                }
              : saida.tela
          }
          sentido={saida.sentido}
          saindo
          andando={andando}
          aoFicarPronta={aoFicarPronta}
          aoSair={aoSair}
        />
      ) : null}
    </View>
  );
}
