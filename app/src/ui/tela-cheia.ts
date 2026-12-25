import { Platform } from 'react-native';

const naWeb = () => Platform.OS === 'web' && typeof document !== 'undefined';

// Só vale dentro de um gesto da pessoa (toque no item do menu). Negada ou
// inexistente (iPhone): a tela ocupa a janela e segue igual, sem aviso.
export function pedirTelaCheia() {
  if (!naWeb()) return;
  try {
    void document.documentElement.requestFullscreen?.()?.catch(() => {});
  } catch {
    // sem tela cheia: segue na janela
  }
}

// O navegador leva algum tempo para sair da tela cheia. Até lá, o aviso do fim dela
// (fullscreenchange) é da saída que o app pediu, e não da pessoa.
let saidaPedidaPeloApp = false;
export const esperandoASaidaPedida = () => saidaPedidaPeloApp;

export function desfazerTelaCheia() {
  if (!naWeb() || !document.fullscreenElement) return;
  saidaPedidaPeloApp = true;
  const esquecerASaidaPedida = () => {
    saidaPedidaPeloApp = false;
  };
  // Na janela: o aviso chega a ela depois de quem ouve no documento.
  window.addEventListener('fullscreenchange', esquecerASaidaPedida, {
    once: true,
  });
  try {
    void document.exitFullscreen?.()?.catch(esquecerASaidaPedida);
  } catch {
    esquecerASaidaPedida();
  }
}
