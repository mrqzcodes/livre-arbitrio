import type { NomeDoIcone } from './icone';

// As seis áreas, na ordem e nos grupos do menu (guia p. 11; D-05).
export type Area = {
  chave: string;
  nome: string;
  href: string;
  icone: NomeDoIcone;
};

export const gruposDeAreas: readonly (readonly Area[])[] = [
  [
    {
      chave: 'meu-diario',
      nome: 'Meu diário',
      href: '/meu-diario',
      icone: 'diario',
    },
    {
      chave: 'escolhas-e-retornos',
      nome: 'Escolhas e retornos',
      href: '/escolhas-e-retornos',
      icone: 'balanca',
    },
    {
      chave: 'leituras',
      nome: 'Leituras',
      href: '/leituras',
      icone: 'camadas',
    },
  ],
  [
    { chave: 'pilares', nome: 'Pilares', href: '/pilares', icone: 'pilares' },
    {
      chave: 'modo-vitrine',
      nome: 'Modo vitrine',
      href: '/modo-vitrine',
      icone: 'olho',
    },
    {
      chave: 'privacidade-e-dados',
      nome: 'Privacidade e dados',
      href: '/privacidade-e-dados',
      icone: 'escudo',
    },
  ],
];

export function areaEstaAtiva(area: Area, caminho: string) {
  return caminho === area.href || caminho.startsWith(`${area.href}/`);
}

// Abas de Meu diário (guia p. 11 e 19). A linha do tempo é a página inicial.
export type Aba = { chave: string; nome: string; href: string };

export const abasDoDiario: readonly Aba[] = [
  { chave: 'linha-do-tempo', nome: 'Linha do tempo', href: '/meu-diario' },
  { chave: 'calendario', nome: 'Calendário', href: '/meu-diario/calendario' },
  { chave: 'evolucao', nome: 'Evolução', href: '/meu-diario/evolucao' },
];

export function abaEstaAtiva(aba: Aba, caminho: string) {
  if (aba.chave === 'linha-do-tempo') {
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
