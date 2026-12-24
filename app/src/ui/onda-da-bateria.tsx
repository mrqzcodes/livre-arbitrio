import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { PropsDaOnda } from './onda-da-bateria.tipos';

// Onda da bateria no nativo: a mesma onda, parada, sem animação. Existe só
// para o app compilar e para os testes nativos; a onda animada nativa fica
// para quando entrarem Android e iOS (decisão do Eli, 02/12/2026).
const caminhoDaCrista = 'M0 4 q6 -4 12 0 t12 0 t12 0 t12 0';

export function OndaDaBateria({
  nivel,
  cor,
  crista,
  altura,
  topo,
}: PropsDaOnda) {
  return (
    <View
      testID="liquido"
      style={{
        position: 'absolute',
        left: 0,
        bottom: 0,
        width: '100%',
        height: `${nivel}%`,
      }}
    >
      <View
        testID="corpo-do-liquido"
        style={{
          position: 'absolute',
          // No pé da onda, como na web: nada de cor acima da parte baixa dela.
          top: topo + altura,
          right: 0,
          bottom: 0,
          left: 0,
          backgroundColor: cor,
        }}
      />
      <View
        testID="onda"
        style={{
          position: 'absolute',
          left: 0,
          top: topo,
          width: '200%',
          height: altura,
        }}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 48 8"
          preserveAspectRatio="none"
          style={{ overflow: 'visible' }}
        >
          <Path d={`${caminhoDaCrista} V16 H0 Z`} fill={cor} />
          <Path
            d={caminhoDaCrista}
            fill="none"
            stroke={crista}
            strokeWidth={1.5}
          />
        </Svg>
      </View>
    </View>
  );
}
