import { usePathname } from 'expo-router';
import { useState } from 'react';
import { abreNaFolha } from './areas';

// Caminho da área na tela. Com a folha do registro aberta, é o da área que ficou
// atrás dela: a aba, a marca da barra e os links não mudam enquanto ela encolhe.
export function useCaminhoDaArea() {
  const caminho = usePathname();
  const naFolha = abreNaFolha(caminho);
  const [daArea, definirDaArea] = useState(caminho);
  if (!naFolha && daArea !== caminho) definirDaArea(caminho);
  return naFolha ? daArea : caminho;
}
