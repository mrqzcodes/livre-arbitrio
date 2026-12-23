import { useCallback, useMemo, useRef } from 'react';
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { FonteDeRegistros } from '../../dados/bateria-principal';
import { diaLocalDe } from '../../dados/dia-local';
import { useCaminhoDaArea } from '../../ui/caminho-da-area';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { useLayoutDeCelular } from '../../ui/layout';
import {
  espaco,
  familiaDeFonte,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { agruparPorDia, type ItemDaLinha } from './agrupar';
import { lerOrigem } from '../registro-aberto/rotas';
import { AvisoDeApagado, useAvisoDeApagado } from './aviso-de-apagado';
import { CabecalhoDoDiario } from './cabecalho-do-diario';
import { guardarPosicaoDaLista, posicaoDaLista } from './posicao-da-lista';
import { RegistroNaLinha } from './registro-na-linha';
import type { FonteDoPedido } from './use-pedido-do-retorno';
import { useRegistrosDoDiario } from './use-registros-do-diario';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    lista: { flex: 1 },
    conteudo: { paddingBottom: espaco.p24 },
    item: { paddingHorizontal: espaco.p16 },
    vazia: {
      paddingHorizontal: espaco.p16,
      paddingTop: espaco.p16,
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    vaziaNoComputador: { fontSize: tamanhoDeTexto.texto.computador },
    dia: {
      paddingTop: espaco.p16,
      paddingBottom: espaco.p8,
      borderBottomWidth: 1,
      borderBottomColor: paleta.linha,
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.tituloDeSecao.celular,
      fontWeight: '600',
    },
  }),
);

// Texto aprovado do D-08 (C-04).
const linhaDoTempoVazia =
  'Os registros aparecem aqui, do mais recente para o mais antigo.';

type Props = { fonte?: FonteDeRegistros; fonteDoPedido?: FonteDoPedido };

// Aba Linha do tempo (MD-01; guia, p. 11 e 19). Lista virtualizada: só as
// linhas perto da janela existem, então 5.000 registros rolam como 50. A lista
// é o próprio rolador da página; o cabeçalho (data, título, cartão e abas)
// rola junto, como cabeçalho da lista.
export function TelaLinhaDoTempo({ fonte, fonteDoPedido }: Props) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  const leitura = useRegistrosDoDiario(fonte);
  // Rota desta lista: vai na rota do registro aberto, para "voltar" e "apagar"
  // reencontrarem a lista (e a posição) de onde a pessoa saiu.
  const origem = lerOrigem(useCaminhoDaArea());
  const lista = useRef<FlatList<ItemDaLinha>>(null);
  const restaurada = useRef(false);
  const comAviso = useAvisoDeApagado() !== null;
  const itens = useMemo(
    () =>
      leitura.estado === 'pronto'
        ? agruparPorDia(leitura.registros, diaLocalDe(new Date()))
        : [],
    [leitura],
  );
  const cabecalho = useMemo(
    () => (
      <View>
        <CabecalhoDoDiario
          fonte={fonte}
          fonteDoPedido={fonteDoPedido}
          focarTitulo={comAviso}
        />
        <AvisoDeApagado />
      </View>
    ),
    [fonte, fonteDoPedido, comAviso],
  );
  const desenhar = useCallback(
    ({ item }: { item: ItemDaLinha }) =>
      item.tipo === 'dia' ? (
        <View style={estilos.item}>
          <Text role="heading" aria-level={2} style={estilos.dia}>
            {item.rotulo}
          </Text>
        </View>
      ) : (
        <View style={estilos.item}>
          <RegistroNaLinha
            dados={item.dados}
            celular={celular}
            origem={origem}
          />
        </View>
      ),
    [estilos, celular, origem],
  );
  const aoRolar = useCallback(
    (evento: NativeSyntheticEvent<NativeScrollEvent>) => {
      // Só guarda depois de reencontrar a posição: o primeiro desenho, no topo,
      // não apaga a que estava guardada.
      if (restaurada.current)
        guardarPosicaoDaLista(origem, evento.nativeEvent.contentOffset.y);
    },
    [origem],
  );
  // Volta à posição de antes. A lista é virtualizada e cresce conforme desenha:
  // tenta a cada mudança de tamanho até o conteúdo alcançar a posição. Se a
  // lista terminou menor que a posição (apagou perto do fim), vai ao fim e dá
  // a restauração por feita, para a posição voltar a ser guardada.
  const aoMudarOTamanho = useCallback(
    (_largura: number, altura: number) => {
      if (restaurada.current) return;
      const alvo = posicaoDaLista(origem);
      if (alvo === 0) {
        restaurada.current = true;
        return;
      }
      lista.current?.scrollToOffset({ offset: alvo, animated: false });
      if (altura > alvo || leitura.estado === 'pronto')
        restaurada.current = true;
    },
    [origem, leitura.estado],
  );
  return (
    <FlatList
      ref={lista}
      testID="lista-do-diario"
      style={estilos.lista}
      onScroll={aoRolar}
      scrollEventThrottle={100}
      onContentSizeChange={aoMudarOTamanho}
      contentContainerStyle={estilos.conteudo}
      data={itens}
      renderItem={desenhar}
      keyExtractor={(item) => item.chave}
      ListHeaderComponent={cabecalho}
      ListEmptyComponent={
        leitura.estado === 'pronto' ? (
          <Text style={[estilos.vazia, !celular && estilos.vaziaNoComputador]}>
            {linhaDoTempoVazia}
          </Text>
        ) : undefined
      }
      initialNumToRender={12}
      maxToRenderPerBatch={12}
      windowSize={7}
      removeClippedSubviews
    />
  );
}
