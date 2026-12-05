import { Slot } from 'expo-router';
import { AbasDoDiario } from '../../../ui/abas-do-diario';

export default function LayoutDoDiario() {
  return (
    <>
      <AbasDoDiario />
      <Slot />
    </>
  );
}
