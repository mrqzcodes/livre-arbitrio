import type { NomeDoIcone } from './icone';

// As áreas do menu do computador, na ordem e nos grupos (guia p. 11; D-05;
// Evolução virou área no redesenho, N1).
export type Area = {
  chave: string;
  nome: string;
  href: string;
  icone: NomeDoIcone;
};

const diario: Area = {
  chave: 'meu-diario',
  nome: 'Meu diário',
  href: '/meu-diario',
  icone: 'diario',
};
const evolucao: Area = {
  chave: 'evolucao',
  nome: 'Evolução',
  href: '/evolucao',
  icone: 'evolucao',
};
const escolhas: Area = {
  chave: 'escolhas-e-retornos',
  nome: 'Escolhas e retornos',
  href: '/escolhas-e-retornos',
  icone: 'balanca',
};
const leituras: Area = {
  chave: 'leituras',
  nome: 'Leituras',
  href: '/leituras',
  icone: 'camadas',
};
const pilares: Area = {
  chave: 'pilares',
  nome: 'Pilares',
  href: '/pilares',
  icone: 'pilares',
};
const modoVitrine: Area = {
  chave: 'modo-vitrine',
  nome: 'Modo vitrine',
  href: '/modo-vitrine',
  icone: 'olho',
};
const privacidade: Area = {
  chave: 'privacidade-e-dados',
  nome: 'Privacidade e dados',
  href: '/privacidade-e-dados',
  icone: 'escudo',
};

export const gruposDeAreas: readonly (readonly Area[])[] = [
  [diario, evolucao, escolhas, leituras],
  [pilares, modoVitrine, privacidade],
];

// Barra inferior do celular (redesenho, N1): nomes curtos, na ordem em que as
// telas deslizam. As outras áreas ficam atrás de Mais.
export const itensDaBarra: readonly Area[] = [
  { ...diario, nome: 'Diário' },
  evolucao,
  { ...escolhas, nome: 'Escolhas' },
  { chave: 'mais', nome: 'Mais', href: '/mais', icone: 'reticencias' },
];
export const areasDeMais: readonly Area[] = [
  pilares,
  leituras,
  modoVitrine,
  privacidade,
];

// Posição na barra da área aberta. -1: a tela não é de área nenhuma (registro):
// a troca não desliza.
export function posicaoNaBarra(caminho: string) {
  const ativa = (area: Area) => areaEstaAtiva(area, caminho);
  return areasDeMais.some(ativa)
    ? itensDaBarra.length - 1
    : itensDaBarra.findIndex(ativa);
}

export function areaEstaAtiva(area: Area, caminho: string) {
  return caminho === area.href || caminho.startsWith(`${area.href}/`);
}

// Telas que abrem na folha que sobe do rodapé (redesenho, F1): Novo registro e
// Responder o retorno.
// O nome de cada uma é o do diálogo.
export const nomesDasFolhas: Record<string, string> = {
  '/novo-registro': 'Novo registro',
  '/registro/retorno': 'Retorno',
};
export const abreNaFolha = (caminho: string) => caminho in nomesDasFolhas;

// Modo vitrine: ocupa a janela inteira, sem menu nem barra (PV-02), e abre por
// cima da área em que a pessoa estava.
export const cobreAJanela = (caminho: string) => caminho === modoVitrine.href;

// Pilares abre por cima de Mais, na mesma posição da barra (redesenho, tabela de
// movimento).
export const abrePorCima = (caminho: string) => caminho === pilares.href;

// Registro aberto, apagar registro e apagar pedido: cobrem a barra, como no
// protótipo, porque cada uma tem a própria saída (Voltar ou Cancelar).
export const cobreABarra = (caminho: string) =>
  caminho === '/registro' || caminho.startsWith('/registro/');

// Abas de Meu diário (redesenho, N2 e T1). A Lista é a página inicial; o endereço
// dela continua o da linha do tempo.
export type Aba = {
  chave: 'lista' | 'calendario';
  nome: string;
  href: string;
};

export const abasDoDiario: readonly Aba[] = [
  { chave: 'lista', nome: 'Lista', href: '/meu-diario' },
  { chave: 'calendario', nome: 'Calendário', href: '/meu-diario/calendario' },
];

export function abaEstaAtiva(aba: Aba, caminho: string) {
  if (aba.chave === 'lista') {
    return (
      caminho === '/meu-diario' || caminho === '/meu-diario/linha-do-tempo'
    );
  }
  return caminho === aba.href;
}

// Posição guardada: ao voltar a Meu diário por outra área, a aba é a última
// vista. Fica na memória da sessão; nada é gravado no aparelho.
let ultimoDestino = '/meu-diario';

export function guardarAba(caminho: string) {
  const aba = abasDoDiario.find((abaDoDiario) =>
    abaEstaAtiva(abaDoDiario, caminho),
  );
  if (aba) ultimoDestino = aba.href;
}

export function destinoDeMeuDiario() {
  return ultimoDestino;
}

export function destinoDaArea(area: Area) {
  return area.chave === 'meu-diario' ? destinoDeMeuDiario() : area.href;
}
