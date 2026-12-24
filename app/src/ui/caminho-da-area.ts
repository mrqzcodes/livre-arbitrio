import { usePathname } from 'expo-router';
import { useState } from 'react';
import { abreNaFolha, cobreAJanela } from './areas';

// Caminho da área na tela. Com a folha do registro ou o Modo vitrine aberto, é o
// da área que ficou atrás: a aba, a marca da barra e os links não mudam enquanto
// ela encolhe ou recua.
export function useCaminhoDaArea() {
  const caminho = usePathname();
  const atras = abreNaFolha(caminho) || cobreAJanela(caminho);
  const [daArea, definirDaArea] = useState(caminho);
  if (!atras && daArea !== caminho) definirDaArea(caminho);
  return atras ? daArea : caminho;
}
