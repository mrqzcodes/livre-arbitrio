import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useAvisarQuandoTiverConteudo } from './esperar-conteudo';
import { ritmo, useMovimentoReduzido } from './movimento';
import { curva, deslocamento, duracao, espaco } from './tokens';

const estilos = StyleSheet.create({
  // `clip` na web: o foco numa cena ainda fora do lugar não rola o palco.
  palco: {
    overflow: (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden',
  },
  cheio: { flex: 1 },
  noFluxo: { flexGrow: 1 },
  // Folga para o anel de foco da primeira e da última linha: o palco corta o que
  // passa dele.
  comFolga: { paddingVertical: espaco.p8 },
  saindo: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
});

export type Cena = {
  chave: string;
  desenhar: () => ReactNode;
  // Lugar na ordem (da barra ou dos passos): diz de que lado a cena entra. -1:
  // fora da ordem, troca na hora.
  posicao: number;
};

// Nomes das duas camadas, para os e2e do movimento as acharem.
type NomesDasCamadas = { atual: string; saindo: string };

// Quais cenas perdem opacidade fora do lugar: só a que sai (passos do registro)
// ou as duas (Lista e Calendário).
type Esmaece = 'so-a-que-sai' | 'as-duas';

// Uma cena. -1 fora à esquerda, 0 no lugar, 1 fora à direita. A que entra nasce
// fora, do lado para onde a pessoa foi; a que sai vai para o outro lado e some
// ao chegar. As duas andam juntas, quando `andando`.
function Camada({
  cena,
  sentido,
  saindo,
  andando,
  esmaece,
  noFluxo,
  nomes,
  aoFicarPronta,
  aoSair,
}: {
  cena: Cena;
  sentido: number;
  saindo: boolean;
  andando: boolean;
  esmaece?: Esmaece;
  noFluxo: boolean;
  nomes: NomesDasCamadas;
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
  // Parada, a cena fica sem transform: nada de bloco de contenção a mais.
  const estilo = useAnimatedStyle(() => ({
    transform:
      posicao.value === 0 ? [] : [{ translateX: `${posicao.value * 100}%` }],
    ...(esmaece
      ? {
          opacity:
            saindo || esmaece === 'as-duas'
              ? 1 -
                Math.abs(posicao.value) *
                  (1 - deslocamento.opacidadeDaVistaFora)
              : 1,
        }
      : {}),
  }));
  return (
    <Animated.View
      ref={referencia}
      testID={saindo ? nomes.saindo : nomes.atual}
      // A que sai é só imagem: fora do leitor de tela, do Tab e do toque.
      aria-hidden={saindo}
      // O cast: `inert` chega ao DOM, mas não está nos tipos do React Native.
      {...({ inert: saindo } as object)}
      style={[
        noFluxo ? estilos.comFolga : estilos.cheio,
        saindo && estilos.saindo,
        estilo,
      ]}
    >
      {cena.desenhar()}
    </Animated.View>
  );
}

// Troca de cena lado a lado (redesenho, tabela de movimento: troca de área,
// passos do registro, Lista e Calendário): largura inteira, na ordem das
// posições. As duas ficam montadas durante a troca, e a antiga continua a mesma
// instância. Com "reduzir movimento", ou sem `desliza`, troca na hora.
export function Palco({
  cena,
  nomes,
  desliza = true,
  esmaece,
  noFluxo = false,
}: {
  cena: Cena | null;
  nomes: NomesDasCamadas;
  desliza?: boolean;
  esmaece?: Esmaece;
  // Dentro de uma página que rola: o palco tem a altura da cena da vez, e não a
  // da tela.
  noFluxo?: boolean;
}) {
  const reduzido = useMovimentoReduzido();
  // A última cena desenhada: é ela que sai quando a chave muda.
  const desenhada = useRef(cena);
  useLayoutEffect(() => {
    desenhada.current = cena;
  });
  const [chaveVista, definirChaveVista] = useState(cena?.chave);
  const [saida, definirSaida] = useState<{
    cena: Cena;
    sentido: number;
  } | null>(null);
  const [entrada, definirEntrada] = useState(0);
  const [andando, definirAndando] = useState(true);
  if (cena && cena.chave !== chaveVista) {
    const antiga = desenhada.current;
    const comDeslize =
      desliza &&
      !reduzido &&
      antiga !== null &&
      antiga.posicao >= 0 &&
      cena.posicao >= 0 &&
      antiga.posicao !== cena.posicao;
    const sentido = comDeslize ? Math.sign(cena.posicao - antiga.posicao) : 0;
    definirChaveVista(cena.chave);
    definirSaida(comDeslize ? { cena: antiga, sentido } : null);
    definirEntrada(sentido);
    definirAndando(!comDeslize);
  }
  const aoSair = useCallback(() => definirSaida(null), []);
  const aoFicarPronta = useCallback(() => definirAndando(true), []);

  if (!cena) return null;
  return (
    <View style={[estilos.palco, noFluxo ? estilos.noFluxo : estilos.cheio]}>
      <Camada
        key={cena.chave}
        cena={cena}
        sentido={entrada}
        saindo={false}
        andando={andando}
        esmaece={esmaece}
        noFluxo={noFluxo}
        nomes={nomes}
        aoFicarPronta={aoFicarPronta}
        aoSair={aoSair}
      />
      {saida ? (
        <Camada
          key={saida.cena.chave}
          cena={saida.cena}
          sentido={saida.sentido}
          saindo
          andando={andando}
          esmaece={esmaece}
          noFluxo={noFluxo}
          nomes={nomes}
          aoFicarPronta={aoFicarPronta}
          aoSair={aoSair}
        />
      ) : null}
    </View>
  );
}
