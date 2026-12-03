import { Slot } from 'expo-router';
import { EstruturaDeNavegacao } from '../../ui/estrutura-de-navegacao';

// Faixa das baterias: ainda sem dados para mostrar (ver a dúvida da F0-08).
export default function LayoutDasAreas() {
  return (
    <EstruturaDeNavegacao>
      <Slot />
    </EstruturaDeNavegacao>
  );
}
