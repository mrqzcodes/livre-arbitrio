import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import type { RegistroCompleto } from '../../dados/repositorio';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import {
  diario,
  espaco,
  familiaDeFonte,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { textoSemAnotacao } from '../registro/tela-revisar-registro';
import { hrefDoRetorno } from '../registro-aberto/rotas';
import { perguntaDoPedido, rotuloResponder } from './pedido-do-retorno-textos';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    pedido: {
      flexDirection: 'row',
      alignItems: 'center',
      columnGap: diario.pedido.entreColunas,
      marginTop: espaco.p16,
      marginHorizontal: espaco.p16,
      paddingBottom: espaco.p16,
      borderBottomWidth: 1,
      borderBottomColor: paleta.linha,
    },
    textos: { flex: 1, minWidth: 0, rowGap: diario.pedido.entreLinhas },
    pergunta: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.texto.celular,
      fontWeight: '600',
    },
    trecho: {
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.texto.celular,
    },
    semAnotacao: {
      color: paleta.textoDeApoio,
      fontFamily: familiaDeFonte.semSerifa,
    },
  }),
);

type Props = { escolha: RegistroCompleto; hoje: string };

// Pedido de retorno em uma linha (redesenho, N3): a pergunta, o trecho da
// escolha que aguarda há mais tempo e "Responder", que abre o formulário do
// retorno (ER-02). O resto do pedido fica em Escolhas e retornos.
export function PedidoDoRetorno({ escolha: { registro }, hoje }: Props) {
  const estilos = useEstilos();
  const roteador = useRouter();
  const texto = (registro.texto ?? '').trim();
  return (
    <View style={estilos.pedido}>
      <View style={estilos.textos}>
        <Text role="heading" aria-level={2} style={estilos.pergunta}>
          {perguntaDoPedido(registro.dia_local, hoje)}
        </Text>
        <Text
          numberOfLines={1}
          style={[estilos.trecho, texto === '' && estilos.semAnotacao]}
        >
          {texto === '' ? textoSemAnotacao : `“${texto}”`}
        </Text>
      </View>
      <Botao
        rotulo={rotuloResponder}
        variante="secundario"
        tamanho="compacto"
        aoPressionar={() => roteador.push(hrefDoRetorno(registro.id))}
      />
    </View>
  );
}
