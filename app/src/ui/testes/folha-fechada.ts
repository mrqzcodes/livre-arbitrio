import { makeMutable } from 'react-native-reanimated';
import type { EstadoDaFolha } from '../folha';

// Estrutura de navegação sem folha na tela, para os testes que a montam direto.
export const folhaFechada: EstadoDaFolha = {
  desenho: null,
  aberta: false,
  abertura: makeMutable(0),
  esperando: false,
  aoFicarPronta: () => {},
};
