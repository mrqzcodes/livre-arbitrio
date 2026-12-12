import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

// App aberto pela tela inicial: `display-mode: standalone` ou, no iPhone,
// `navigator.standalone` (D-06). Fora da web, e no HTML estático, é falso.
export function estaInstalado(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  try {
    if (window.matchMedia?.('(display-mode: standalone)').matches) return true;
  } catch {
    // Sem matchMedia: vale só o navigator.standalone.
  }
  return (navigator as { standalone?: boolean }).standalone === true;
}

// Medido depois da primeira renderização, para o HTML estático e a hidratação
// baterem (a linha começa como "Instalar na tela inicial").
export function useInstalado(): boolean {
  const [instalado, definirInstalado] = useState(false);
  useEffect(() => definirInstalado(estaInstalado()), []);
  return instalado;
}
