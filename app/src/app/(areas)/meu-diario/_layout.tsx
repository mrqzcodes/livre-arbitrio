import { Slot } from 'expo-router';
import { AbasDoDiario } from '../../../ui/abas-do-diario';
import { useLayoutDeCelular } from '../../../ui/estrutura-de-navegacao';
import { FaixaLigada } from '../../../ui/faixa-ligada';

// A faixa das baterias vem antes das abas (guia p. 16), só no celular.
export default function LayoutDoDiario() {
  const celular = useLayoutDeCelular();
  return (
    <>
      {celular && <FaixaLigada />}
      <AbasDoDiario />
      <Slot />
    </>
  );
}
