import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { diaLocalDe } from '../../dados/dia-local';
import { Botao } from '../../ui/botao';
import { criarEstilosDoTema } from '../../ui/estilos-do-tema';
import { useLayoutDeCelular, useNoCliente } from '../../ui/layout';
import { TituloDaArea } from '../../ui/titulo-da-area';
import {
  espaco,
  familiaDeFonte,
  tamanhoDeTexto,
  type Cores,
} from '../../ui/tokens';
import { dataCompleta } from './agrupar';
import { BateriasNoTitulo, type Assentar } from './baterias-do-topo';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    cabecalho: { backgroundColor: paleta.painel },
    data: {
      // A linha existe antes de a data chegar: o título não desce.
      minHeight: espaco.p8 + tamanhoDeTexto.texto.computador,
      paddingHorizontal: espaco.p16,
      paddingTop: espaco.p8,
      color: paleta.texto,
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: tamanhoDeTexto.textoAuxiliar.celular,
      lineHeight: tamanhoDeTexto.texto.computador,
    },
    titulo: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingRight: espaco.p16,
    },
    nome: { flex: 1, minWidth: 0 },
    novoRegistro: { paddingLeft: espaco.p24 },
  }),
);

type Props = {
  hoje: Date;
  baterias: Assentar | undefined;
  recolhimento: SharedValue<number>;
  // Leva o foco ao título sem rolar (ao voltar de apagar um registro).
  focarTitulo: boolean;
};

// Topo de Meu diário, parado enquanto o resto rola: data, título e, conforme as
// baterias grandes saem, as pequenas (redesenho, V1). No celular, "Novo registro"
// fica no meio da barra inferior (N1), não aqui.
export function CabecalhoDoDiario({
  hoje,
  baterias,
  recolhimento,
  focarTitulo,
}: Props) {
  const estilos = useEstilos();
  const roteador = useRouter();
  // A data do dia e o Botao (que pinta pelo tema ativo, sem atributo style na
  // CSP) não podem ir no HTML estático: entram depois da hidratação.
  const noCliente = useNoCliente();
  const celular = useLayoutDeCelular();
  return (
    <View style={estilos.cabecalho}>
      <Text style={estilos.data}>{noCliente ? dataCompleta(hoje) : ''}</Text>
      <View style={estilos.titulo}>
        <View style={estilos.nome}>
          <TituloDaArea titulo="Meu diário" focar={focarTitulo} semRolar />
        </View>
        {baterias === undefined ? null : (
          <BateriasNoTitulo
            key={diaLocalDe(hoje)}
            baterias={baterias}
            recolhimento={recolhimento}
          />
        )}
        {noCliente && !celular ? (
          <View style={estilos.novoRegistro}>
            <Botao
              rotulo="Novo registro"
              icone="mais"
              aoPressionar={() => roteador.push('/novo-registro')}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}
