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
    // No cabeçalho do computador a margem é do cabeçalho, não da faixa.
    faixaNoCabecalho: { marginTop: 0, marginHorizontal: 0, flexShrink: 0 },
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
  // Faixa dentro do cabeçalho de Meu diário, no computador.
  noCabecalho?: boolean;
};

// Faixa compacta do cabeçalho no celular (D-01), em todas as áreas menos
// Meu diário: as duas baterias com a onda parada.
export function FaixaDasBaterias({ leve, pesado, noCabecalho = false }: Props) {
  const estilos = useEstilos();
  return (
    <View style={[estilos.faixa, noCabecalho && estilos.faixaNoCabecalho]}>
      <Bateria
        tipo="leve"
        percentual={leve}
        tamanho="compacto"
        emMovimento={false}
      />
      <View aria-hidden testID="divisoria" style={estilos.divisoria} />
      <Bateria
        tipo="pesado"
        percentual={pesado}
        tamanho="compacto"
        emMovimento={false}
      />
    </View>
  );
}
