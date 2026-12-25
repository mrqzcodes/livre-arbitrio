import { useSyncExternalStore } from 'react';
import { useLarguraDaJanela } from './largura-da-janela';
import { navegacao } from './tokens';

// Janela já medida? No HTML estático e na hidratação ela não é conhecida: o
// primeiro desenho é o do celular, como o tema (ver tema.tsx).
const semAssinatura = () => () => {};
export function useNoCliente() {
  return useSyncExternalStore(
    semAssinatura,
    () => true,
    () => false,
  );
}

// Celular até a passagem para duas colunas (navegacao.pontoDeDuasColunas).
export function useLayoutDeCelular() {
  const largura = useLarguraDaJanela();
  const noCliente = useNoCliente();
  return !(noCliente && largura >= navegacao.pontoDeDuasColunas);
}

// Meu diário com o registro ao lado da lista (navegacao.pontoDeTresColunas).
export function useTresColunas() {
  const largura = useLarguraDaJanela();
  const noCliente = useNoCliente();
  return noCliente && largura >= navegacao.pontoDeTresColunas;
}
