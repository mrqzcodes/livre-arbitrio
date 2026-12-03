import { useWindowDimensions } from 'react-native';

// Largura da janela em px. Fica num módulo próprio para os testes fixarem o
// tamanho da tela.
export function useLarguraDaJanela() {
  return useWindowDimensions().width;
}
