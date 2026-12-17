import { tamanhoDeTexto, tamanhoDoRotulo } from '../../ui/tokens';

export type Medida = { largura: number; altura: number };

// O rótulo nunca fica abaixo do texto do celular: abaixo desta escala as
// baterias passam a ficar uma sobre a outra, em vez de encolher mais.
export const escalaMinima =
  tamanhoDeTexto.texto.celular / tamanhoDoRotulo.grande;

const valida = (medida: Medida | null): medida is Medida =>
  medida !== null && medida.largura > 0 && medida.altura > 0;

export type Disposicao = { empilhado: boolean; escala: number };

// `livre`: espaço disponível. `emLinha` e `emColuna`: tamanho natural (sem
// escala) das duas baterias lado a lado e uma sobre a outra. Lado a lado, a
// escala cabe na largura e na altura. Empilhadas, só a largura limita (a
// página rola na vertical) e nunca amplia além do natural.
export function calcularDisposicao(
  livre: Medida | null,
  emLinha: Medida | null,
  emColuna: Medida | null,
): Disposicao {
  if (!valida(livre) || !valida(emLinha))
    return { empilhado: false, escala: 1 };
  const escalaEmLinha = Math.min(
    livre.largura / emLinha.largura,
    livre.altura / emLinha.altura,
  );
  if (escalaEmLinha >= escalaMinima) {
    return { empilhado: false, escala: escalaEmLinha };
  }
  if (!valida(emColuna)) return { empilhado: true, escala: 1 };
  return {
    empilhado: true,
    escala: Math.max(
      escalaMinima,
      Math.min(1, livre.largura / emColuna.largura),
    ),
  };
}
