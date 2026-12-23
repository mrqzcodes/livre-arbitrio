import { useEffect, useRef, type ComponentRef } from 'react';
import { Platform, type View } from 'react-native';

// Na web, uma rota que ainda não foi aberta chega depois (o código dela é
// baixado na primeira vez) e desenha vazia por alguns quadros. O movimento
// espera o conteúdo aparecer, até cerca de meio segundo.
const quadrosMaximosDeEspera = 30;

export function useAvisarQuandoTiverConteudo(
  ativo: boolean,
  aoFicarPronta: () => void,
) {
  const referencia = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!ativo) return;
    let quadro = 0;
    let tentativa = 0;
    const conferir = () => {
      const no = referencia.current as unknown as HTMLElement | null;
      tentativa += 1;
      if (
        Platform.OS !== 'web' ||
        no?.textContent ||
        tentativa >= quadrosMaximosDeEspera
      ) {
        aoFicarPronta();
        return;
      }
      quadro = requestAnimationFrame(conferir);
    };
    conferir();
    return () => cancelAnimationFrame(quadro);
  }, [ativo, aoFicarPronta]);
  return referencia;
}
