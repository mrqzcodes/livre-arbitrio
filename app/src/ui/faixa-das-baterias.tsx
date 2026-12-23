import { StyleSheet, View } from 'react-native';
import { Bateria } from './bateria';
import { criarEstilosDoTema } from './estilos-do-tema';
import { espaco, navegacao, raio, type Cores } from './tokens';

const useEstilos = criarEstilosDoTema((paleta: Cores) =>
  StyleSheet.create({
    faixa: {
      minHeight: navegacao.alturaDaFaixaDasBaterias,
      marginTop: espaco.p8,
      marginHorizontal: espaco.p16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-around',
      borderRadius: raio.grande,
      backgroundColor: paleta.painel,
    },
    // No cabeçalho do computador (guia, p. 12 e 13) as baterias ficam soltas ao
    // lado do título: sem painel, sem raio, sem divisória e sem margem própria.
    faixaNoCabecalho: {
      marginTop: 0,
      marginHorizontal: 0,
      flexShrink: 0,
      gap: espaco.p24,
      justifyContent: 'center',
      borderRadius: 0,
      backgroundColor: 'transparent',
    },
    divisoria: {
      width: 1,
      // 24 de altura, como na prancha D-01 (encaixe-celular).
      height: espaco.p24,
      alignSelf: 'center',
      backgroundColor: paleta.linha,
    },
  }),
);

type Props = {
  // Percentuais já calculados pelo domínio (Leve inteiro, Pesado = 100 - Leve).
  // null = sem valor (sem registros): baterias vazias com traço (D-08).
  leve: number | null;
  pesado: number | null;
  // Faixa dentro do cabeçalho da Evolução, no computador: sem painel nem
  // divisória.
  noCabecalho?: boolean;
};

// Faixa compacta das baterias (D-01), com a onda parada, só no computador: no
// cabeçalho da Evolução (sem painel) e no topo de Pilares (com painel e
// divisória). O diário tem as baterias grandes no topo (redesenho, V1). No celular nenhuma área a mostra (decisão do Eli,
// 18/12/2026).
export function FaixaDasBaterias({ leve, pesado, noCabecalho = false }: Props) {
  const estilos = useEstilos();
  return (
    <View
      testID="faixa-das-baterias"
      style={[estilos.faixa, noCabecalho && estilos.faixaNoCabecalho]}
    >
      <Bateria
        tipo="leve"
        percentual={leve}
        tamanho="compacto"
        emMovimento={false}
      />
      {noCabecalho ? null : (
        <View aria-hidden testID="divisoria" style={estilos.divisoria} />
      )}
      <Bateria
        tipo="pesado"
        percentual={pesado}
        tamanho="compacto"
        emMovimento={false}
      />
    </View>
  );
}
