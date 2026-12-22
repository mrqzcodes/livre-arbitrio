import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { FonteDeRegistros } from '../../dados/bateria-principal';
import { AbasDoDiario } from '../../ui/abas-do-diario';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { FaixaLigada } from '../../ui/faixa-ligada';
import { useLayoutDeCelular, useNoCliente } from '../../ui/layout';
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
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.textoAuxiliar.celular,
    },
    titulo: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingRight: espaco.p16,
    },
    nome: { flex: 1, minWidth: 0 },
    nomeQueQuebra: { flexGrow: 1, flexShrink: 1, minWidth: 0 },
    faixaDoCabecalho: { marginHorizontal: espaco.p16 },
    // Zoom de 200% ou fonte ampliada: faixa e botão descem para a linha de baixo.
    tituloQueQuebra: { flexWrap: 'wrap', rowGap: espaco.p8 },

    espaco: { height: espaco.p16 },
  }),
);

type Props = {
  fonte?: FonteDeRegistros;
  fonteDoPedido?: FonteDoPedido;
  hoje?: Date;
  // Leva o foco ao título sem rolar (ao voltar de apagar um registro).
  focarTitulo?: boolean;
  // Calendário, no computador: baterias à direita do título (F0-08d; guia,
  // p. 12), no lugar do cartão. A Linha do tempo só tem o cartão grande.
  comBaterias?: boolean;
};

// Topo de Meu diário (guia, p. 11 e 19): data, título com "Novo registro",
// cartão das baterias e as abas Lista e Calendário (redesenho, N2). Vai antes
// da lista na linha do tempo e antes do conteúdo do calendário. No celular,
// "Novo registro" fica no meio da barra inferior (N1), não no título.
export function CabecalhoDoDiario({
  fonte,
  fonteDoPedido,
  hoje,
  focarTitulo,
  comBaterias = false,
}: Props) {
  const estilos = useEstilos();
  const roteador = useRouter();
  const [focoPorAgoraNao, definirFocoPorAgoraNao] = useState(false);
  // A data do dia e o Botao (que pinta pelo tema ativo, sem atributo style na
  // CSP) não podem ir no HTML estático: entram depois da hidratação.
  const noCliente = useNoCliente();
  const celular = useLayoutDeCelular();
  // No computador, o Calendário troca o cartão grande pelas baterias do
  // cabeçalho (decisão do Eli, 17/12/2026): o cartão nem é montado.
  const mostrarFaixaNoCabecalho = comBaterias && !celular;
  return (
    <View>
      {noCliente ? (
        <Text style={estilos.data}>{dataCompleta(hoje ?? new Date())}</Text>
      ) : null}
      <View
        style={[
          estilos.titulo,
          mostrarFaixaNoCabecalho && estilos.tituloQueQuebra,
        ]}
      >
        <View
          style={mostrarFaixaNoCabecalho ? estilos.nomeQueQuebra : estilos.nome}
        >
          <TituloDaArea
            titulo="Meu diário"
            focar={focarTitulo || focoPorAgoraNao}
            semRolar
          />
        </View>
        {mostrarFaixaNoCabecalho ? (
          <View style={estilos.faixaDoCabecalho}>
            <FaixaLigada fonte={fonte} noCabecalho />
          </View>
        ) : null}
        {noCliente && !celular ? (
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
      {mostrarFaixaNoCabecalho ? null : <CartaoDoDiario fonte={fonte} />}
      <View style={estilos.espaco} />
      <AbasDoDiario />
    </View>
  );
}
