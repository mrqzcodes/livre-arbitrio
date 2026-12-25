/**
 * Registra o service worker (`/sw.js`, gerado no build; F0-09). Só no
 * navegador e só no build de produção. Nunca lança; devolve se registrou.
 * O navegador confere se há versão nova a cada abertura ou recarga; ela assume
 * sozinha (F0-09c, scripts/gerar-sw.mjs) e aparece na abertura ou recarga
 * seguinte. A página não recarrega sozinha nem avisa: quem está escrevendo não
 * é interrompido.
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
