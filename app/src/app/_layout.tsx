import { Slot } from 'expo-router';
import { ProvedorDeTema } from '../ui/tema';

export default function LayoutRaiz() {
  return (
    <ProvedorDeTema>
      <Slot />
    </ProvedorDeTema>
  );
}
