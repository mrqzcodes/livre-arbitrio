import { Slot } from 'expo-router';
import { EstruturaDeNavegacao } from '../../ui/estrutura-de-navegacao';
import { FaixaLigada } from '../../ui/faixa-ligada';

export default function LayoutDasAreas() {
  return (
    <EstruturaDeNavegacao faixa={<FaixaLigada />}>
      <Slot />
    </EstruturaDeNavegacao>
  );
}
