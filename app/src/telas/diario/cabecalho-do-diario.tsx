import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { FonteDeRegistros } from '../../dados/bateria-principal';
import { AbasDoDiario } from '../../ui/abas-do-diario';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { useNoCliente } from '../../ui/layout';
import { TituloDaArea } from '../../ui/titulo-da-area';
import {
  espaco,
  familiaDeFonte,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { PedidoDoRetorno } from './pedido-do-retorno';
import type { FonteDoPedido } from './use-pedido-do-retorno';
import { CartaoDoDiario } from './cartao-do-diario';
import { dataCompleta } from './agrupar';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    data: {
      paddingHorizontal: espaco.p16,
      paddingTop: espaco.p8,
      color: paleta.texto,
      fontFamily: familiaDeFonte.serifada,
      fontSize: tamanhoDeTexto.textoAuxiliar.celular,
    },
    titulo: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingRight: espaco.p16,
    },
    nome: { flex: 1, minWidth: 0 },
    espaco: { height: espaco.p16 },
  }),
);

type Props = {
  fonte?: FonteDeRegistros;
  fonteDoPedido?: FonteDoPedido;
  hoje?: Date;
  // Leva o foco ao título sem rolar (ao voltar de apagar um registro).
  focarTitulo?: boolean;
};

// Topo de Meu diário (guia, p. 11 e 19): data, título com "Novo registro",
// cartão das baterias e as três abas. Vai antes da lista na linha do tempo e
// antes do conteúdo nas outras abas.
export function CabecalhoDoDiario({
  fonte,
  fonteDoPedido,
  hoje,
  focarTitulo,
}: Props) {
  const estilos = useEstilos();
  const roteador = useRouter();
  const [focoPorAgoraNao, definirFocoPorAgoraNao] = useState(false);
  // A data do dia e o Botao (que pinta pelo tema ativo, sem atributo style na
  // CSP) não podem ir no HTML estático: entram depois da hidratação.
  const noCliente = useNoCliente();
  return (
    <View>
      {noCliente ? (
        <Text style={estilos.data}>{dataCompleta(hoje ?? new Date())}</Text>
      ) : null}
      <View style={estilos.titulo}>
        <View style={estilos.nome}>
          <TituloDaArea
            titulo="Meu diário"
            focar={focarTitulo || focoPorAgoraNao}
            semRolar
          />
        </View>
        {noCliente ? (
          <Botao
            rotulo="Novo registro"
            icone="mais"
            aoPressionar={() => roteador.push('/novo-registro')}
          />
        ) : null}
      </View>
      {noCliente ? (
        <PedidoDoRetorno
          fonte={fonteDoPedido}
          aoSumirDepoisDeAgoraNao={() => definirFocoPorAgoraNao(true)}
        />
      ) : null}
      <CartaoDoDiario fonte={fonte} />
      <View style={estilos.espaco} />
      <AbasDoDiario />
    </View>
  );
}
