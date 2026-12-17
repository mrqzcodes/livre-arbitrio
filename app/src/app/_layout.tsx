import { Slot } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useDiarioApagadoEmOutraAba } from '../telas/boas-vindas/diario-apagado-em-outra-aba';
import { PortaoDasBoasVindas } from '../telas/boas-vindas/portao';
import { useIniciarPwa } from '../ui/iniciar-pwa';
import { ProvedorDeTema } from '../ui/tema';

const estilos = StyleSheet.create({
  escondida: { display: 'none' },
  cheia: { flex: 1 },
});

// O portão das boas-vindas (D-07) fica aqui, num ponto só: vale para qualquer
// rota aberta no primeiro uso.
export default function LayoutRaiz() {
  useIniciarPwa();
  // Escondido, e não desmontado, enquanto confere a volta da memória do
  // navegador: se o diário não mudou, o rascunho continua como estava.
  const conferindo = useDiarioApagadoEmOutraAba();
  return (
    <ProvedorDeTema>
      <View
        aria-hidden={conferindo ? true : undefined}
        style={conferindo ? estilos.escondida : estilos.cheia}
      >
        <PortaoDasBoasVindas>
          <Slot />
        </PortaoDasBoasVindas>
      </View>
    </ProvedorDeTema>
  );
}
