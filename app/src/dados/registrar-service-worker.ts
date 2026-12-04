/**
 * Registra o service worker (`/sw.js`, gerado no build; F0-09). Só no
 * navegador e só no build de produção. Nunca lança; devolve se registrou.
 * A versão nova entra em vigor na próxima abertura do app, sem aviso.
 */
export async function registrarServiceWorker(): Promise<boolean> {
  try {
    if (process.env.NODE_ENV !== 'production') return false;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return false;
    }
    await navigator.serviceWorker.register('/sw.js');
    return true;
  } catch {
    return false;
  }
}
