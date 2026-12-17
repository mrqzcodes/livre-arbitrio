import { Slot } from 'expo-router';
import { useDiarioApagadoEmOutraAba } from '../telas/boas-vindas/diario-apagado-em-outra-aba';
import { PortaoDasBoasVindas } from '../telas/boas-vindas/portao';
import { useIniciarPwa } from '../ui/iniciar-pwa';
import { ProvedorDeTema } from '../ui/tema';

// O portão das boas-vindas (D-07) fica aqui, num ponto só: vale para qualquer
// rota aberta no primeiro uso.
export default function LayoutRaiz() {
  useIniciarPwa();
  useDiarioApagadoEmOutraAba();
  return (
    <ProvedorDeTema>
      <PortaoDasBoasVindas>
        <Slot />
      </PortaoDasBoasVindas>
    </ProvedorDeTema>
  );
}
