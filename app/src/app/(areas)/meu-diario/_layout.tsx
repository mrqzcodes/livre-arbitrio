import { Slot } from 'expo-router';
import { AbasDoDiario } from '../../../ui/abas-do-diario';

// Meu diário não mostra a faixa das baterias (decisão do Eli em 05/12/2026): as
// baterias ficam só no cartão grande (MD-01).
export default function LayoutDoDiario() {
  return (
    <>
      <AbasDoDiario />
      <Slot />
    </>
  );
}
