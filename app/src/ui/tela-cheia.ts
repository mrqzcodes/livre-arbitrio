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

export function desfazerTelaCheia() {
  if (!naWeb() || !document.fullscreenElement) return;
  try {
    void document.exitFullscreen?.()?.catch(() => {});
  } catch {
    // já saiu
  }
}
