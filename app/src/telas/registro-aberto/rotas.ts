import { useRouter, type Href } from 'expo-router';

// Rotas do registro aberto (MD-02). A rota leva só o id do registro, nunca
// texto, pilares nem emoções. `origem` é a lista de onde a pessoa abriu o
// registro (uma das rotas conhecidas, nunca conteúdo) e `via` é o id do
// registro de onde ela chegou, quando abriu por um cartão ligado. Calendário
// (MD-03) e Escolhas e retornos (ER-03) reaproveitam: basta passar a própria
// rota como `origem`.

export const origemPadrao = '/meu-diario';

const origensConhecidas: readonly string[] = [
  '/meu-diario',
  '/meu-diario/linha-do-tempo',
  '/meu-diario/calendario',
  '/escolhas-e-retornos',
];

/** Só aceita rotas da lista: qualquer outro valor vira Meu diário. */
export function lerOrigem(valor: string | string[] | undefined): string {
  return typeof valor === 'string' && origensConhecidas.includes(valor)
    ? valor
    : origemPadrao;
}

const formatoDeUuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Id de registro (UUID) vindo da rota; qualquer outra coisa vira `undefined`. */
export function lerId(
  valor: string | string[] | undefined,
): string | undefined {
  return typeof valor === 'string' && formatoDeUuid.test(valor)
    ? valor
    : undefined;
}

type Destino = { id: string; origem: string; via?: string };

function comParametros(caminho: string, { id, origem, via }: Destino): Href {
  return {
    pathname: caminho,
    params: { id, origem, ...(via ? { via } : {}) },
  } as Href;
}

export const hrefDoRegistro = (destino: Destino) =>
  comParametros('/registro', destino);
export const hrefDaConfirmacao = (destino: Destino) =>
  comParametros('/registro/apagar', destino);

// Confirmação de apagar o pedido de retorno (ER-03): leva só o id e a origem.
export const hrefDaConfirmacaoDoPedido = (destino: Destino) =>
  comParametros('/registro/apagar-pedido', destino);

// Formulário do retorno (ER-02): a rota leva só o id da escolha.
export const hrefDoRetorno = (id: string) =>
  ({ pathname: '/registro/retorno', params: { id } }) as Href;

// Voltar à tela anterior; sem histórico (página aberta direto), vai ao fallback.
export function useVoltar(fallback: Href) {
  const roteador = useRouter();
  return () =>
    roteador.canGoBack() ? roteador.back() : roteador.replace(fallback);
}
