import { Slot } from 'expo-router';
import { useIniciarPwa } from '../ui/iniciar-pwa';
import { ProvedorDeTema } from '../ui/tema';

export default function LayoutRaiz() {
  useIniciarPwa();
  return (
    <ProvedorDeTema>
      <Slot />
    </ProvedorDeTema>
  );
}
