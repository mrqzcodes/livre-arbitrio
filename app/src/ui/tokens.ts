// Único arquivo do app com cor literal. Fonte: docs/identidade-visual.md
// (paleta do modo claro e seção "Modo escuro") e guia, p. 4 e 5.

export type NomeDoTema = 'claro' | 'escuro';

export type Cores = {
  fundo: string;
  painel: string;
  navegacaoAtual: string;
  texto: string;
  textoDeApoio: string;
  linha: string;
  etiqueta: string;
  etiquetaBorda: string;
  liquidoLeve: string;
  liquidoPesado: string;
  cristaLeve: string;
  cristaPesado: string;
  interiorDaBateria: string;
  contornoDaBateria: string;
  acaoPrincipal: string;
  textoSobreAcaoPrincipal: string;
  acaoSecundaria: string;
  apagar: string;
  textoSobreApagar: string;
  selecionada: string;
  textoSobreSelecionada: string;
  anelDeFoco: string;
  veuDoDialogo: string;
};

const marfim = '#FCFAF5';
const carvao = '#232A27';
const branco = '#FFFFFF';
const azulArdosia = '#45677A';
const terracotaEscura = '#A34F40';
const verdeDeSelecao = '#4A6C57';
const verdeLeve = '#5A846A';
const terracotaPesado = '#C56F5D';
// Crista da onda (identidade visual, Movimento das baterias): igual nos dois temas.
const cristaLeve = '#4A6C57';
const cristaPesado = '#A25B4C';

export const cores: Record<NomeDoTema, Cores> = {
  claro: {
    fundo: marfim,
    painel: '#E8EEE2',
    navegacaoAtual: '#C8D4BD',
    texto: carvao,
    textoDeApoio: carvao,
    linha: '#DCE3D6',
    etiqueta: '#F3EEE4',
    etiquetaBorda: '#D3C8B6',
    liquidoLeve: verdeLeve,
    liquidoPesado: terracotaPesado,
    cristaLeve,
    cristaPesado,
    interiorDaBateria: marfim,
    contornoDaBateria: carvao,
    acaoPrincipal: azulArdosia,
    textoSobreAcaoPrincipal: branco,
    acaoSecundaria: azulArdosia,
    apagar: terracotaEscura,
    textoSobreApagar: branco,
    selecionada: verdeDeSelecao,
    textoSobreSelecionada: branco,
    anelDeFoco: carvao,
    veuDoDialogo: '#232A2799',
  },
  escuro: {
    fundo: '#1A201D',
    painel: carvao,
    navegacaoAtual: '#3A4840',
    texto: marfim,
    textoDeApoio: '#B5BFB8',
    linha: '#414C46',
    etiqueta: '#2C3430',
    etiquetaBorda: '#6A756E',
    liquidoLeve: verdeLeve,
    liquidoPesado: terracotaPesado,
    cristaLeve,
    cristaPesado,
    interiorDaBateria: '#121715',
    contornoDaBateria: '#D9DED6',
    acaoPrincipal: azulArdosia,
    textoSobreAcaoPrincipal: marfim,
    acaoSecundaria: '#A7C0CE',
    apagar: terracotaEscura,
    textoSobreApagar: marfim,
    selecionada: verdeDeSelecao,
    textoSobreSelecionada: marfim,
    anelDeFoco: marfim,
    veuDoDialogo: '#0A0D0CB3',
  },
};

// Escala de espaço do guia (p. 5), em px.
export const espaco = {
  p4: 4,
  p8: 8,
  p12: 12,
  p16: 16,
  p24: 24,
  p32: 32,
} as const;

// Tamanhos de texto em px: o valor de cada uso fica dentro da faixa do guia
// (p. 5). Celular até a passagem para duas colunas; computador depois dela.
export const tamanhoDeTexto = {
  tituloDaPagina: { celular: 36, computador: 56 },
  tituloDeSecao: { celular: 24, computador: 32 },
  texto: { celular: 16, computador: 18 },
  textoAuxiliar: { celular: 14, computador: 16 },
} as const;

// Famílias de fonte (decisão de Eli em 24/11, #4): Source Serif 4 nos títulos
// e rótulos, Source Sans 3 nos textos auxiliares, cada uma com fallback.
export const familiaDeFonte = {
  serifada: "'Source Serif 4', Georgia, serif",
  semSerifa: "'Source Sans 3', system-ui, sans-serif",
} as const;

// Raios de canto propostos a partir das pranchas (p. 11 a 21); o guia não os
// define; aprovados por Eli em 30/11 no #4.
export const raio = {
  media: 8,
  grande: 12,
  pilula: 999,
} as const;

// Anel de foco (decisão de Eli em 30/11): 2 px de espessura, afastado 2 px.
// Sobre botões coloridos, uma faixa da cor do fundo fica por dentro do anel.
export const anelDeFoco = {
  espessura: 2,
  afastamento: 2,
} as const;

// Alvo mínimo de toque e de clique (guia, p. 6; WCAG 2.1 AA).
export const alvoMinimo = 44;

// Estados de interação assumidos (o guia não os define; levados a Eli, que os
// manteve em 30/11). A escala vale só nos botões.
export const estadoDeInteracao = {
  opacidadePressionado: 0.8,
  escalaPressionado: 0.98,
  opacidadeDesabilitado: 0.5,
} as const;

// Movimento das baterias (identidade visual, "Movimento das baterias"):
// ciclo da onda em ms, amplitude da onda como fração da altura do interior e
// amplitude mínima em px (Eli, 01/12: nas baterias menores 4% é cerca de 1 px).
// A onda é contínua em todas as baterias (Eli, 01/12); só "reduzir movimento"
// a para.
export const movimentoDaBateria = {
  cicloLeve: 7000,
  cicloPesado: 9000,
  amplitude: 0.04,
  amplitudeMinima: 3,
  // Só na bateria compacta (Eli, 02/12): a onda, além de deslizar, sobe e desce
  // devagar. A amplitude oscila entre 0,5 x e 1,5 x a de hoje, em volta da
  // superfície (a linha média do líquido não sai do lugar). Cada trecho (ida
  // ou volta) leva 2,65 s, então o período de 5,3 s não é múltiplo de 7 s nem
  // de 9 s e a forma nunca se repete igual ao deslize.
  oscilacaoDaCompacta: {
    escalaMinima: 0.5,
    escalaMaxima: 1.5,
    trecho: 2650,
  },
} as const;

// Tamanhos da bateria, em px, propostos a partir das pranchas (guia, p. 7, 11,
// 12 e 14): grande (cartão principal e modo vitrine), médio (peso do dia) e
// compacto (faixa do cabeçalho). Aprovado pelo Eli em 01/12. Largura e altura são
// do corpo; o terminal fica acima dele.
export const tamanhoDaBateria = {
  grande: { largura: 116, altura: 188, terminal: 36, contorno: 3 },
  medio: { largura: 68, altura: 92, terminal: 22, contorno: 2 },
  compacto: { largura: 28, altura: 38, terminal: 12, contorno: 2 },
} as const;
