import type { SituacaoDaEscolha } from '@livre-arbitrio/dominio';
import { memo, useCallback, useMemo, type ReactNode } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
} from 'react-native';
import { MensagemDeErro } from '../../ui/mensagem-de-erro';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { TituloDaArea } from '../../ui/titulo-da-area';
import {
  espaco,
  familiaDeFonte,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { AvisoDeApagado, useAvisoDeApagado } from '../diario/aviso-de-apagado';
import { useVoltaAPosicao } from '../diario/posicao-da-lista';
import { TituloDeSecao } from '../registro-aberto/blocos';
import { alturaMinimaDoCartao, CartaoDaEscolha } from './cartao-da-escolha';
import {
  areaVazia,
  areaVaziaApoio,
  erroAoCarregar,
  textoDaArea,
  tituloDaArea,
  titulosDasSecoes,
} from './textos';
import {
  ordemDasSecoes,
  useEscolhasERetornos,
  type EscolhaDaArea,
  type FonteDaArea,
} from './use-escolhas-e-retornos';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    tela: { flex: 1 },
    pagina: { width: '100%', maxWidth: 640, paddingHorizontal: espaco.p16 },
    apresentacao: { gap: espaco.p24 },
    conteudo: { paddingBottom: espaco.p24 },
    texto: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    // Respiros, e não margens: a lista mede a altura de cada item.
    item: { paddingTop: espaco.p12 },
    abreASecao: { paddingTop: espaco.p24, gap: espaco.p12 },
    vazia: { gap: espaco.p8 },
    textoVazio: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    apoio: { color: paleta.textoDeApoio },
    ligacao: { alignItems: 'flex-start', paddingLeft: espaco.p24 },
    linhaDeLigacao: {
      width: 2,
      height: espaco.p16,
      backgroundColor: paleta.linhaDeLigacao,
    },
  }),
);

// Rota desta área (uma das `origem` conhecidas de `lerOrigem`): vai ao registro
// aberto, para "voltar" e "apagar" reencontrarem a área e a posição.
const origem = '/escolhas-e-retornos';

type ItemDaArea = EscolhaDaArea & {
  situacao: SituacaoDaEscolha;
  // Lugar na seção, a partir de 1. O primeiro leva o título dela.
  lugar: number;
  quantosNaSecao: number;
};

// Uma escolha e, embaixo, o retorno dela, unidos pela linha (D-04). O leitor de
// tela recebe o lugar e o total da seção: na lista só há os itens perto da tela.
const Item = memo(function Item({
  item: { dados, prazo, retorno, situacao, lugar, quantosNaSecao },
  hoje,
}: {
  item: ItemDaArea;
  hoje: string;
}) {
  const estilos = useEstilos();
  return (
    <View
      role="listitem"
      aria-posinset={lugar}
      aria-setsize={quantosNaSecao}
      style={lugar === 1 ? estilos.abreASecao : estilos.item}
    >
      {lugar === 1 ? (
        <TituloDeSecao texto={titulosDasSecoes[situacao]} />
      ) : null}
      <View>
        <CartaoDaEscolha
          dados={dados}
          origem={origem}
          hoje={hoje}
          situacao={situacao}
          prazo={prazo}
          comResponder={situacao === 'aguardando'}
        />
        {retorno ? (
          <>
            <View aria-hidden style={estilos.ligacao}>
              <View testID="linha-de-ligacao" style={estilos.linhaDeLigacao} />
            </View>
            <CartaoDaEscolha dados={retorno} origem={origem} hoje={hoje} />
          </>
        ) : null}
      </View>
    </View>
  );
});

// O rolador da tela é o da lista virtualizada, que entrega os itens em `children`:
// o título e o texto da área vão antes deles, fora da lista do leitor de tela.
function Rolador({
  topo,
  comItens,
  children,
  ...rolagem
}: ScrollViewProps & { topo: ReactNode; comItens: boolean }) {
  const estilos = useEstilos();
  return (
    <ScrollView {...rolagem}>
      {topo}
      {comItens ? (
        <View role="list" style={estilos.pagina}>
          {children}
        </View>
      ) : null}
    </ScrollView>
  );
}

type Props = { fonte?: FonteDaArea };

// Área Escolhas e retornos (ER-03; D-04). Só mostra: as escolhas por situação e
// a ordem vêm do domínio. Cada cartão abre o registro (D-03); não há edição. A
// lista é virtualizada, como a do diário: só os itens perto da janela existem.
export function TelaEscolhasERetornos({ fonte }: Props) {
  const estilos = useEstilos();
  const leitura = useEscolhasERetornos(fonte);
  const comAviso = useAvisoDeApagado() !== null;
  const pronta = leitura.estado === 'pronto';
  const itens = useMemo(
    () =>
      leitura.estado === 'pronto'
        ? ordemDasSecoes.flatMap((situacao) =>
            leitura.secoes[situacao].map(
              (escolha, indice, { length: quantosNaSecao }): ItemDaArea => ({
                ...escolha,
                situacao,
                lugar: indice + 1,
                quantosNaSecao,
              }),
            ),
          )
        : [],
    [leitura],
  );
  const { aoRolar, daLista } = useVoltaAPosicao({
    rota: origem,
    pronto: pronta,
    quantosItens: itens.length,
    // Nenhum item é mais baixo: um cartão e o respiro.
    alturaMinimaDaLinha: alturaMinimaDoCartao + espaco.p12,
  });
  const comItens = itens.length > 0;
  const rolar = useCallback(
    (rolagem: ScrollViewProps) => (
      <Rolador
        {...rolagem}
        comItens={comItens}
        topo={
          <>
            <TituloDaArea titulo={tituloDaArea} focar={comAviso} semRolar />
            <AvisoDeApagado />
            <View style={[estilos.pagina, estilos.apresentacao]}>
              <Text style={estilos.texto}>{textoDaArea}</Text>
              {leitura.estado === 'falha' ? (
                <MensagemDeErro
                  id="erro-ao-carregar"
                  texto={erroAoCarregar}
                  alerta
                />
              ) : null}
              {pronta && !comItens ? (
                <View style={estilos.vazia}>
                  <Text style={estilos.textoVazio}>{areaVazia}</Text>
                  <Text style={[estilos.textoVazio, estilos.apoio]}>
                    {areaVaziaApoio}
                  </Text>
                </View>
              ) : null}
            </View>
          </>
        }
      />
    ),
    [estilos, comItens, comAviso, leitura.estado, pronta],
  );
  const hoje = pronta ? leitura.hoje : '';
  const desenhar = useCallback(
    ({ item }: { item: ItemDaArea }) => <Item item={item} hoje={hoje} />,
    [hoje],
  );
  return (
    <FlatList
      {...daLista}
      testID="lista-de-escolhas"
      style={estilos.tela}
      contentContainerStyle={estilos.conteudo}
      onScroll={({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) =>
        aoRolar(nativeEvent.contentOffset.y)
      }
      renderScrollComponent={rolar}
      data={itens}
      renderItem={desenhar}
      keyExtractor={(item) => item.dados.registro.id}
    />
  );
}
