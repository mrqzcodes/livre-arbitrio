import { cores, type Cores, type NomeDoTema } from '../tokens';

function luminancia(hex: string): number {
  const [vermelho, verde, azul] = [1, 3, 5].map((inicio) => {
    const canal = parseInt(hex.slice(inicio, inicio + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * vermelho + 0.7152 * verde + 0.0722 * azul;
}

// Razão de contraste da WCAG 2.1.
function razaoDeContraste(primeiraCor: string, segundaCor: string): number {
  const [maisClara, maisEscura] = [
    luminancia(primeiraCor),
    luminancia(segundaCor),
  ].sort((primeira, segunda) => segunda - primeira) as [number, number];
  return (maisClara + 0.05) / (maisEscura + 0.05);
}

type Par = {
  nome: string;
  tema: NomeDoTema;
  primeiro: keyof Cores;
  segundo: keyof Cores;
  // Razão publicada em docs/identidade-visual.md (arredondada em 1 ou 2 casas).
  documentado: number;
  // Mínimo da WCAG: 4,5 para texto, 3 para gráficos e bordas.
  minimo: 4.5 | 3;
};

/* prettier-ignore */
const pares: Par[] = [
  { nome: 'carvão sobre marfim', tema: 'claro', primeiro: 'texto', segundo: 'fundo', documentado: 14.06, minimo: 4.5 },
  { nome: 'carvão sobre sálvia clara', tema: 'claro', primeiro: 'texto', segundo: 'painel', documentado: 12.4, minimo: 4.5 },
  { nome: 'carvão sobre sálvia de seleção', tema: 'claro', primeiro: 'texto', segundo: 'navegacaoAtual', documentado: 9.5, minimo: 4.5 },
  { nome: 'branco sobre azul ardósia', tema: 'claro', primeiro: 'textoSobreAcaoPrincipal', segundo: 'acaoPrincipal', documentado: 6.04, minimo: 4.5 },
  { nome: 'contorno e texto de apagar sobre o fundo', tema: 'claro', primeiro: 'apagar', segundo: 'fundo', documentado: 5.37, minimo: 4.5 },
  { nome: 'contorno e texto de apagar sobre o painel', tema: 'claro', primeiro: 'apagar', segundo: 'painel', documentado: 4.74, minimo: 4.5 },
  { nome: 'branco sobre verde de seleção', tema: 'claro', primeiro: 'textoSobreSelecionada', segundo: 'selecionada', documentado: 5.88, minimo: 4.5 },
  { nome: 'branco sobre a terracota da emoção pesada (V3)', tema: 'claro', primeiro: 'textoSobreSelecionada', segundo: 'selecionadaPesada', documentado: 5.08, minimo: 4.5 },
  { nome: 'terracota da emoção pesada sobre o fundo (V3)', tema: 'claro', primeiro: 'selecionadaPesada', segundo: 'fundo', documentado: 4.87, minimo: 3 },
  { nome: 'marfim sobre a terracota da emoção pesada (V3)', tema: 'escuro', primeiro: 'textoSobreSelecionada', segundo: 'selecionadaPesada', documentado: 4.87, minimo: 4.5 },
  { nome: 'terracota da emoção pesada sobre o fundo (V3)', tema: 'escuro', primeiro: 'selecionadaPesada', segundo: 'fundo', documentado: 3.26, minimo: 3 },
  { nome: 'azul ardósia como texto no marfim', tema: 'claro', primeiro: 'acaoSecundaria', segundo: 'fundo', documentado: 5.79, minimo: 4.5 },
  { nome: 'anel do dia selecionado sobre o fundo', tema: 'claro', primeiro: 'anelDoDiaSelecionado', segundo: 'fundo', documentado: 4.07, minimo: 3 },
  { nome: 'anel do dia selecionado sobre o painel', tema: 'claro', primeiro: 'anelDoDiaSelecionado', segundo: 'painel', documentado: 3.6, minimo: 3 },
  { nome: 'borda da caixa vazia sobre o fundo', tema: 'claro', primeiro: 'caixaVazia', segundo: 'fundo', documentado: 4.6, minimo: 3 },
  { nome: 'líquido Leve contra o interior', tema: 'claro', primeiro: 'liquidoLeve', segundo: 'interiorDaBateria', documentado: 4.07, minimo: 3 },
  { nome: 'líquido Pesado contra o interior', tema: 'claro', primeiro: 'liquidoPesado', segundo: 'interiorDaBateria', documentado: 3.47, minimo: 3 },
  { nome: 'marfim sobre o fundo', tema: 'escuro', primeiro: 'texto', segundo: 'fundo', documentado: 15.9, minimo: 4.5 },
  { nome: 'marfim sobre o painel', tema: 'escuro', primeiro: 'texto', segundo: 'painel', documentado: 14.1, minimo: 4.5 },
  { nome: 'marfim sobre a sálvia noturna', tema: 'escuro', primeiro: 'texto', segundo: 'navegacaoAtual', documentado: 9.2, minimo: 4.5 },
  { nome: 'texto de apoio sobre o painel', tema: 'escuro', primeiro: 'textoDeApoio', segundo: 'painel', documentado: 7.8, minimo: 4.5 },
  { nome: 'texto da etiqueta', tema: 'escuro', primeiro: 'texto', segundo: 'etiqueta', documentado: 12.3, minimo: 4.5 },
  { nome: 'borda da etiqueta sobre o painel', tema: 'escuro', primeiro: 'etiquetaBorda', segundo: 'painel', documentado: 3.1, minimo: 3 },
  { nome: 'líquido Leve contra o interior', tema: 'escuro', primeiro: 'liquidoLeve', segundo: 'interiorDaBateria', documentado: 4.3, minimo: 3 },
  { nome: 'líquido Pesado contra o interior', tema: 'escuro', primeiro: 'liquidoPesado', segundo: 'interiorDaBateria', documentado: 5.0, minimo: 3 },
  { nome: 'contorno da bateria sobre o painel', tema: 'escuro', primeiro: 'contornoDaBateria', segundo: 'painel', documentado: 10.7, minimo: 3 },
  { nome: 'anel do dia selecionado sobre o fundo', tema: 'escuro', primeiro: 'anelDoDiaSelecionado', segundo: 'fundo', documentado: 3.9, minimo: 3 },
  { nome: 'anel do dia selecionado sobre o painel', tema: 'escuro', primeiro: 'anelDoDiaSelecionado', segundo: 'painel', documentado: 3.45, minimo: 3 },
  { nome: 'borda da caixa vazia sobre o fundo', tema: 'escuro', primeiro: 'caixaVazia', segundo: 'fundo', documentado: 8.8, minimo: 3 },
  { nome: 'marfim sobre azul ardósia (ação principal)', tema: 'escuro', primeiro: 'textoSobreAcaoPrincipal', segundo: 'acaoPrincipal', documentado: 5.8, minimo: 4.5 },
  { nome: 'azul ardósia claro sobre o fundo', tema: 'escuro', primeiro: 'acaoSecundaria', segundo: 'fundo', documentado: 8.7, minimo: 4.5 },
  { nome: 'contorno e texto de apagar sobre o fundo', tema: 'escuro', primeiro: 'apagar', segundo: 'fundo', documentado: 7.23, minimo: 4.5 },
  { nome: 'contorno e texto de apagar sobre o painel', tema: 'escuro', primeiro: 'apagar', segundo: 'painel', documentado: 6.4, minimo: 4.5 },
  { nome: 'marfim sobre verde de seleção', tema: 'escuro', primeiro: 'textoSobreSelecionada', segundo: 'selecionada', documentado: 5.6, minimo: 4.5 },
  { nome: 'erro sobre o fundo', tema: 'claro', primeiro: 'erro', segundo: 'fundo', documentado: 5.4, minimo: 4.5 },
  { nome: 'erro sobre o fundo', tema: 'escuro', primeiro: 'erro', segundo: 'fundo', documentado: 4.6, minimo: 4.5 },
  { nome: 'borda do campo sobre o fundo', tema: 'claro', primeiro: 'bordaDoCampo', segundo: 'fundo', documentado: 4.6, minimo: 3 },
  { nome: 'borda do campo sobre o fundo do campo', tema: 'claro', primeiro: 'bordaDoCampo', segundo: 'fundoDoCampo', documentado: 4.8, minimo: 3 },
  { nome: 'borda do campo sobre o fundo', tema: 'escuro', primeiro: 'bordaDoCampo', segundo: 'fundo', documentado: 3.5, minimo: 3 },
  { nome: 'borda do campo sobre o fundo do campo', tema: 'escuro', primeiro: 'bordaDoCampo', segundo: 'fundoDoCampo', documentado: 3.8, minimo: 3 },
  { nome: 'borda da opção sobre o fundo', tema: 'claro', primeiro: 'bordaDaOpcao', segundo: 'fundo', documentado: 4.6, minimo: 3 },
  { nome: 'borda da opção sobre o painel', tema: 'claro', primeiro: 'bordaDaOpcao', segundo: 'painel', documentado: 4.05, minimo: 3 },
  { nome: 'borda da opção sobre o fundo', tema: 'escuro', primeiro: 'bordaDaOpcao', segundo: 'fundo', documentado: 3.46, minimo: 3 },
  { nome: 'borda da opção sobre o painel', tema: 'escuro', primeiro: 'bordaDaOpcao', segundo: 'painel', documentado: 3.06, minimo: 3 },
  { nome: 'carvão sobre a pílula Leve', tema: 'claro', primeiro: 'texto', segundo: 'fundoDaPilulaLeve', documentado: 12.4, minimo: 4.5 },
  { nome: 'carvão sobre a pílula Pesado', tema: 'claro', primeiro: 'texto', segundo: 'fundoDaPilulaPesado', documentado: 12.18, minimo: 4.5 },
  { nome: 'marfim sobre a pílula Leve', tema: 'escuro', primeiro: 'texto', segundo: 'fundoDaPilulaLeve', documentado: 11.49, minimo: 4.5 },
  { nome: 'marfim sobre a pílula Pesado', tema: 'escuro', primeiro: 'texto', segundo: 'fundoDaPilulaPesado', documentado: 11.88, minimo: 4.5 },
];

// etiquetaBorda é o #D3C8B6 das pranchas D-02 e D-06.
describe('borda da pílula: o #D3C8B6 do desenho não chega a 3:1 no claro', () => {
  it.each(['fundo', 'painel'] as const)('sobre %s', (superficie) => {
    expect(
      razaoDeContraste(cores.claro.etiquetaBorda, cores.claro[superficie]),
    ).toBeLessThan(3);
  });
});

describe('trilha do interruptor: a borda de 2 px dá o 3:1 (VF-06)', () => {
  it.each([
    ['claro', 'fundo'],
    ['claro', 'painel'],
    ['escuro', 'fundo'],
    ['escuro', 'painel'],
  ] as const)('borda no %s sobre %s', (tema, superficie) => {
    const coresDoTema = cores[tema];
    expect(
      razaoDeContraste(coresDoTema.bordaDoInterruptor, coresDoTema[superficie]),
    ).toBeGreaterThanOrEqual(3);
  });

  it.each(['claro', 'escuro'] as const)(
    'ligado e desligado diferem pela cor da trilha no %s',
    (tema) => {
      const coresDoTema = cores[tema];
      expect(coresDoTema.selecionada).not.toBe(
        coresDoTema.trilhaDoInterruptorDesligado,
      );
      expect(
        razaoDeContraste(
          coresDoTema.selecionada,
          coresDoTema.trilhaDoInterruptorDesligado,
        ),
      ).toBeGreaterThanOrEqual(3);
    },
  );
});

describe('botão de apagar de contorno (texto, ícone e borda em erro)', () => {
  // Contraste de pelo menos 4,5:1 sobre o fundo da tela, nos dois temas
  // (D-06: 4,6:1 no escuro); sobre o painel só no claro, onde passa.
  it.each([
    ['claro', 'fundo'],
    ['claro', 'painel'],
    ['escuro', 'fundo'],
  ] as const)('%s sobre %s', (tema, superficie) => {
    const coresDoTema = cores[tema];
    expect(
      razaoDeContraste(coresDoTema.erro, coresDoTema[superficie]),
    ).toBeGreaterThanOrEqual(4.5);
  });
});

describe('anel de foco', () => {
  // Decisão de Eli em 30/11: 3:1 contra as superfícies onde os controles
  // aparecem (WCAG 2.1, 1.4.11).
  it.each([
    ['claro', 'fundo'],
    ['claro', 'painel'],
    ['escuro', 'fundo'],
    ['escuro', 'painel'],
  ] as const)('%s sobre %s', (tema, superficie) => {
    const coresDoTema = cores[tema];
    expect(
      razaoDeContraste(coresDoTema.anelDeFoco, coresDoTema[superficie]),
    ).toBeGreaterThanOrEqual(3);
  });
});

// A marca do registro recém-guardado passa atrás do texto dele por 1,6 s (RD-07).
describe('textos do registro sobre a marca do novo', () => {
  it.each([
    ['claro', 'texto'],
    ['claro', 'textoDeApoio'],
    ['escuro', 'texto'],
    ['escuro', 'textoDeApoio'],
  ] as const)('%s: %s', (tema, texto) => {
    const coresDoTema = cores[tema];
    expect(
      razaoDeContraste(coresDoTema[texto], coresDoTema.navegacaoAtual),
    ).toBeGreaterThanOrEqual(4.5);
  });
});

describe('pares de contraste da Identidade visual', () => {
  it.each(pares)('$tema: $nome', (par) => {
    const coresDoTema = cores[par.tema];
    const razao = razaoDeContraste(
      coresDoTema[par.primeiro],
      coresDoTema[par.segundo],
    );
    // O documento arredonda para 1 ou 2 casas.
    expect(razao).toBeCloseTo(par.documentado, 1);
    expect(razao).toBeGreaterThanOrEqual(par.minimo);
  });
});
