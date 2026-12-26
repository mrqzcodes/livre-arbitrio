import { Slot } from 'expo-router';
import { useDiarioApagadoEmOutraAba } from '../telas/boas-vindas/diario-apagado-em-outra-aba';
import { PortaoDasBoasVindas } from '../telas/boas-vindas/portao';
import { useFocoDeQuemSome } from '../ui/foco-ao-voltar';
import { useIniciarPwa } from '../ui/iniciar-pwa';
import { ouvirPedidoDeInstalacao } from '../ui/pedido-de-instalacao';
import { ProvedorDeTema } from '../ui/tema';

// O pedido de instalação é ouvido desde a carga do módulo, antes de qualquer
// efeito, para não perder o evento (PD-04).
ouvirPedidoDeInstalacao();

// O portão das boas-vindas (D-07) fica aqui, num ponto só: vale para qualquer
// rota aberta no primeiro uso.
export default function LayoutRaiz() {
  useIniciarPwa();
  useDiarioApagadoEmOutraAba();
  useFocoDeQuemSome();
  return (
    <ProvedorDeTema>
      <PortaoDasBoasVindas>
        <Slot />
      </PortaoDasBoasVindas>
    </ProvedorDeTema>
  );
}
