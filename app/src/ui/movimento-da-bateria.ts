import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// "Reduzir movimento" do sistema. Até a resposta chegar vale "reduzido": a
// onda nunca começa a se mover antes de saber a preferência. A onda é contínua
// em todas as baterias; só esta preferência a para.
export function useReduzirMovimento(): boolean {
  const [reduzir, definirReduzir] = useState(true);
  useEffect(() => {
    let ativo = true;
    try {
      AccessibilityInfo.isReduceMotionEnabled()
        .then((valor) => ativo && definirReduzir(valor))
        .catch(() => ativo && definirReduzir(false));
    } catch {
      definirReduzir(false);
    }
    const assinatura = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (valor) => ativo && definirReduzir(valor),
    );
    return () => {
      ativo = false;
      assinatura?.remove();
    };
  }, []);
  return reduzir;
}
