import type { Href } from 'expo-router';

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
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return texto !== undefined && origensConhecidas.includes(texto)
    ? texto
    : origemPadrao;
}

export function lerTexto(valor: string | string[] | undefined) {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return texto === '' ? undefined : texto;
}

type Destino = { id: string; origem: string; via?: string };

function comParametros(caminho: string, { id, origem, via }: Destino): Href {
  return {
    pathname: caminho,
    params: { id, origem, ...(via ? { via } : {}) },
  } as Href;
}

export const hrefDoRegistro = (d: Destino) => comParametros('/registro', d);
export const hrefDaConfirmacao = (d: Destino) =>
  comParametros('/registro/apagar', d);
