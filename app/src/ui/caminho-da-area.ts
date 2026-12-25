import { Navigator, usePathname } from 'expo-router';
import { useCallback, useState } from 'react';
import { abreNaFolha, cobreABarra, cobreAJanela } from './areas';

// Caminho da área na tela. Com a folha do registro ou o Modo vitrine aberto, é o
// da área que ficou atrás: a aba, a marca da barra e os links não mudam enquanto
// ela encolhe ou recua.
export function useCaminhoDaArea() {
  const caminho = usePathname();
  const cobreAArea = abreNaFolha(caminho) || cobreAJanela(caminho);
  const [daArea, definirDaArea] = useState(caminho);
  if (!cobreAArea && daArea !== caminho) definirDaArea(caminho);
  return cobreAArea ? daArea : caminho;
}

// Rotas da pilha até a da área na tela, que é a última: sem a folha do registro nem
// o Modo vitrine, como acima.
export function useRotasDaArea() {
  const { state: estado } = Navigator.useContext();
  return estado.routes
    .slice(0, estado.index + 1)
    .filter(
      ({ name: nome }) => !abreNaFolha(`/${nome}`) && !cobreAJanela(`/${nome}`),
    );
}

// A barra inferior só sai da tela quando o registro, que entra da direita, já a
// cobriu; na volta, está embaixo dele desde o começo. `caminho` é o da área que ela
// marca, e `porBaixo` diz que o registro está passando por cima dela.
export function useBarraPorBaixo() {
  const daArea = useCaminhoDaArea();
  const [assentado, definirAssentado] = useState(daArea);
  const aoAssentar = useCallback(() => definirAssentado(daArea), [daArea]);
  const porBaixo = cobreABarra(daArea) !== cobreABarra(assentado);
  return {
    caminho: porBaixo && cobreABarra(daArea) ? assentado : daArea,
    porBaixo,
    aoAssentar,
  };
}
