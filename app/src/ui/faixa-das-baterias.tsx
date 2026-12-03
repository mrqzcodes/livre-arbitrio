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
    divisoria: {
      width: 1,
      alignSelf: 'stretch',
      marginVertical: espaco.p8,
      backgroundColor: paleta.linha,
    },
  }),
);

type Props = {
  // Percentuais já calculados pelo domínio (Leve inteiro, Pesado = 100 - Leve).
  leve: number;
  pesado: number;
};

// Faixa compacta do cabeçalho no celular (guia p. 12 a 18; D-01): as duas
// baterias com a onda parada.
export function FaixaDasBaterias({ leve, pesado }: Props) {
  const estilos = useEstilos();
  return (
    <View style={estilos.faixa}>
      <Bateria
        tipo="leve"
        percentual={leve}
        tamanho="compacto"
        emMovimento={false}
      />
      <View aria-hidden style={estilos.divisoria} />
      <Bateria
        tipo="pesado"
        percentual={pesado}
        tamanho="compacto"
        emMovimento={false}
      />
    </View>
  );
}
