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
import { criarEstilosDoTema } from './estilos-do-tema';
import { ritmo, useMovimentoReduzido } from './movimento';
import { curva, deslocamento, duracao, espaco, type Cores } from './tokens';

const { telaPorCima } = deslocamento;

const estilos = StyleSheet.create({
  // `clip` na web: o foco numa cena ainda fora do lugar não rola o palco.
  palco: {
    overflow: (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden',
  },
  cheio: { flex: 1 },
  noFluxo: { flexGrow: 1 },
  // A cena que cobre o rodapé passa do fim do palco.
  comRodape: {
    overflowX: 'clip',
    overflowY: 'visible',
  } as unknown as { overflow: 'visible' },
  // Folga para o anel de foco da primeira e da última linha: o palco corta o que
  // passa dele.
  comFolga: { paddingVertical: espaco.p8 },
  saindo: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
});

// Uma tela por cima da outra, só durante o movimento: cada uma tem o próprio
// fundo, e a que recua escurece contra o quase preto.
const useEstilosPorCima = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    palco: { backgroundColor: paleta.atrasDaFolha },
    tela: { backgroundColor: paleta.fundo },
    emCima: { zIndex: 1, boxShadow: telaPorCima.sombra },
  }),
);

export type Cena = {
  chave: string;
  desenhar: () => ReactNode;
  // Lugar na ordem (da barra ou dos passos): diz de que lado a cena entra. -1:
  // fora da ordem, troca na hora.
  posicao: number;
  // Abre por cima da cena da mesma posição (registro, Pilares e Modo vitrine):
  // entra da direita enquanto a anterior recua, e na volta sai por onde entrou. O
  // número é a altura na pilha: um registro aberto a partir de outro fica acima.
  porCima?: number;
  // Cobre também o que estiver embaixo do palco (a barra inferior).
  cobreORodape?: boolean;
};

// Nomes das duas camadas, para os e2e do movimento as acharem.
type NomesDasCamadas = { atual: string; saindo: string };

// Quais cenas perdem opacidade fora do lugar: só a que sai (passos do registro)
// ou as duas (Lista e Calendário).
type Esmaece = 'so-a-que-sai' | 'as-duas';

// Uma cena. -1 fora à esquerda, 0 no lugar, 1 fora à direita. A que entra nasce
// fora, do lado para onde a pessoa foi; a que sai vai para o outro lado e some
// ao chegar. As duas andam juntas, quando `andando`. Em `porCima`, a da esquerda
// é a de trás: só recua uma parte da largura e escurece.
function Camada({
  cena,
  sentido,
  saindo,
  andando,
  porCima,
  esmaece,
  noFluxo,
  rodape,
  nomes,
  aoFicarPronta,
  aoSair,
}: {
  cena: Cena;
  sentido: number;
  porCima: boolean;
  saindo: boolean;
  andando: boolean;
  esmaece?: Esmaece;
  noFluxo: boolean;
  rodape: number;
  nomes: NomesDasCamadas;
  aoFicarPronta: () => void;
  aoSair: () => void;
}) {
  const reduzido = useMovimentoReduzido();
  const estilosPorCima = useEstilosPorCima();
  const emCima = porCima && (saindo ? sentido < 0 : sentido > 0);
  const recua = porCima && !emCima;
  const parteDaLargura = recua ? telaPorCima.recuo : 1;
  const opacidadeFora = recua
    ? telaPorCima.opacidade
    : saindo || esmaece === 'as-duas'
      ? deslocamento.opacidadeDaVistaFora
      : 1;
  const comOpacidade = recua || esmaece !== undefined;
  const tempo = !porCima
    ? duracao.vista
    : sentido > 0
      ? duracao.telaAbre
      : duracao.telaVolta;
  const posicao = useSharedValue(sentido);
  const referencia = useAvisarQuandoTiverConteudo(
    !saindo && !andando,
    aoFicarPronta,
  );
  useEffect(() => {
    if (!andando) return;
    posicao.value = withTiming(
      saindo ? -sentido : 0,
      ritmo(tempo, curva.folha, reduzido),
      (terminou) => {
        'worklet';
        if (terminou && saindo) scheduleOnRN(aoSair);
      },
    );
  }, [posicao, andando, saindo, sentido, tempo, aoSair, reduzido]);
  // Parada, a cena fica sem transform: nada de bloco de contenção a mais. A
  // opacidade vai sempre: retirada antes do último quadro, ficaria no valor dele.
  const estilo = useAnimatedStyle(() => ({
    transform:
      posicao.value === 0
        ? []
        : [{ translateX: `${posicao.value * parteDaLargura * 100}%` }],
    opacity: comOpacidade
      ? 1 - Math.abs(posicao.value) * (1 - opacidadeFora)
      : 1,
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
        cena.cobreORodape &&
          rodape > 0 && { [saindo ? 'bottom' : 'marginBottom']: -rodape },
        porCima && estilosPorCima.tela,
        emCima && estilosPorCima.emCima,
        estilo,
      ]}
    >
      {cena.desenhar()}
    </Animated.View>
  );
}

// Troca de cena lado a lado (redesenho, tabela de movimento: troca de área,
// passos do registro, Lista e Calendário): largura inteira, na ordem das
// posições. Na mesma posição, a cena `porCima` abre sobre a outra (registro,
// Pilares e Modo vitrine). As duas ficam montadas durante a troca, e a antiga
// continua a mesma instância. Com "reduzir movimento", ou sem `desliza`, troca na
// hora.
export function Palco({
  cena,
  nomes,
  desliza = true,
  esmaece,
  noFluxo = false,
  rodape = 0,
  aoAssentar,
}: {
  cena: Cena | null;
  nomes: NomesDasCamadas;
  desliza?: boolean | 'so-por-cima';
  esmaece?: Esmaece;
  // Dentro de uma página que rola: o palco tem a altura da cena da vez, e não a
  // da tela.
  noFluxo?: boolean;
  // Altura do que está embaixo do palco agora, para as cenas que o cobrem.
  rodape?: number;
  // A cena da vez está no lugar, sem outra na tela.
  aoAssentar?: () => void;
}) {
  const reduzido = useMovimentoReduzido();
  const estilosPorCima = useEstilosPorCima();
  // A última cena desenhada: é ela que sai quando a chave muda.
  const desenhada = useRef(cena);
  useLayoutEffect(() => {
    desenhada.current = cena;
  });
  const [chaveVista, definirChaveVista] = useState(cena?.chave);
  const [saida, definirSaida] = useState<{
    cena: Cena;
    sentido: number;
    porCima: boolean;
  } | null>(null);
  const [entrada, definirEntrada] = useState(0);
  const [andando, definirAndando] = useState(true);
  if (cena && cena.chave !== chaveVista) {
    const antiga = desenhada.current;
    const aoLado = antiga ? cena.posicao - antiga.posicao : 0;
    const acima = (cena.porCima ?? 0) - (antiga?.porCima ?? 0);
    const comDeslize =
      desliza !== false &&
      (desliza === true || aoLado === 0) &&
      !reduzido &&
      antiga !== null &&
      antiga.posicao >= 0 &&
      cena.posicao >= 0 &&
      (aoLado !== 0 || acima !== 0);
    const sentido = comDeslize ? Math.sign(aoLado || acima) : 0;
    definirChaveVista(cena.chave);
    definirSaida(
      comDeslize ? { cena: antiga, sentido, porCima: aoLado === 0 } : null,
    );
    definirEntrada(sentido);
    definirAndando(!comDeslize);
  }
  const aoSair = useCallback(() => definirSaida(null), []);
  const aoFicarPronta = useCallback(() => definirAndando(true), []);
  const assentada = saida === null ? cena?.chave : undefined;
  useLayoutEffect(() => {
    if (assentada !== undefined) aoAssentar?.();
  }, [assentada, aoAssentar]);

  if (!cena) return null;
  const porCima = saida?.porCima ?? false;
  return (
    <View
      style={[
        estilos.palco,
        noFluxo ? estilos.noFluxo : estilos.cheio,
        rodape > 0 && estilos.comRodape,
        porCima && estilosPorCima.palco,
      ]}
    >
      <Camada
        key={cena.chave}
        cena={cena}
        sentido={entrada}
        porCima={porCima}
        saindo={false}
        andando={andando}
        esmaece={esmaece}
        noFluxo={noFluxo}
        rodape={rodape}
        nomes={nomes}
        aoFicarPronta={aoFicarPronta}
        aoSair={aoSair}
      />
      {saida ? (
        <Camada
          key={saida.cena.chave}
          cena={saida.cena}
          sentido={saida.sentido}
          porCima={porCima}
          saindo
          andando={andando}
          esmaece={esmaece}
          noFluxo={noFluxo}
          rodape={rodape}
          nomes={nomes}
          aoFicarPronta={aoFicarPronta}
          aoSair={aoSair}
        />
      ) : null}
    </View>
  );
}
