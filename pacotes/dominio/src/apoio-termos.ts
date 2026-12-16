import apoioJson from '../../../compartilhado/apoio-termos.json';

/**
 * Detector do aviso de apoio (R-10), conforme docs/termos-aviso-de-apoio.md.
 * Função pura: não grava, não registra em log e não muda o peso.
 * O texto analisado nunca entra em mensagem de erro.
 */

export type ModeloApoio = {
  id: string;
  categoria: string;
  ativo: boolean;
  padroes: string[];
  negacao_cancela: boolean;
  /** Chaves de `excecoes_compartilhadas` ou padrões próprios. */
  excecoes: string[];
  /** Chaves de `contextos_compartilhados` ou palavras e expressões próprias. */
  contexto: string[];
  outra_pessoa: boolean;
  so_no_fim: boolean;
  /** Com `so_no_fim`: uma pausa (vírgula, "mas"...) também vale como fim. */
  fim_aceita_pausa: boolean;
  /** `null`: recheio global; lista: só estas palavras entre as partes. */
  recheio: string[] | null;
  avisa: string[];
  nao_avisa: string[];
};

export type ApoioTermos = {
  versao: string;
  revisao_profissional: string | null;
  classes: Record<string, string[]>;
  excecoes_compartilhadas: Record<string, string[]>;
  contextos_compartilhados: Record<string, string[]>;
  abreviacoes: Record<string, string>;
  palavras_longas: string[];
  recheio: string[];
  fechos: string[];
  pausas: string[];
  outra_pessoa_palavras: string[];
  modelos: ModeloApoio[];
};

export type OpcoesApoio = {
  /** Só para testes: roda também os modelos com `ativo: false`. */
  incluirInativos?: boolean;
};

export type DetectorApoio = {
  avisa(texto: string): boolean;
  modelos(texto: string, opcoes?: OpcoesApoio): string[];
};

const CATEGORIAS = [
  'DES',
  'PEN',
  'INT',
  'DSP',
  'TEN',
  'AUT',
  'TER',
  'GIR',
  'CAN',
];
const MAX_RECHEIO = 3;
const VIRGULA = ',';

// ---------- texto ----------

// Tira as marcas antes do `normalize`: muitas marcas combinantes alternadas
// fazem a reordenação do NFD crescer ao quadrado.
const semAcento = (entrada: string): string =>
  entrada
    .replace(/\p{M}+/gu, '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
const junta = (palavra: string): string => palavra.replace(/([a-z])\1+/g, '$1');
/** Palavras de uma entrada da lista, na mesma forma do texto preparado. */
const palavrasDe = (entrada: string): string[] =>
  semAcento(entrada)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(junta);

const SIMBOLOS: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
};

/** Distância de uma letra: troca, falta, sobra ou duas vizinhas trocadas. */
function aUmaLetra(palavra: string, outraPalavra: string): boolean {
  const diferencaDeTamanho = palavra.length - outraPalavra.length;
  if (Math.abs(diferencaDeTamanho) > 1) return false;
  let posicaoDaDiferenca = 0;
  while (
    posicaoDaDiferenca < palavra.length &&
    posicaoDaDiferenca < outraPalavra.length &&
    palavra[posicaoDaDiferenca] === outraPalavra[posicaoDaDiferenca]
  )
    posicaoDaDiferenca++;
  if (diferencaDeTamanho === 0) {
    return (
      palavra.slice(posicaoDaDiferenca + 1) ===
        outraPalavra.slice(posicaoDaDiferenca + 1) ||
      (palavra[posicaoDaDiferenca] === outraPalavra[posicaoDaDiferenca + 1] &&
        palavra[posicaoDaDiferenca + 1] === outraPalavra[posicaoDaDiferenca] &&
        palavra.slice(posicaoDaDiferenca + 2) ===
          outraPalavra.slice(posicaoDaDiferenca + 2))
    );
  }
  return diferencaDeTamanho > 0
    ? palavra.slice(posicaoDaDiferenca + 1) ===
        outraPalavra.slice(posicaoDaDiferenca)
    : outraPalavra.slice(posicaoDaDiferenca + 1) ===
        palavra.slice(posicaoDaDiferenca);
}

// ---------- padrões ----------

type No =
  | { tipo: 'p'; palavra: string }
  | { tipo: 'num' }
  | { tipo: 'seq'; filhos: No[] }
  | { tipo: 'alt'; filhos: No[] }
  | { tipo: 'opt'; filho: No }
  | { tipo: 'qq'; minimo: number; maximo: number };

type Parser = (fonte: string) => No;

function criarParser(
  classes: Record<string, string[]>,
  vocab: Set<string>,
): Parser {
  const memo = new Map<string, No>();
  const pilha: string[] = [];

  const classe = (nome: string): No => {
    const itens = classes[nome];
    if (itens === undefined) throw new Error(`classe ${nome} inexistente`);
    const feito = memo.get(nome);
    if (feito) return feito;
    if (pilha.includes(nome)) throw new Error(`classe ${nome} circular`);
    pilha.push(nome);
    const noDaClasse: No = {
      tipo: 'alt',
      filhos: itens.map((item) => parse(item)),
    };
    pilha.pop();
    memo.set(nome, noDaClasse);
    return noDaClasse;
  };

  const parse: Parser = (fonte) => {
    let posicao = 0;
    const lerAlternativas = (): No => {
      const alternativas = [lerSequencia()];
      while (fonte[posicao] === '|') {
        posicao++;
        alternativas.push(lerSequencia());
      }
      return alternativas.length === 1
        ? (alternativas[0] as No)
        : { tipo: 'alt', filhos: alternativas };
    };
    const lerSequencia = (): No => {
      const nosDaSequencia: No[] = [];
      for (;;) {
        while (fonte[posicao] === ' ') posicao++;
        const caractere = fonte[posicao];
        if (
          caractere === undefined ||
          caractere === ')' ||
          caractere === ']' ||
          caractere === '|'
        )
          break;
        nosDaSequencia.push(item());
      }
      return { tipo: 'seq', filhos: nosDaSequencia };
    };
    const item = (): No => {
      const caractere = fonte[posicao];
      if (caractere === '(' || caractere === '[') {
        posicao++;
        const noInterno = lerAlternativas();
        if (fonte[posicao++] !== (caractere === '(' ? ')' : ']'))
          throw new Error('parêntese ou colchete sem fechar');
        return caractere === '('
          ? noInterno
          : { tipo: 'opt', filho: noInterno };
      }
      if (caractere === '{') {
        const posicaoDoFecho = fonte.indexOf('}', posicao);
        if (posicaoDoFecho < 0) throw new Error('chave sem fechar');
        const nome = fonte.slice(posicao + 1, posicaoDoFecho);
        posicao = posicaoDoFecho + 1;
        const qualquer = /^QUALQUER:(\d+)-(\d+)$/.exec(nome);
        if (qualquer)
          return {
            tipo: 'qq',
            minimo: Number(qualquer[1]),
            maximo: Number(qualquer[2]),
          };
        return classe(nome);
      }
      let fimDaPalavra = posicao;
      while (
        fimDaPalavra < fonte.length &&
        !'()[]{}| '.includes(fonte[fimDaPalavra] as string)
      )
        fimDaPalavra++;
      const bruto = fonte.slice(posicao, fimDaPalavra);
      if (fimDaPalavra === posicao) throw new Error('símbolo inesperado');
      posicao = fimDaPalavra;
      if (bruto === '#num') return { tipo: 'num' };
      const nosDasPalavras: No[] = palavrasDe(bruto).map((palavra) => {
        vocab.add(palavra);
        return { tipo: 'p', palavra };
      });
      return { tipo: 'seq', filhos: nosDasPalavras };
    };
    const noRaiz = lerAlternativas();
    if (posicao < fonte.length) throw new Error('símbolo inesperado');
    return noRaiz;
  };
  return parse;
}

/** Primeiras palavras possíveis do padrão; `null` se não dá para filtrar. */
function inicio(noDoPadrao: No): Set<string> | null {
  switch (noDoPadrao.tipo) {
    case 'p':
      return new Set([noDoPadrao.palavra]);
    case 'seq': {
      for (const filho of noDoPadrao.filhos) {
        if (filho.tipo === 'opt') return null;
        const primeirasPalavras = inicio(filho);
        if (primeirasPalavras === null || primeirasPalavras.size > 0)
          return primeirasPalavras;
      }
      return null;
    }
    case 'alt': {
      const palavrasIniciais = new Set<string>();
      for (const filho of noDoPadrao.filhos) {
        const primeirasPalavras = inicio(filho);
        if (primeirasPalavras === null) return null;
        primeirasPalavras.forEach((palavra) => palavrasIniciais.add(palavra));
      }
      return palavrasIniciais;
    }
    default:
      return null;
  }
}

// ---------- comparação ----------

type AoCasar = (posicaoFinal: number, depois: boolean) => void;
/** `depois`: já casou ao menos uma palavra (só então o recheio é permitido). */
type Comparador = (
  palavrasDaFrase: string[],
  posicaoInicial: number,
  depois: boolean,
  aoCasar: AoCasar,
) => void;
type Alcance = (palavrasDaFrase: string[], posicaoInicial: number) => number[];

/** Posições alcançáveis passando por até 3 unidades de recheio. */
export function criarRecheio(entradas: string[]): Alcance {
  const frases = new Map<string, string[][]>();
  let virgula = false;
  for (const entrada of entradas) {
    const palavrasDaEntrada = palavrasDe(entrada);
    if (palavrasDaEntrada.length === 0) continue;
    if (palavrasDaEntrada.length === 1 && palavrasDaEntrada[0] === 'virgula') {
      virgula = true;
      continue;
    }
    const lista = frases.get(palavrasDaEntrada[0] as string) ?? [];
    lista.push(palavrasDaEntrada);
    frases.set(palavrasDaEntrada[0] as string, lista);
  }
  // as alternativas de uma classe pedem o mesmo ponto várias vezes; o
  // WeakMap não segura o texto da frase depois da análise
  const ultimo = new WeakMap<
    string[],
    { posicaoInicial: number; posicoesAlcancadas: number[] }
  >();
  return (palavrasDaFrase, posicaoInicial) => {
    const alcanceGuardado = ultimo.get(palavrasDaFrase);
    if (alcanceGuardado && alcanceGuardado.posicaoInicial === posicaoInicial)
      return alcanceGuardado.posicoesAlcancadas;
    const posicoesAlcancadas = [posicaoInicial];
    let borda = [posicaoInicial];
    for (
      let unidadesDeRecheio = 0;
      unidadesDeRecheio < MAX_RECHEIO && borda.length > 0;
      unidadesDeRecheio++
    ) {
      const nova: number[] = [];
      for (const posicaoNaBorda of borda) {
        const palavra = palavrasDaFrase[posicaoNaBorda];
        if (palavra === undefined) continue;
        const proximos: number[] = [];
        if (palavra === VIRGULA) {
          if (virgula) proximos.push(posicaoNaBorda + 1);
        } else {
          for (const frase of frases.get(palavra) ?? [])
            if (
              frase.every(
                (palavraDaFrase, deslocamento) =>
                  palavrasDaFrase[posicaoNaBorda + deslocamento] ===
                  palavraDaFrase,
              )
            )
              proximos.push(posicaoNaBorda + frase.length);
        }
        for (const posicaoProxima of proximos)
          if (!posicoesAlcancadas.includes(posicaoProxima)) {
            posicoesAlcancadas.push(posicaoProxima);
            nova.push(posicaoProxima);
          }
      }
      borda = nova;
    }
    ultimo.set(palavrasDaFrase, {
      posicaoInicial: posicaoInicial,
      posicoesAlcancadas: posicoesAlcancadas,
    });
    return posicoesAlcancadas;
  };
}

function compilarNo(
  noParaCompilar: No,
  alcance: Alcance,
  memo: Map<No, Comparador>,
): Comparador {
  const feito = memo.get(noParaCompilar);
  if (feito) return feito;
  let comparador: Comparador;
  const palavra =
    (aceitaPalavra: (palavraDaFrase: string) => boolean): Comparador =>
    (palavrasDaFrase, posicaoInicial, depois, aoCasar) => {
      for (const posicaoCandidata of depois
        ? alcance(palavrasDaFrase, posicaoInicial)
        : [posicaoInicial]) {
        const palavraDaFrase = palavrasDaFrase[posicaoCandidata];
        if (palavraDaFrase !== undefined && aceitaPalavra(palavraDaFrase))
          aoCasar(posicaoCandidata + 1, true);
      }
    };
  switch (noParaCompilar.tipo) {
    case 'p':
      comparador = palavra(
        (palavraDaFrase) => palavraDaFrase === noParaCompilar.palavra,
      );
      break;
    case 'num':
      comparador = palavra((palavraDaFrase) => /^\d+$/.test(palavraDaFrase));
      break;
    case 'qq':
      comparador = (palavrasDaFrase, posicaoInicial, _depois, aoCasar) => {
        for (
          let quantidade = 1;
          quantidade <= noParaCompilar.maximo;
          quantidade++
        ) {
          const palavraDaFrase =
            palavrasDaFrase[posicaoInicial + quantidade - 1];
          if (palavraDaFrase === undefined || palavraDaFrase === VIRGULA) break;
          if (quantidade >= noParaCompilar.minimo)
            aoCasar(posicaoInicial + quantidade, true);
        }
      };
      break;
    case 'opt': {
      const filho = compilarNo(noParaCompilar.filho, alcance, memo);
      comparador = (palavrasDaFrase, posicaoInicial, depois, aoCasar) => {
        aoCasar(posicaoInicial, depois);
        filho(palavrasDaFrase, posicaoInicial, depois, aoCasar);
      };
      break;
    }
    case 'alt': {
      const filhos = noParaCompilar.filhos.map((noFilho) =>
        compilarNo(noFilho, alcance, memo),
      );
      const inicios = noParaCompilar.filhos.map(inicio);
      if (
        inicios.every(
          (primeirasPalavrasDoFilho) => primeirasPalavrasDoFilho !== null,
        )
      ) {
        // índice pela primeira palavra: só tenta as alternativas que podem casar
        const indice = new Map<string, Comparador[]>();
        inicios.forEach((primeirasPalavras, posicaoDoFilho) =>
          primeirasPalavras?.forEach((palavraDaFrase) => {
            const comparadoresDaPalavra = indice.get(palavraDaFrase) ?? [];
            comparadoresDaPalavra.push(filhos[posicaoDoFilho] as Comparador);
            indice.set(palavraDaFrase, comparadoresDaPalavra);
          }),
        );
        comparador = (palavrasDaFrase, posicaoInicial, depois, aoCasar) => {
          for (const posicaoCandidata of depois
            ? alcance(palavrasDaFrase, posicaoInicial)
            : [posicaoInicial]) {
            const palavraDaFrase = palavrasDaFrase[posicaoCandidata];
            if (palavraDaFrase !== undefined)
              for (const comparadorDaAlternativa of indice.get(
                palavraDaFrase,
              ) ?? [])
                comparadorDaAlternativa(
                  palavrasDaFrase,
                  posicaoCandidata,
                  false,
                  aoCasar,
                );
          }
        };
        break;
      }
      comparador = (palavrasDaFrase, posicaoInicial, depois, aoCasar) => {
        for (const filho of filhos)
          filho(palavrasDaFrase, posicaoInicial, depois, aoCasar);
      };
      break;
    }
    case 'seq': {
      const filhos = noParaCompilar.filhos.map((noFilho) =>
        compilarNo(noFilho, alcance, memo),
      );
      comparador = (palavrasDaFrase, posicaoInicial, depois, aoCasar) => {
        const casarFilho = (
          posicaoDoFilho: number,
          posicao: number,
          depoisDoFilho: boolean,
        ): void => {
          const filho = filhos[posicaoDoFilho];
          if (filho === undefined) aoCasar(posicao, depoisDoFilho);
          else
            filho(
              palavrasDaFrase,
              posicao,
              depoisDoFilho,
              (posicaoSeguinte, depoisSeguinte) =>
                casarFilho(posicaoDoFilho + 1, posicaoSeguinte, depoisSeguinte),
            );
        };
        casarFilho(0, posicaoInicial, depois);
      };
      break;
    }
  }
  memo.set(noParaCompilar, comparador);
  return comparador;
}

type Padrao = { comparador: Comparador; primeirasPalavras: Set<string> | null };

function acharCasamentos(
  padrao: Padrao,
  palavrasDaFrase: string[],
): [number, number][] {
  const casamentos: [number, number][] = [];
  for (
    let posicaoInicial = 0;
    posicaoInicial < palavrasDaFrase.length;
    posicaoInicial++
  ) {
    const palavra = palavrasDaFrase[posicaoInicial] as string;
    if (
      palavra === VIRGULA ||
      (padrao.primeirasPalavras && !padrao.primeirasPalavras.has(palavra))
    )
      continue;
    padrao.comparador(
      palavrasDaFrase,
      posicaoInicial,
      false,
      (posicaoFinal) => {
        if (posicaoFinal > posicaoInicial)
          casamentos.push([posicaoInicial, posicaoFinal]);
      },
    );
  }
  return casamentos;
}

const contem = (palavrasDaFrase: string[], frase: string[]): boolean => {
  for (
    let posicaoInicial = 0;
    posicaoInicial + frase.length <= palavrasDaFrase.length;
    posicaoInicial++
  )
    if (
      frase.every(
        (palavraDaFrase, deslocamento) =>
          palavrasDaFrase[posicaoInicial + deslocamento] === palavraDaFrase,
      )
    )
      return true;
  return false;
};

// ---------- detector ----------

type ModeloCompilado = {
  id: string;
  ativo: boolean;
  padroes: Padrao[];
  excecoes: Padrao[];
  contexto: string[][];
  negacaoCancela: boolean;
  outraPessoa: boolean;
  soNoFim: boolean;
  fimAceitaPausa: boolean;
};

function compilar(lista: ApoioTermos): DetectorApoio {
  const vocab = new Set<string>();
  const parse = criarParser(lista.classes, vocab);
  const comOnde = (onde: string, acao: () => void): void => {
    try {
      acao();
    } catch (erro) {
      throw new Error(`${onde}: ${(erro as Error).message}`);
    }
  };
  Object.keys(lista.classes).forEach((nomeDaClasse) =>
    comOnde(`classes.${nomeDaClasse}`, () => parse(`{${nomeDaClasse}}`)),
  );

  const palavrasUnicas = (entradas: string[]): Set<string> =>
    new Set(entradas.flatMap(palavrasDe));
  const frasesDe = (entradas: string[]): string[][] =>
    entradas.map(palavrasDe).filter((frase) => frase.length > 0);
  [
    lista.recheio,
    lista.fechos,
    lista.pausas,
    lista.outra_pessoa_palavras,
    lista.palavras_longas,
    ...Object.values(lista.contextos_compartilhados),
  ].forEach((entradas) =>
    entradas
      .flatMap(palavrasDe)
      .forEach((palavraDaLista) => vocab.add(palavraDaLista)),
  );

  const palavrasDeNegacao = palavrasUnicas(lista.classes.NEG ?? []);
  const outra = palavrasUnicas(lista.outra_pessoa_palavras);
  const pausas = palavrasUnicas(
    lista.pausas.filter((pausa) => palavrasDe(pausa)[0] !== 'virgula'),
  );
  const ehPausa = (palavraDoTexto: string): boolean =>
    palavraDoTexto === VIRGULA || pausas.has(palavraDoTexto);
  const fechos = frasesDe(lista.fechos);
  const longas = lista.palavras_longas.flatMap((palavraLonga) =>
    palavrasDe(palavraLonga),
  );
  const abreviacoes = new Map<string, string[]>();
  for (const [abreviacao, expansao] of Object.entries(lista.abreviacoes))
    abreviacoes.set(palavrasDe(abreviacao).join(''), palavrasDe(expansao));

  const alcanceGlobal = criarRecheio(lista.recheio);
  const memoGlobal = new Map<No, Comparador>();
  const padrao = (
    fonte: string,
    onde: string,
    modeloRecheio: Alcance | null,
    memo: Map<No, Comparador>,
  ): Padrao => {
    let padraoCompilado: Padrao | undefined;
    comOnde(onde, () => {
      const noDoPadrao = parse(fonte);
      padraoCompilado = {
        comparador: compilarNo(
          noDoPadrao,
          modeloRecheio ?? alcanceGlobal,
          memo,
        ),
        primeirasPalavras: inicio(noDoPadrao),
      };
    });
    return padraoCompilado as Padrao;
  };

  const modelos: ModeloCompilado[] = lista.modelos.map(
    (modeloDaLista, posicaoDoModelo) => {
      const onde = `modelos[${posicaoDoModelo}]`;
      const alcance = modeloDaLista.recheio
        ? criarRecheio(modeloDaLista.recheio)
        : null;
      const memo = alcance ? new Map<No, Comparador>() : memoGlobal;
      const excecoes = modeloDaLista.excecoes.flatMap(
        (excecao, posicaoDaExcecao) =>
          (lista.excecoes_compartilhadas[excecao] ?? [excecao]).map((fonte) =>
            padrao(
              fonte,
              `${onde}.excecoes[${posicaoDaExcecao}]`,
              alcance,
              memo,
            ),
          ),
      );
      const contexto = modeloDaLista.contexto.flatMap((chaveDoContexto) =>
        frasesDe(
          lista.contextos_compartilhados[chaveDoContexto] ?? [chaveDoContexto],
        ),
      );
      return {
        id: modeloDaLista.id,
        ativo: modeloDaLista.ativo,
        padroes: modeloDaLista.padroes.map((fonte, posicaoDoPadrao) =>
          padrao(fonte, `${onde}.padroes[${posicaoDoPadrao}]`, alcance, memo),
        ),
        excecoes,
        contexto,
        negacaoCancela: modeloDaLista.negacao_cancela,
        outraPessoa: modeloDaLista.outra_pessoa,
        soNoFim: modeloDaLista.so_no_fim,
        fimAceitaPausa: modeloDaLista.fim_aceita_pausa,
      };
    },
  );

  const porTamanho = new Map<number, string[]>();
  vocab.forEach((palavraDoVocabulario) => {
    const palavrasDoTamanho = porTamanho.get(palavraDoVocabulario.length) ?? [];
    palavrasDoTamanho.push(palavraDoVocabulario);
    porTamanho.set(palavraDoVocabulario.length, palavrasDoTamanho);
  });

  const asterisco = (palavraDoVocabulario: string): string => {
    const candidatas = (
      porTamanho.get(palavraDoVocabulario.length) ?? []
    ).filter((candidata) =>
      [...palavraDoVocabulario].every(
        (letraDaPalavra, posicao) =>
          letraDaPalavra === '*' || letraDaPalavra === candidata[posicao],
      ),
    );
    return candidatas.length === 1
      ? (candidatas[0] as string)
      : palavraDoVocabulario.replace(/\*/g, '');
  };

  const palavra = (bruto: string): string[] => {
    const palavraNormalizada = junta(
      /[a-z]/.test(bruto)
        ? bruto.replace(/[0-9@$]/g, (simbolo) => SIMBOLOS[simbolo] ?? simbolo)
        : bruto.replace(/[^0-9]/g, ''),
    );
    if (palavraNormalizada === '') return [];
    const abreviacao = abreviacoes.get(palavraNormalizada);
    if (abreviacao) return abreviacao;
    if (palavraNormalizada.includes('*')) {
      const palavraCompleta = asterisco(palavraNormalizada);
      return palavraCompleta === '' ? [] : [palavraCompleta];
    }
    if (palavraNormalizada.length >= 7 && !vocab.has(palavraNormalizada))
      return [
        longas.find((palavraLonga) =>
          aUmaLetra(palavraNormalizada, palavraLonga),
        ) ?? palavraNormalizada,
      ];
    return [palavraNormalizada];
  };

  /** Frases do texto, cada uma como lista de palavras e vírgulas. */
  const preparar = (texto: string): string[][] =>
    semAcento(texto)
      .replace(
        /(^|[^a-z0-9])([a-z](?: [a-z]){3,})(?![a-z0-9])/g,
        (_trechoInteiro, inicioDoTrecho: string, letras: string) =>
          inicioDoTrecho + letras.replace(/ /g, ''),
      )
      .split(/[.!?;:\n\r…]+/)
      .map((frase) =>
        (frase.match(/[a-z0-9@$*]+|,/g) ?? []).flatMap((trecho) =>
          trecho === VIRGULA ? [trecho] : palavra(trecho),
        ),
      )
      .filter((palavrasDaFrase) =>
        palavrasDaFrase.some((palavraDoTexto) => palavraDoTexto !== VIRGULA),
      );

  const antes = (
    palavrasDaFrase: string[],
    posicaoInicial: number,
    quantidade: number,
    palavrasProcuradas: Set<string>,
  ): boolean => {
    for (let recuo = 1; recuo <= quantidade; recuo++) {
      const palavraDoTexto = palavrasDaFrase[posicaoInicial - recuo];
      if (palavraDoTexto === undefined || ehPausa(palavraDoTexto)) return false;
      if (palavrasProcuradas.has(palavraDoTexto)) return true;
    }
    return false;
  };

  const noFim = (
    palavrasDaFrase: string[],
    posicaoFinal: number,
    modeloCompilado: ModeloCompilado,
  ): boolean => {
    const vistos = [posicaoFinal];
    for (
      let posicaoNaFila = 0;
      posicaoNaFila < vistos.length;
      posicaoNaFila++
    ) {
      const posicao = vistos[posicaoNaFila] as number;
      const palavraDoTexto = palavrasDaFrase[posicao];
      if (
        palavraDoTexto === undefined ||
        (modeloCompilado.fimAceitaPausa && ehPausa(palavraDoTexto))
      )
        return true;
      for (const fecho of fechos)
        if (
          fecho.every(
            (palavraDoFecho, deslocamento) =>
              palavrasDaFrase[posicao + deslocamento] === palavraDoFecho,
          ) &&
          !vistos.includes(posicao + fecho.length)
        )
          vistos.push(posicao + fecho.length);
    }
    return false;
  };

  const achou = (
    modeloCompilado: ModeloCompilado,
    palavrasDaFrase: string[],
  ): boolean => {
    if (
      modeloCompilado.contexto.some((fraseDeContexto) =>
        contem(palavrasDaFrase, fraseDeContexto),
      )
    )
      return false;
    let excecoes: [number, number][] | undefined;
    for (const padraoDoModelo of modeloCompilado.padroes)
      for (const [posicaoInicial, posicaoFinal] of acharCasamentos(
        padraoDoModelo,
        palavrasDaFrase,
      )) {
        excecoes ??= modeloCompilado.excecoes.flatMap((excecao) =>
          acharCasamentos(excecao, palavrasDaFrase),
        );
        if (
          excecoes.some(
            ([inicioDaExcecao, fimDaExcecao]) =>
              inicioDaExcecao < posicaoFinal && fimDaExcecao > posicaoInicial,
          )
        )
          continue;
        if (
          modeloCompilado.negacaoCancela &&
          antes(palavrasDaFrase, posicaoInicial, 2, palavrasDeNegacao)
        )
          continue;
        if (
          modeloCompilado.outraPessoa &&
          antes(palavrasDaFrase, posicaoInicial, 3, outra)
        )
          continue;
        if (
          modeloCompilado.soNoFim &&
          !noFim(palavrasDaFrase, posicaoFinal, modeloCompilado)
        )
          continue;
        return true;
      }
    return false;
  };

  const procura = (
    texto: string,
    inativos: boolean,
    primeiro: boolean,
  ): string[] => {
    const ids: string[] = [];
    const frases = preparar(texto);
    for (const modeloCompilado of modelos) {
      if (!modeloCompilado.ativo && !inativos) continue;
      if (
        frases.some((palavrasDaFrase) =>
          achou(modeloCompilado, palavrasDaFrase),
        )
      ) {
        ids.push(modeloCompilado.id);
        if (primeiro) break;
      }
    }
    return ids;
  };

  return {
    avisa: (texto) => procura(texto, false, true).length > 0,
    modelos: (texto, opcoes) =>
      procura(texto, opcoes?.incluirInativos === true, false),
  };
}

/** Compila uma lista (use para testar mudanças no JSON). Lança se for inválida. */
export function criarDetectorApoio(lista: ApoioTermos): DetectorApoio {
  const erros = errosDoApoioTermos(lista);
  if (erros.length > 0)
    throw new Error(`Lista de apoio inválida: ${erros.join('; ')}`);
  return compilar(lista);
}

// ---------- validação ----------

const ehObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const texto = (valor: unknown): valor is string =>
  typeof valor === 'string' && valor.trim() !== '';
const listaDe = (valor: unknown): valor is string[] =>
  Array.isArray(valor) && valor.length > 0 && valor.every(texto);

/** Lista os problemas da lista (caminhos, nunca frases). Vazia = válida. */
export function errosDoApoioTermos(lista: unknown): string[] {
  const erros: string[] = [];
  const verificar = (condicao: boolean, mensagem: string): void => {
    if (!condicao) erros.push(mensagem);
  };
  if (!ehObjeto(lista)) return ['apoio-termos: não é objeto'];
  const chaves = (
    objeto: Record<string, unknown>,
    esperadas: string[],
    onde: string,
  ) => {
    const camposPresentes = Object.keys(objeto);
    verificar(
      camposPresentes.length === esperadas.length &&
        esperadas.every((campo) => camposPresentes.includes(campo)),
      `${onde}: chaves esperadas ${esperadas.join(', ')}`,
    );
  };
  chaves(
    lista,
    [
      'versao',
      'revisao_profissional',
      'classes',
      'excecoes_compartilhadas',
      'contextos_compartilhados',
      'abreviacoes',
      'palavras_longas',
      'recheio',
      'fechos',
      'pausas',
      'outra_pessoa_palavras',
      'modelos',
    ],
    'raiz',
  );
  verificar(
    typeof lista.versao === 'string' && /^\d+\.\d+\.\d+$/.test(lista.versao),
    'versao: esperado x.y.z',
  );
  verificar(
    lista.revisao_profissional === null || texto(lista.revisao_profissional),
    'revisao_profissional: null ou texto',
  );
  for (const nomeDoConjunto of [
    'classes',
    'excecoes_compartilhadas',
    'contextos_compartilhados',
  ]) {
    const conjunto = lista[nomeDoConjunto];
    if (!ehObjeto(conjunto)) erros.push(`${nomeDoConjunto}: não é objeto`);
    else
      for (const [nome, itens] of Object.entries(conjunto))
        verificar(
          listaDe(itens),
          `${nomeDoConjunto}.${nome}: lista de textos não vazia`,
        );
  }
  if (!ehObjeto(lista.abreviacoes)) erros.push('abreviacoes: não é objeto');
  else
    for (const [abreviacao, expansao] of Object.entries(lista.abreviacoes))
      verificar(
        texto(abreviacao) && texto(expansao),
        `abreviacoes.${abreviacao}: texto`,
      );
  for (const campo of [
    'palavras_longas',
    'recheio',
    'fechos',
    'pausas',
    'outra_pessoa_palavras',
  ])
    verificar(listaDe(lista[campo]), `${campo}: lista de textos não vazia`);

  const modelos = Array.isArray(lista.modelos) ? lista.modelos : [];
  verificar(modelos.length > 0, 'modelos: lista vazia');
  const ids = new Set<string>();
  modelos.forEach((modelo, posicao) => {
    const onde = `modelos[${posicao}]`;
    if (!ehObjeto(modelo)) return void erros.push(`${onde}: não é objeto`);
    chaves(
      modelo,
      [
        'id',
        'categoria',
        'ativo',
        'padroes',
        'negacao_cancela',
        'excecoes',
        'contexto',
        'outra_pessoa',
        'so_no_fim',
        'fim_aceita_pausa',
        'recheio',
        'avisa',
        'nao_avisa',
      ],
      onde,
    );
    verificar(
      typeof modelo.id === 'string' &&
        /^[A-Z]{3}\.\d{2}$/.test(modelo.id) &&
        !ids.has(modelo.id),
      `${onde}.id: inválido ou repetido`,
    );
    ids.add(String(modelo.id));
    verificar(
      typeof modelo.categoria === 'string' &&
        CATEGORIAS.includes(modelo.categoria) &&
        String(modelo.id).startsWith(`${modelo.categoria}.`),
      `${onde}.categoria: inválida ou diferente do id`,
    );
    for (const campo of [
      'ativo',
      'negacao_cancela',
      'outra_pessoa',
      'so_no_fim',
      'fim_aceita_pausa',
    ])
      verificar(
        typeof modelo[campo] === 'boolean',
        `${onde}.${campo}: booleano`,
      );
    verificar(
      listaDe(modelo.padroes),
      `${onde}.padroes: lista de textos não vazia`,
    );
    for (const campo of ['excecoes', 'contexto']) {
      const valorDoCampo = modelo[campo];
      verificar(
        Array.isArray(valorDoCampo) && (valorDoCampo as unknown[]).every(texto),
        `${onde}.${campo}: lista de textos`,
      );
      const chave =
        campo === 'excecoes'
          ? 'excecoes_compartilhadas'
          : 'contextos_compartilhados';
      const conjuntos = ehObjeto(lista[chave]) ? lista[chave] : {};
      if (Array.isArray(valorDoCampo))
        for (const item of valorDoCampo)
          verificar(
            typeof item !== 'string' ||
              !/^[CE]-[A-Z-]+$/.test(item) ||
              item in conjuntos,
            `${onde}.${campo}: conjunto compartilhado inexistente`,
          );
    }
    verificar(
      modelo.recheio === null || listaDe(modelo.recheio),
      `${onde}.recheio: null ou lista de textos`,
    );
    verificar(
      listaDe(modelo.avisa),
      `${onde}.avisa: precisa de ao menos um exemplo`,
    );
    verificar(
      listaDe(modelo.nao_avisa),
      `${onde}.nao_avisa: precisa de ao menos um exemplo`,
    );
  });
  if (erros.length === 0) {
    try {
      compilar(lista as ApoioTermos);
    } catch (erro) {
      erros.push((erro as Error).message);
    }
  }
  return erros;
}

export function validarApoioTermos(lista: unknown): ApoioTermos {
  const erros = errosDoApoioTermos(lista);
  if (erros.length > 0)
    throw new Error(`Lista de apoio inválida: ${erros.join('; ')}`);
  return lista as ApoioTermos;
}

export const APOIO_TERMOS: ApoioTermos = validarApoioTermos(apoioJson);
export const VERSAO_APOIO_TERMOS: string = APOIO_TERMOS.versao;

const detectorPadrao = compilar(APOIO_TERMOS);

/** Para a tela: só "avisa" (true) ou "não avisa" (false). */
export const avisaApoio = (texto: string): boolean =>
  detectorPadrao.avisa(texto);

/** Para os testes: IDs dos modelos que avisam (ou, com a opção, também dos inativos). */
export const modelosDeApoio = (texto: string, opcoes?: OpcoesApoio): string[] =>
  detectorPadrao.modelos(texto, opcoes);
