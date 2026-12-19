import { Platform, StyleSheet } from 'react-native';

// O `viewport-fit=cover` (+html.tsx) leva a página até as bordas físicas. Toda
// raiz de tela e todo diálogo põe o conteúdo dentro desta caixa; o fundo fica
// fora dela e cobre o recorte da câmera e a barra de gestos.
// shortcut: fora da web o recuo é 0; com o app nativo, usar useSafeAreaInsets.
const recuo = (lado: 'top' | 'right' | 'bottom' | 'left') =>
  Platform.OS === 'web'
    ? (`env(safe-area-inset-${lado})` as unknown as number)
    : 0;

// Em classe, não em `style=`: a estrutura de navegação sai no HTML estático.
export const areaSegura = StyleSheet.create({
  caixa: {
    flex: 1,
    paddingTop: recuo('top'),
    paddingRight: recuo('right'),
    paddingBottom: recuo('bottom'),
    paddingLeft: recuo('left'),
  },
}).caixa;
