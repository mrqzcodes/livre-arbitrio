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
  // Claro: borda decorativa (cerca de 1,4:1 sobre o painel); a etiqueta não é
  // controle, então o mínimo de 3:1 para componentes não vale.
  etiquetaBorda: string;
  // Fundo das pílulas Leve e Pesado de Pilares (D-08).
  fundoDaPilulaLeve: string;
  fundoDaPilulaPesado: string;
  liquidoLeve: string;
  liquidoPesado: string;
  cristaLeve: string;
  cristaPesado: string;
  interiorDaBateria: string;
  contornoDaBateria: string;
  reflexoDaBateria: string;
  acaoPrincipal: string;
  textoSobreAcaoPrincipal: string;
  acaoSecundaria: string;
  apagar: string;
  selecionada: string;
  // Emoção pesada marcada (V3, Eli, 18/12/2026); leves e neutra usam o verde.
  selecionadaPesada: string;
  anelDoDiaSelecionado: string;
  textoSobreSelecionada: string;
  anelDeFoco: string;
  veuDoDialogo: string;
  // Atrás da tela que encolhe quando a folha do registro sobe (RD-06).
  atrasDaFolha: string;
  caixaVazia: string;
  erro: string;
  fundoDoCampo: string;
  bordaDoCampo: string;
  bordaDaOpcao: string;
  // Interruptor (VF-06): trilha desligada do guia (p. 17), borda de 2 px que
  // cumpre o 3:1 e botão branco nos dois estados.
  trilhaDoInterruptorDesligado: string;
  bordaDoInterruptor: string;
  botaoDoInterruptor: string;
  // Linha decorativa que une a escolha ao retorno (D-04); não é controle nem
  // texto, então não entra nos pares de contraste.
  linhaDeLigacao: string;
};

const marfim = '#FCFAF5';
const carvao = '#232A27';
const branco = '#FFFFFF';
const azulArdosia = '#45677A';
const terracotaEscura = '#A34F40';
// Contorno e texto de apagar no escuro (redesenho).
const terracotaClara = '#E09A8B';
// Véu do diálogo, igual nos dois temas (redesenho).
const veuDoDialogo = '#232A2799';
// Atrás da tela encolhida, igual nos dois temas (redesenho, protótipo).
const atrasDaFolha = '#0D110F';
const verdeDeSelecao = '#4A6C57';
const verdeLeve = '#5A846A';
// Borda do campo de texto: igual nos dois temas (decisão 1 de Eli, 05/12/2026, #157).
const bordaDoCampo = '#6A756E';
// Borda da pílula e do segmento não selecionados: D-02 e D-06 usam #D3C8B6 no
// claro (1,58:1 sobre o fundo e 1,40:1 sobre o painel, abaixo de 3:1, WCAG
// 1.4.11); vale #6A756E nos dois temas, como na borda do campo (VF-03, #160).
const bordaDaOpcao = '#6A756E';
// Trilha desligada do interruptor: #D3D0CB do guia, p. 17 (1,47:1 sobre o fundo
// escuro; por isso o 3:1 vem da borda, decisão de Eli em 15/12/2026, #163).
const trilhaDoInterruptorDesligado = '#D3D0CB';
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
    fundoDaPilulaLeve: '#E8EEE2',
    fundoDaPilulaPesado: '#F6E7E2',
    liquidoLeve: verdeLeve,
    liquidoPesado: terracotaPesado,
    cristaLeve,
    cristaPesado,
    interiorDaBateria: marfim,
    contornoDaBateria: carvao,
    reflexoDaBateria: branco,
    acaoPrincipal: azulArdosia,
    textoSobreAcaoPrincipal: branco,
    acaoSecundaria: azulArdosia,
    apagar: terracotaEscura,
    selecionada: verdeDeSelecao,
    selecionadaPesada: cristaPesado,
    anelDoDiaSelecionado: verdeLeve,
    textoSobreSelecionada: branco,
    anelDeFoco: carvao,
    veuDoDialogo,
    atrasDaFolha,
    caixaVazia: '#6A756E',
    erro: terracotaEscura,
    fundoDoCampo: branco,
    bordaDoCampo,
    bordaDaOpcao,
    trilhaDoInterruptorDesligado,
    bordaDoInterruptor: bordaDoCampo,
    botaoDoInterruptor: branco,
    linhaDeLigacao: verdeLeve,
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
    fundoDaPilulaLeve: '#2B3A31',
    fundoDaPilulaPesado: '#40312D',
    liquidoLeve: verdeLeve,
    liquidoPesado: terracotaPesado,
    cristaLeve,
    cristaPesado,
    interiorDaBateria: '#121715',
    contornoDaBateria: '#D9DED6',
    reflexoDaBateria: '#D9DED6',
    acaoPrincipal: azulArdosia,
    textoSobreAcaoPrincipal: marfim,
    acaoSecundaria: '#A7C0CE',
    apagar: terracotaClara,
    selecionada: verdeDeSelecao,
    selecionadaPesada: cristaPesado,
    anelDoDiaSelecionado: verdeLeve,
    textoSobreSelecionada: marfim,
    anelDeFoco: marfim,
    veuDoDialogo,
    atrasDaFolha,
    caixaVazia: '#B5BFB8',
    erro: terracotaPesado,
    fundoDoCampo: '#121715',
    bordaDoCampo,
    bordaDaOpcao,
    trilhaDoInterruptorDesligado,
    bordaDoInterruptor: bordaDoCampo,
    botaoDoInterruptor: branco,
    linhaDeLigacao: '#6F8F72',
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

// Tamanhos de texto em px. Texto e auxiliar ficam dentro da faixa do guia
// (p. 5). Título da página: 30 no celular e 36 no computador (decisão 4 de
// Eli, 05/12/2026; D-07), abaixo da faixa 32-40 do guia. Título de seção: 22
// nos dois (D-02; o D-03 traz 19 e o painel do D-06 mede 20), no limite
// inferior da faixa 22-28. Celular até a passagem para duas colunas
// (navegacao.pontoDeDuasColunas); computador depois dela.
export const tamanhoDeTexto = {
  tituloDaPagina: { celular: 30, computador: 36 },
  tituloDeSecao: { celular: 22, computador: 22 },
  texto: { celular: 16, computador: 18 },
  textoAuxiliar: { celular: 14, computador: 16 },
} as const;

// Duas vozes (V4, Eli, 18/12/2026; antes #4 e #157): serifada nos títulos, no que
// a pessoa escreve e nos números grandes; sem serifa em toda a interface
// (rótulos, menus, botões, etiquetas e textos de apoio).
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

// Etiqueta (D-02, Novo registro; medida nas pranchas em escala 2x): 28 px no
// claro e 30 no escuro, borda de 1 px, texto de 16 px sem serifa (decisão 3 e
// 16 px de Eli, 07/12/2026). Altura: 2 de borda + 8 de espaço + 20 de linha.
export const etiqueta = {
  borda: 1,
  paddingHorizontal: 12,
  paddingVertical: 4,
  alturaDeLinha: 20,
} as const;

// Painel e aviso (D-06, Privacidade e dados; escala 2x). Aviso de frase única:
// 69 px com duas linhas de 23 px (12 + 23 + 23 + 12), ícone de 24 px, 12 px
// entre o ícone e o texto. Raio de 12 px (decisão 7 de Eli, 05/12/2026).
export const painel = {
  padding: 16,
  pesoDoTitulo: '600',
} as const;

export const aviso = {
  paddingVertical: 12,
  paddingHorizontal: 16,
  icone: 24,
  alturaDeLinha: 23,
} as const;

// Aviso de registro apagado, em pop-up (VF-25; proposta do tech lead a conferir):
// tempo na tela, em ms, e largura da coluna da lista no computador (400) menos as
// margens. A borda separa o painel do que rola embaixo dele. Entra e sai com o
// movimento do registro ao lado (`registroAoLado`).
export const avisoEmPopUp = {
  tempo: 6000,
  larguraMaxima: 368,
  borda: 1,
} as const;

// Aviso de apoio (D-09): título 18 px em negrito, frases 15 px e linha do CVV
// 16 px. Raio de 12 px e texto sem serifa nas frases e na linha (decisões 7 e 3
// de Eli, 05/12/2026); o título segue serifado. Ícone de 24 px, 12 px de espaço.
export const avisoDeApoio = {
  tamanhoDoTitulo: 18,
  alturaDoTitulo: 24,
  tamanhoDaFrase: 15,
  alturaDaFrase: 22,
  tamanhoDaLinha: 16,
  padding: 16,
  icone: 24,
} as const;

// Campo de texto (D-06, "Apagar o diário inteiro", e D-04, "Anotação"; medidas
// das pranchas em escala 2x, ±1 px), em px. A borda de erro de 2 px mantém a
// altura do campo, que é de 48 com a borda de 1 px.
export const campoDeTexto = {
  alturaMinima: 48,
  borda: 1,
  bordaDeErro: 2,
  paddingHorizontal: 12,
  paddingVertical: 12,
  // Uma linha: (48 - 2 de borda de erro - 22 de linha) / 2.
  paddingVerticalDeUmaLinha: 11,
  // D-04: linhas da anotação a 22,4 px uma da outra.
  alturaDeLinha: 22,
  // Contador no canto inferior direito, dentro da borda (D-04, PDF p. 15).
  alturaDoContador: 16,
  distanciaDoContador: 2,
  // Espaço que o contador toma embaixo do texto (D-04: caixa de 83 px com 2 linhas).
  reservaDoContador: 24,
  iconeDoErro: 16,
  // Espaço entre o campo e a mensagem de erro, e entre o ícone e o texto.
  entreCampoEErro: 8,
  entreIconeETexto: 8,
} as const;

// Pilares e partes no passo Marcar (redesenho, partes.html): botões arredondados
// e, abaixo da linha do pilar aberto, o painel das partes. Tamanhos em px.
export const seletorDePilar = {
  icone: 20,
  borda: 1.5,
  bordaDoAberto: 2,
  respiro: 15,
  entreBotoes: 8,
  painel: {
    raio: 16,
    respiroDeCima: 14,
    respiroDosLados: 16,
    respiroDeBaixo: 8,
    // Do botão ao painel, contado o espaço entre as linhas: 20; depois dele: 14.
    antes: 12,
    depois: 6,
  },
  // Quadrado de canto, virado, com o centro a 28 px do começo do botão.
  ponta: { lado: 16, sobe: 7, raio: 3, recuo: 28 },
  tituloDoPainel: 18,
  parte: {
    altura: 52,
    respiro: 10,
    entreCaixaETexto: 14,
    caixa: 24,
    borda: 2,
    raio: 6,
    marcado: 18,
    ajuda: 15,
    alturaDaAjuda: 20,
  },
} as const;

// Registro em três passos (redesenho, F1; medidas do protótipo), em px. A coluna
// de leitura do computador continua a de antes (D-04).
export const registroEmPassos = {
  larguraDaColuna: 640,
  margem: 20,
  // Registro guardado: o visto em cima do título, com o traço em px da grade de 24.
  visto: { tamanho: 80, traco: 2.2 },
  cabecalho: {
    altura: 60,
    // O alvo de 44 passa da margem: o desenho do ícone fica alinhado ao texto.
    recuoDoIcone: 10,
    icone: 24,
    // Os três passos e o Descartar cabem numa linha a partir de 320 px: em janela
    // mais estreita que `larguraEstreita`, com menos espaço entre os passos.
    entreItens: 4,
    passo: 15,
    entrePassos: 6,
    entrePassosEstreito: 4,
    larguraEstreita: 328,
  },
  corpo: { respiroDeCima: 8, respiroDeBaixo: 20, entreItens: 14 },
  rodape: { respiroDeCima: 12, respiroDeBaixo: 20, entreItens: 10 },
  // Folha pautada: texto de 22 com uma linha a cada 32.
  anotacao: {
    rotulo: 15,
    tamanho: 22,
    alturaDeLinha: 32,
    respiro: 10,
    linhasMinimas: 4,
  },
  tituloDeGrupo: 19,
  respiroAntesDoGrupo: 6,
  intensidade: { entreEmocoes: 10, entreNomeEOpcoes: 6 },
  revisao: { entreItens: 22, texto: 22, colunaDoNome: 88, respiroDaLinha: 10 },
} as const;

// Anel de foco (decisão de Eli em 30/11): 2 px de espessura, afastado 2 px.
// Sobre botões coloridos, uma faixa da cor do fundo fica por dentro do anel.
export const anelDeFoco = {
  espessura: 2,
  afastamento: 2,
} as const;

// Alvo mínimo de toque e de clique (guia, p. 6; WCAG 2.1 AA).
export const alvoMinimo = 44;

// Botões, no formato do protótipo do redesenho (Eli, 18/12/2026; antes 48 px,
// raio de 8 e peso 400): padrão e compacto ("Responder").
export const botao = {
  alturaPadrao: 50,
  alturaCompacta: 44,
  raioPadrao: 12,
  raioCompacto: 10,
  respiroPadrao: 20,
  respiroCompacto: 14,
  borda: 1,
  pesoDoRotulo: '600',
} as const;

// Diálogo, no formato do protótipo do redesenho: sem borda, no fundo da página.
// `respiro` vale dentro da caixa e entre ela e a borda da tela.
export const dialogo = {
  raio: 20,
  respiro: 24,
  entreItens: 14,
} as const;

// Pílulas e segmentos (D-02 e D-06, medidos nas pranchas em escala 2x): borda
// de 1,5 px e peso 400 do rótulo (decisão 6 de Eli, 05/12/2026, #157). Não
// selecionada: fundo da página, mesmo sobre o painel.
export const opcaoDeSelecao = {
  borda: 1.5,
  pesoDoRotulo: '400',
  iconeDoMarcado: 16,
  // Cabem o sinal e "Semana" ou "3 meses", e três opções na tela de 320 px.
  larguraMinimaDoSegmento: 90,
} as const;

// Estados de interação assumidos (o guia não os define; levados a Eli, que os
// manteve em 30/11). A escala do toque está em `deslocamento`.
export const estadoDeInteracao = {
  opacidadePressionado: 0.8,
  opacidadeDesabilitado: 0.5,
} as const;

// Movimento do redesenho (Eli, 18/12/2026): durações em ms e curvas de Bézier
// cúbica (x1, y1, x2, y2). São números puros: este arquivo não importa a
// Reanimated, então quem só lê cor não carrega a biblioteca.
export const duracao = {
  toque: 120,
  // Emoção que acabou de ser marcada.
  pulso: 360,
  // Emoção ou opção que muda de cor ao ser marcada.
  corDaOpcao: 150,
  corDoInterruptor: 200,
  botaoDoInterruptor: 220,
  // Véu escuro atrás do diálogo.
  veuAbre: 250,
  veuFecha: 150,
  // Caixa do diálogo, que cresce enquanto o véu aparece.
  dialogo: 380,
  // Troca de vista, de área e de passo.
  vista: 420,
  telaAbre: 460,
  telaVolta: 320,
  folhaAbre: 520,
  folhaFecha: 360,
  // Partes do pilar e prazo, que abrem no lugar.
  abreNoLugar: 360,
  // Entrada em sequência: cada item, e a espera entre um item e o próximo.
  sequencia: 520,
  intervaloDaSequencia: 60,
  // Números que contam e barras que andam.
  valor: 1100,
  // Texto que muda junto com esses números (só opacidade).
  textoQueMuda: 200,
  // Registro escolhido na lista, que entra ao lado dela (RD-09).
  registroAoLado: 250,
  // Nível das baterias.
  nivel: 1400,
  // Marca de cada dia do Calendário, que se abre depois da troca de vista: a
  // espera da primeira e entre uma e a próxima vêm do protótipo.
  marcaDoDia: 500,
  esperaDasMarcas: 260,
  intervaloDasMarcas: 28,
  // Registros do dia escolhido no Calendário (só opacidade).
  registrosDoDia: 220,
  // Registro guardado: o visto se desenha e a barra de peso se abre. As esperas
  // vêm do protótipo: a tela ainda está entrando.
  visto: 750,
  esperaDoVisto: 250,
  barraDePeso: 1000,
  esperaDaBarraDePeso: 260,
  // Volta ao diário: o registro novo abre espaço na lista e fica marcado por 1,6 s,
  // inteiro nos primeiros 45% (protótipo).
  espacoDoRegistro: 650,
  marcaCheia: 720,
  marcaSome: 880,
} as const;

export const curva = {
  // Mudança de cor e de opacidade (o `ease` do CSS).
  cor: [0.25, 0.1, 0.25, 1],
  saida: [0.22, 1, 0.36, 1],
  // Folhas e trocas de vista, de área, de passo e de tela.
  folha: [0.32, 0.72, 0, 1],
  valor: [0.65, 0, 0.35, 1],
  nivel: [0.77, 0, 0.175, 1],
} as const;

// Escala, deslocamento (px) e opacidade do movimento.
export const deslocamento = {
  escalaDoToque: 0.94,
  // Emoção marcada: encolhe, passa do tamanho aos 45% do tempo e assenta.
  pulso: { inicio: 0.9, pico: 1.1, momentoDoPico: 0.45 },
  dialogo: { escala: 0.86, descida: 24 },
  opacidadeDaVistaFora: 0.3,
  sequencia: 36,
  itensDaSequencia: 7,
  // Baterias pequenas, que sobem para o título quando as grandes rolam.
  bateriasNoTitulo: 8,
  registroAoLado: 12,
  telaAtrasDaFolha: { escala: 0.9, descida: 10, raio: 28, opacidade: 0.55 },
  // Tela que abre por cima de outra (registro, Pilares, Modo vitrine): a de trás
  // recua esta parte da largura e escurece; a que entra leva a sombra.
  telaPorCima: { recuo: 0.28, opacidade: 0.5, sombra: '-12px 0 32px #0003' },
} as const;

// Movimento das baterias (identidade visual, "Movimento das baterias"; decisão
// do Eli de 02/12/2026, que refez a onda pela referência das pranchas): ciclo
// de uma volta da onda em ms e altura do desenho da onda em px, por tamanho.
// Leve e Pesado têm ciclos diferentes para nunca ondularem juntas.
export const movimentoDaBateria = {
  cicloLeve: 4400,
  cicloPesado: 5800,
  // A onda descansa depois deste tempo, em ms (V5, Eli, 18/12/2026).
  duracao: 5000,
  // Compacto: 2 (era 4), na proporção do corpo de 19 px (antes 38). Prancha
  // D-01, encaixe-celular, e decisão do Eli de 05/12.
  // Topo: 7, na mesma proporção da grande (13 em 116 px de largura).
  alturaDaOnda: { grande: 13, topo: 7, medio: 5, compacto: 2 },
} as const;

// Tamanhos da bateria, em px, propostos a partir das pranchas (guia, p. 7, 12 e
// 14) e do protótipo do redesenho: grande (só o modo vitrine), topo (abertura do
// diário, V1), médio (peso do dia) e compacto (faixa do cabeçalho). Largura e
// altura são do corpo, contorno incluído; o terminal fica acima dele.
// - terminal: largura do terminal. terminalAltura: o que ele sobe acima do
//   corpo, cerca de 9% da altura do corpo (D-08, decisão 15 da #157, 05/12).
// - raio: cerca de 12% da largura (D-08, decisão 15).
// - faixa: interior entre o contorno e o líquido, nos lados e embaixo (guia,
//   p. 7, 11 e 14). folgaDoTopo: faixa de cima, a maior entre a faixa e o que a
//   crista da onda sobe (altura da onda ÷ 4 mais meio traço): a crista nunca
//   cruza o contorno. O percentual vale sobre o interior recuado.
// - raioDoLiquido: quinas de baixo do líquido, medidas no guia (p. 11 e 14).
// Grande 116 por 188 e médio: 01/12 (aprovado pelo Eli). Topo: 62 por 84, do
// protótipo (18/12). Compacto: D-01 (decisão 18, #148); fica como está, sem faixa.
export const tamanhoDaBateria = {
  grande: {
    largura: 116,
    altura: 188,
    terminal: 36,
    terminalAltura: 17,
    contorno: 3,
    raio: 14,
    faixa: 3,
    folgaDoTopo: 5,
    raioDoLiquido: 8,
  },
  topo: {
    largura: 62,
    altura: 84,
    terminal: 22,
    terminalAltura: 7,
    contorno: 2,
    raio: 8,
    faixa: 2,
    folgaDoTopo: 3,
    raioDoLiquido: 4,
  },
  medio: {
    largura: 68,
    altura: 92,
    terminal: 22,
    terminalAltura: 8,
    contorno: 2,
    raio: 8,
    faixa: 2,
    folgaDoTopo: 2,
    raioDoLiquido: 4,
  },
  // Compacto: medido na prancha D-01 (encaixe-celular, claro e escuro, escala 2x,
  // ±1 px), por decisão do Eli de 05/12: corpo de 16 por 19 com contorno de 1,
  // terminal de 7 e 23 de altura total (terminal de 4 acima do corpo). Antes 28
  // por 38, terminal 12, contorno 2. As p. 16 e 17 do guia divergem; vale a D-01.
  compacto: {
    largura: 16,
    altura: 19,
    terminal: 7,
    terminalAltura: 4,
    contorno: 1,
    raio: 4,
    faixa: 0,
    folgaDoTopo: 0,
    raioDoLiquido: 0,
  },
} as const;

// Rótulo "Leve 62%" abaixo (ou ao lado) da bateria, em px: um token por tamanho.
// Grande: 22 (p. 14). Médio e compacto: 16 (prancha D-01). O diário usa a topo sem
// rótulo, com o número grande ao lado (`diario.baterias`).
export const tamanhoDoRotulo = {
  grande: 22,
  topo: 16,
  medio: 16,
  compacto: 16,
} as const;

// Reflexo da bateria: traço vertical curto no canto superior esquerdo do
// interior, em px (decisão 16 da #157: também nas baterias com valor, abaixo do
// líquido). Grande e médio medidos no desenho; topo na proporção do médio; o
// compacto é estimado, proporcional (decisão de Eli: vale o texto do LEIAME do
// D-08, não o PNG), e só aparece sem valor. Posição em relação ao interior, em
// px.
export const reflexoDaBateria = {
  grande: { esquerda: 9, topo: 14, largura: 3, altura: 30 },
  topo: { esquerda: 6, topo: 8, largura: 2, altura: 16 },
  medio: { esquerda: 6, topo: 8, largura: 2, altura: 18 },
  // Compacto: na proporção do corpo de 19 (era 38): esquerda 4 para 2, topo 4
  // para 2, altura 10 para 5 (D-01, decisão do Eli de 05/12).
  compacto: { esquerda: 2, topo: 2, largura: 1, altura: 5 },
} as const;

// Navegação e cabeçalho (D-01 e D-05, aprovados por Eli em 02/12/2026), em px.
// Celular: cabeçalho de 64 com logo de 48 e botão de 44. Computador: logo de 96
// no topo do menu lateral, que ocupa cerca de um quinto da largura.
export const navegacao = {
  alturaDaLogoNoMenu: 96,
  // Largura da logo = proporção × altura (D-01).
  proporcaoDaLogo: 0.7888,
  alturaDaFaixaDasBaterias: 44,
  // Item do menu lateral: 48, com 4 px entre eles (decisão 10 da #157). O menu
  // recolhido do celular (D-05) saiu no redesenho (N1).
  alturaDoItemNoComputador: 48,
  // Menu lateral (D-01, encaixe-menu-lateral): do topo à logo, da logo à
  // divisória, da divisória ao primeiro item e depois do último item.
  respiroAcimaDaLogo: 26,
  respiroAbaixoDaLogo: 20,
  respiroAbaixoDaDivisoria: 16,
  respiroDepoisDoUltimoItem: 24,
  margemDoMenu: 12,
  entreItens: 4,
  tamanhoDoIcone: 24,
  tamanhoDoTextoDoItem: 18,
  larguraDoMenuLateral: '20%',
  // Largura da janela em que o menu lateral entra e o conteúdo passa a ter
  // duas colunas. Proposta: com 20% de 960 o menu tem 192 px, onde "Privacidade
  // e dados" ainda cabe em duas linhas, como nas pranchas.
  pontoDeDuasColunas: 960,
  // Menu, lista e registro lado a lado em Meu diário (redesenho, C1).
  pontoDeTresColunas: 1200,
} as const;

// Barra inferior do celular (redesenho, N1; medidas do protótipo): 68 px de
// altura; quatro itens com o espaço do Novo registro no meio; a marca da área
// atual é uma pílula atrás do ícone.
export const barraInferior = {
  altura: 68,
  larguraDoMeio: 64,
  diametroDoNovoRegistro: 52,
  marca: { largura: 52, altura: 30, topo: 7 },
  tamanhoDoRotulo: 13,
} as const;

// Meu diário (redesenho, N3, V1 e V2; medidas do protótipo), em px. A margem dos
// lados é a das outras áreas (espaco.p16), para alinhar com o título.
export const diario = {
  baterias: {
    respiroDeCima: 6,
    respiroDeBaixo: 26,
    raio: 28,
    colunaDaBateria: 72,
    entreBateriaENumero: 14,
    proporcaoDoLadoCheio: 1.3,
    numero: 34,
    entreLetrasDoNumero: -0.68,
    nome: 15,
  },
  // Baterias pequenas ao lado do título: começam a aparecer quando a tela rolou
  // `comeca` e estão inteiras `percurso` depois.
  bateriasNoTitulo: {
    texto: 15,
    entreElas: 14,
    entreDesenhoETexto: 6,
    comeca: 34,
    percurso: 46,
  },
  pedido: { entreColunas: 12, entreLinhas: 4 },
  registro: {
    entreColunas: 14,
    filete: 5,
    raioDoFilete: 3,
    respiroDoFilete: 3,
    vaoDoFilete: 2,
    texto: 18,
    alturaDeLinha: 25,
    linhas: 2,
    semAnotacao: 16,
    apoio: 15,
    respiroDeCima: 14,
    respiroDeBaixo: 16,
    // Quanto a marca do registro novo passa do texto, de cada lado (protótipo).
    folgaDaMarca: 8,
    // Letras do trecho. Cabem em duas linhas de 717 px, a coluna mais estreita da
    // Lista no computador: o corte é nosso, entre palavras, e não o do navegador.
    letrasDoTrecho: 150,
  },
  // Lista e registro lado a lado (C1; medidas do protótipo): a margem dos lados do
  // registro cresce com a janela, até o máximo.
  ladoALado: {
    larguraDaLista: 400,
    respiroDeCima: 40,
    margem: { parteDaJanela: 0.04, maxima: 56 },
    larguraDoTexto: 640,
    folgaDoAtual: 10,
    // Como `registro.letrasDoTrecho`, nas duas linhas da coluna da lista.
    letrasDoTrecho: 65,
  },
  diaDoCalendario: {
    altura: 46,
    entreNumeroEMarca: 4,
    marca: { largura: 24, altura: 4, vao: 1, raio: 2 },
  },
} as const;

// Trilho da troca de vista (redesenho, Lista e Calendário): as opções dividem a
// largura e o indicador corre de uma à outra.
export const trilho = { respiro: 3, pesoDoRotulo: '600' } as const;

// Linha da tela Mais (redesenho, N1; protótipo): 60 px, ícone, nome e seta.
export const linhaDeMais = {
  altura: 60,
  borda: 1,
} as const;

// Linha de lista dentro de um grupo (D-06, "Neste aparelho"): 56 px de altura,
// ícone de 24 px, 1 px de separação entre as linhas.
export const linhaDeLista = {
  altura: 56,
  borda: 1,
  icone: 24,
} as const;

// Boas-vindas (D-07, medidas do LEIAME e da prancha): coluna central de 720 no
// computador; logo de 64 no celular e 96 no computador; quadro do ícone de 44;
// título do ponto de 17 e frase de 15; níveis fixos das baterias da ilustração.
export const boasVindas = {
  larguraDaColuna: 720,
  logo: { celular: 64, computador: 96 },
  quadroDoIcone: 44,
  tituloDoPonto: 17,
  fraseDoPonto: 15,
  alturaDeLinhaDoPonto: 22,
  nivelDaIlustracao: { leve: 60, pesado: 40 },
} as const;

// Página não encontrada (D-12): logo com 96 px de largura (altura × proporção) e
// frase com cerca de 36 letras por linha (o `ch` é a largura do zero, maior que a
// da letra média).
export const naoEncontrada = {
  alturaDaLogo: 121.7,
  larguraDaFrase: '30ch',
} as const;
