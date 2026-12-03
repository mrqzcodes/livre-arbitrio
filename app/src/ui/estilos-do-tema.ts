import { Platform } from 'react-native';
import { useTema } from './tema';
import { coresPorVariavel } from './tema-inicial';
import { cores, type Cores } from './tokens';

// Na web, o HTML estático não pode levar atributo style (CSP): os estilos
// precisam ser classes (StyleSheet.create) e a cor vem da variável CSS do tema,
// que o script do <head> já resolve no primeiro desenho. Fora da web, as cores
// vêm do tema ativo. A fábrica roda uma vez por conjunto de cores.
export function criarEstilosDoTema<T extends object>(
  fabrica: (paleta: Cores) => T,
) {
  const daWeb = fabrica(coresPorVariavel);
  const doClaro = fabrica(cores.claro);
  const doEscuro = fabrica(cores.escuro);
  return function useEstilos(): T {
    const { nome } = useTema();
    if (Platform.OS === 'web') return daWeb;
    return nome === 'claro' ? doClaro : doEscuro;
  };
}
