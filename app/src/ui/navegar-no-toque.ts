import { unstable_useIsNavigating as useNavegando } from 'expo-router';
import { useLayoutEffect, useReducer } from 'react';

// O expo-router põe a navegação numa fila e só grava o endereço numa tarefa seguinte
// ao toque. Um "voltar" do navegador que chegasse nesse meio-tempo já teria mudado o
// passo do histórico, e o endereço cairia no passo errado (BUG-02). Uma atualização
// urgente enquanto há navegação na fila faz o React terminá-la ainda no toque.
export function NavegarNoToque() {
  const navegando = useNavegando();
  const [, terminarAgora] = useReducer((vezes: number) => vezes + 1, 0);
  useLayoutEffect(() => {
    if (navegando) terminarAgora();
  }, [navegando]);
  return null;
}
