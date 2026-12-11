import { useCallback, useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { FonteDeRegistros } from '../../dados/bateria-principal';
import { diaLocalDe } from '../../dados/dia-local';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { useLayoutDeCelular } from '../../ui/layout';
import {
  espaco,
  familiaDeFonte,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { agruparPorDia, type ItemDaLinha } from './agrupar';
import { CabecalhoDoDiario } from './cabecalho-do-diario';
import { RegistroNaLinha } from './registro-na-linha';
import { useRegistrosDoDiario } from './use-registros-do-diario';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    lista: { flex: 1 },
    conteudo: { paddingBottom: espaco.p24 },
    item: { paddingHorizontal: espaco.p16 },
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

type Props = { fonte?: FonteDeRegistros };

// Aba Linha do tempo (MD-01; guia, p. 11 e 19). Lista virtualizada: só as
// linhas perto da janela existem, então 5.000 registros rolam como 50. A lista
// é o próprio rolador da página; o cabeçalho (data, título, cartão e abas)
// rola junto, como cabeçalho da lista.
export function TelaLinhaDoTempo({ fonte }: Props) {
  const estilos = useEstilos();
  const celular = useLayoutDeCelular();
  const leitura = useRegistrosDoDiario(fonte);
  const itens = useMemo(
    () =>
      leitura.estado === 'pronto'
        ? agruparPorDia(leitura.registros, diaLocalDe(new Date()))
        : [],
    [leitura],
  );
  const cabecalho = useMemo(() => <CabecalhoDoDiario fonte={fonte} />, [fonte]);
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
          <RegistroNaLinha dados={item.dados} celular={celular} />
        </View>
      ),
    [estilos, celular],
  );
  return (
    <FlatList
      style={estilos.lista}
      contentContainerStyle={estilos.conteudo}
      data={itens}
      renderItem={desenhar}
      keyExtractor={(item) => item.chave}
      ListHeaderComponent={cabecalho}
      initialNumToRender={12}
      maxToRenderPerBatch={12}
      windowSize={7}
      removeClippedSubviews
    />
  );
}
