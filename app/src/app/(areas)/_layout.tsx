import { Slot } from 'expo-router';
import { EstruturaDeNavegacao } from '../../ui/estrutura-de-navegacao';

// Faixa das baterias: ainda sem dados para mostrar (ver a F0-08b).
export default function LayoutDasAreas() {
  return (
    <EstruturaDeNavegacao>
      <Slot />
    </EstruturaDeNavegacao>
  );
}
