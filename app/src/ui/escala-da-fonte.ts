import { useWindowDimensions } from 'react-native';

// Escala da fonte do sistema (1 = padrão). Fica num módulo próprio para os
// testes a fixarem.
export function useEscalaDaFonte() {
  return useWindowDimensions().fontScale;
}
