import {
  createElement,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { Dimensions, View, type FlatList } from 'react-native';

// Posição de rolagem de cada lista (a do diário e a de Escolhas e retornos), só na
// memória da sessão, para que "Voltar" e o fim de "apagar" deixem a lista onde a
// pessoa estava. A chave é a rota da lista; o valor é só um número (nada de
// conteúdo de registro).

const posicoes = new Map<string, number>();

export function guardarPosicaoDaLista(rota: string, deslocamento: number) {
  posicoes.set(rota, deslocamento);
}

export function posicaoDaLista(rota: string): number {
  return posicoes.get(rota) ?? 0;
}

const LINHAS_DE_INICIO = 12;

// A lista mantém desenhadas as linhas em volta da que tem o foco, mas só sabe qual é
// por `onFocusCapture`, que o View do react-native-web descarta. Sem isso, segurar
// Tab chega ao fim das linhas desenhadas antes de as próximas existirem, e o foco sai
// da lista (VF-23). O `onFocus` da web também recebe o foco de dentro da linha.
function Celula({
  children,
  onFocusCapture: aoFocar,
  onLayout: aoMedir,
  style: estilo,
}: {
  children: ReactNode;
  onFocusCapture?: (evento: never) => void;
  onLayout?: ComponentProps<typeof View>['onLayout'];
  style: ComponentProps<typeof View>['style'];
}) {
  return createElement(
    View,
    { onFocus: aoFocar, onLayout: aoMedir, style: estilo } as object,
    children,
  );
}

/**
 * Lista virtualizada que guarda a posição e, ao montar, volta a ela: `daLista` vai
 * na FlatList, e `aoRolar` recebe cada posição. `rota: null` não guarda nem volta.
 */
export function useVoltaAPosicao({
  rota,
  pronto,
  quantosItens,
  alturaMinimaDaLinha,
}: {
  rota: string | null;
  pronto: boolean;
  quantosItens: number;
  alturaMinimaDaLinha: number;
}) {
  const lista = useRef<FlatList>(null);
  // Posição a reencontrar, se a pessoa volta de um registro. A lista só tem a
  // altura das linhas já desenhadas: por isso nasce com as que levam até lá.
  const [alvo] = useState(() => (rota === null ? 0 : posicaoDaLista(rota)));
  const [alturaDaJanela] = useState(() => Dimensions.get('window').height);
  const [linhas, definirLinhas] = useState(() =>
    alvo === 0
      ? LINHAS_DE_INICIO
      : Math.ceil((alvo + alturaDaJanela) / alturaMinimaDaLinha),
  );
  const restaurada = useRef(alvo === 0);
  const ultimaPosicao = useRef(0);
  const aoRolar = useCallback(
    (posicao: number) => {
      // Ao reencontrar a posição, a lista só desce. Se subiu, foi a pessoa: o app
      // para de insistir.
      if (posicao < ultimaPosicao.current) restaurada.current = true;
      if (restaurada.current) {
        // Só guarda depois de reencontrar a posição: antes disso, apagaria a que
        // estava guardada.
        if (rota !== null) guardarPosicaoDaLista(rota, posicao);
        // A pessoa rolou, e as alturas já são conhecidas: volta a ter só as
        // linhas perto da janela.
        if (posicao !== ultimaPosicao.current) definirLinhas(LINHAS_DE_INICIO);
      }
      ultimaPosicao.current = posicao;
    },
    [rota],
  );
  const irAoAlvo = useCallback(() => {
    if (pronto && !restaurada.current)
      lista.current?.scrollToOffset({ offset: alvo, animated: false });
  }, [pronto, alvo]);
  // Antes de pintar: a pessoa não vê o alto da lista e depois um salto.
  useLayoutEffect(irAoAlvo, [irAoAlvo]);
  // A lista cresce conforme desenha: tenta a cada tamanho até caber a posição. Se
  // já desenhou tudo (apagou perto do fim), a lista acabou antes: fica no fim.
  const aoMudarOTamanho = useCallback(
    (_largura: number, altura: number) => {
      irAoAlvo();
      if (pronto && (altura >= alvo + alturaDaJanela || linhas >= quantosItens))
        restaurada.current = true;
    },
    [irAoAlvo, pronto, alvo, alturaDaJanela, linhas, quantosItens],
  );
  return {
    aoRolar,
    daLista: {
      ref: lista,
      scrollEventThrottle: 100,
      onContentSizeChange: aoMudarOTamanho,
      initialNumToRender: linhas,
      maxToRenderPerBatch: LINHAS_DE_INICIO,
      windowSize: 7,
      CellRendererComponent: Celula,
    },
  };
}
