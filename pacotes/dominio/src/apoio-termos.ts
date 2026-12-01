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

const semAcento = (s: string): string =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const junta = (s: string): string => s.replace(/([a-z])\1+/g, '$1');
/** Palavras de uma entrada da lista, na mesma forma do texto preparado. */
const palavrasDe = (s: string): string[] =>
  semAcento(s)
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
function aUmaLetra(a: string, b: string): boolean {
  const d = a.length - b.length;
  if (Math.abs(d) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (d === 0) {
    return (
      a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] &&
        a[i + 1] === b[i] &&
        a.slice(i + 2) === b.slice(i + 2))
    );
  }
  return d > 0 ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
}

// ---------- padrões ----------

type No =
  | { k: 'p'; w: string }
  | { k: 'num' }
  | { k: 'seq'; n: No[] }
  | { k: 'alt'; n: No[] }
  | { k: 'opt'; n: No }
  | { k: 'qq'; min: number; max: number };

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
    const no: No = { k: 'alt', n: itens.map((i) => parse(i)) };
    pilha.pop();
    memo.set(nome, no);
    return no;
  };

  const parse: Parser = (src) => {
    let pos = 0;
    const alt = (): No => {
      const alts = [seq()];
      while (src[pos] === '|') {
        pos++;
        alts.push(seq());
      }
      return alts.length === 1 ? (alts[0] as No) : { k: 'alt', n: alts };
    };
    const seq = (): No => {
      const n: No[] = [];
      for (;;) {
        while (src[pos] === ' ') pos++;
        const c = src[pos];
        if (c === undefined || c === ')' || c === ']' || c === '|') break;
        n.push(item());
      }
      return { k: 'seq', n };
    };
    const item = (): No => {
      const c = src[pos];
      if (c === '(' || c === '[') {
        pos++;
        const n = alt();
        if (src[pos++] !== (c === '(' ? ')' : ']'))
          throw new Error('parêntese ou colchete sem fechar');
        return c === '(' ? n : { k: 'opt', n };
      }
      if (c === '{') {
        const f = src.indexOf('}', pos);
        if (f < 0) throw new Error('chave sem fechar');
        const nome = src.slice(pos + 1, f);
        pos = f + 1;
        const q = /^QUALQUER:(\d+)-(\d+)$/.exec(nome);
        if (q) return { k: 'qq', min: Number(q[1]), max: Number(q[2]) };
        return classe(nome);
      }
      let f = pos;
      while (f < src.length && !'()[]{}| '.includes(src[f] as string)) f++;
      const bruto = src.slice(pos, f);
      if (f === pos) throw new Error('símbolo inesperado');
      pos = f;
      if (bruto === '#num') return { k: 'num' };
      const n: No[] = palavrasDe(bruto).map((w) => {
        vocab.add(w);
        return { k: 'p', w };
      });
      return { k: 'seq', n };
    };
    const no = alt();
    if (pos < src.length) throw new Error('símbolo inesperado');
    return no;
  };
  return parse;
}

/** Primeiras palavras possíveis do padrão; `null` se não dá para filtrar. */
function inicio(no: No): Set<string> | null {
  switch (no.k) {
    case 'p':
      return new Set([no.w]);
    case 'seq': {
      for (const x of no.n) {
        if (x.k === 'opt') return null;
        const s = inicio(x);
        if (s === null || s.size > 0) return s;
      }
      return null;
    }
    case 'alt': {
      const r = new Set<string>();
      for (const x of no.n) {
        const s = inicio(x);
        if (s === null) return null;
        s.forEach((w) => r.add(w));
      }
      return r;
    }
    default:
      return null;
  }
}

// ---------- comparação ----------

type K = (j: number, depois: boolean) => void;
/** `depois`: já casou ao menos uma palavra (só então o recheio é permitido). */
type M = (t: string[], i: number, depois: boolean, k: K) => void;
type Alcance = (t: string[], i: number) => number[];

/** Posições alcançáveis passando por até 3 unidades de recheio. */
export function criarRecheio(entradas: string[]): Alcance {
  const frases = new Map<string, string[][]>();
  let virgula = false;
  for (const e of entradas) {
    const ps = palavrasDe(e);
    if (ps.length === 0) continue;
    if (ps.length === 1 && ps[0] === 'virgula') {
      virgula = true;
      continue;
    }
    const lista = frases.get(ps[0] as string) ?? [];
    lista.push(ps);
    frases.set(ps[0] as string, lista);
  }
  // as alternativas de uma classe pedem o mesmo ponto várias vezes; o
  // WeakMap não segura o texto da frase depois da análise
  const ultimo = new WeakMap<string[], { i: number; r: number[] }>();
  return (t, i) => {
    const c = ultimo.get(t);
    if (c && c.i === i) return c.r;
    const r = [i];
    let borda = [i];
    for (let n = 0; n < MAX_RECHEIO && borda.length > 0; n++) {
      const nova: number[] = [];
      for (const p of borda) {
        const w = t[p];
        if (w === undefined) continue;
        const proximos: number[] = [];
        if (w === VIRGULA) {
          if (virgula) proximos.push(p + 1);
        } else {
          for (const f of frases.get(w) ?? [])
            if (f.every((x, d) => t[p + d] === x)) proximos.push(p + f.length);
        }
        for (const q of proximos)
          if (!r.includes(q)) {
            r.push(q);
            nova.push(q);
          }
      }
      borda = nova;
    }
    ultimo.set(t, { i, r });
    return r;
  };
}

function compilarNo(no: No, alcance: Alcance, memo: Map<No, M>): M {
  const feito = memo.get(no);
  if (feito) return feito;
  let m: M;
  const palavra =
    (ok: (w: string) => boolean): M =>
    (t, i, depois, k) => {
      for (const p of depois ? alcance(t, i) : [i]) {
        const w = t[p];
        if (w !== undefined && ok(w)) k(p + 1, true);
      }
    };
  switch (no.k) {
    case 'p':
      m = palavra((w) => w === no.w);
      break;
    case 'num':
      m = palavra((w) => /^\d+$/.test(w));
      break;
    case 'qq':
      m = (t, i, _depois, k) => {
        for (let n = 1; n <= no.max; n++) {
          const w = t[i + n - 1];
          if (w === undefined || w === VIRGULA) break;
          if (n >= no.min) k(i + n, true);
        }
      };
      break;
    case 'opt': {
      const filho = compilarNo(no.n, alcance, memo);
      m = (t, i, depois, k) => {
        k(i, depois);
        filho(t, i, depois, k);
      };
      break;
    }
    case 'alt': {
      const filhos = no.n.map((x) => compilarNo(x, alcance, memo));
      const inicios = no.n.map(inicio);
      if (inicios.every((x) => x !== null)) {
        // índice pela primeira palavra: só tenta as alternativas que podem casar
        const indice = new Map<string, M[]>();
        inicios.forEach((ini, x) =>
          ini?.forEach((w) => {
            const l = indice.get(w) ?? [];
            l.push(filhos[x] as M);
            indice.set(w, l);
          }),
        );
        m = (t, i, depois, k) => {
          for (const p of depois ? alcance(t, i) : [i]) {
            const w = t[p];
            if (w !== undefined)
              for (const f of indice.get(w) ?? []) f(t, p, false, k);
          }
        };
        break;
      }
      m = (t, i, depois, k) => {
        for (const f of filhos) f(t, i, depois, k);
      };
      break;
    }
    case 'seq': {
      const filhos = no.n.map((x) => compilarNo(x, alcance, memo));
      m = (t, i, depois, k) => {
        const vai = (x: number, j: number, d: boolean): void => {
          const f = filhos[x];
          if (f === undefined) k(j, d);
          else f(t, j, d, (j2, d2) => vai(x + 1, j2, d2));
        };
        vai(0, i, depois);
      };
      break;
    }
  }
  memo.set(no, m);
  return m;
}

type Padrao = { m: M; ini: Set<string> | null };

function acha(p: Padrao, t: string[]): [number, number][] {
  const r: [number, number][] = [];
  for (let i = 0; i < t.length; i++) {
    const w = t[i] as string;
    if (w === VIRGULA || (p.ini && !p.ini.has(w))) continue;
    p.m(t, i, false, (j) => {
      if (j > i) r.push([i, j]);
    });
  }
  return r;
}

const contem = (t: string[], frase: string[]): boolean => {
  for (let i = 0; i + frase.length <= t.length; i++)
    if (frase.every((w, d) => t[i + d] === w)) return true;
  return false;
};

// ---------- detector ----------

type ModeloC = {
  id: string;
  ativo: boolean;
  padroes: Padrao[];
  excecoes: Padrao[];
  contexto: string[][];
  negacao: boolean;
  outra: boolean;
  fim: boolean;
  fimPausa: boolean;
};

function compilar(lista: ApoioTermos): DetectorApoio {
  const vocab = new Set<string>();
  const parse = criarParser(lista.classes, vocab);
  const em = (onde: string, f: () => void): void => {
    try {
      f();
    } catch (e) {
      throw new Error(`${onde}: ${(e as Error).message}`);
    }
  };
  Object.keys(lista.classes).forEach((c) =>
    em(`classes.${c}`, () => parse(`{${c}}`)),
  );

  const palavrasUnicas = (xs: string[]): Set<string> =>
    new Set(xs.flatMap(palavrasDe));
  const frasesDe = (xs: string[]): string[][] =>
    xs.map(palavrasDe).filter((f) => f.length > 0);
  [
    lista.recheio,
    lista.fechos,
    lista.pausas,
    lista.outra_pessoa_palavras,
    lista.palavras_longas,
    ...Object.values(lista.contextos_compartilhados),
  ].forEach((xs) => xs.flatMap(palavrasDe).forEach((w) => vocab.add(w)));

  const neg = palavrasUnicas(lista.classes.NEG ?? []);
  const outra = palavrasUnicas(lista.outra_pessoa_palavras);
  const pausas = palavrasUnicas(
    lista.pausas.filter((p) => palavrasDe(p)[0] !== 'virgula'),
  );
  const ehPausa = (w: string): boolean => w === VIRGULA || pausas.has(w);
  const fechos = frasesDe(lista.fechos);
  const longas = lista.palavras_longas.flatMap((p) => palavrasDe(p));
  const abreviacoes = new Map<string, string[]>();
  for (const [k, v] of Object.entries(lista.abreviacoes))
    abreviacoes.set(palavrasDe(k).join(''), palavrasDe(v));

  const alcanceGlobal = criarRecheio(lista.recheio);
  const memoGlobal = new Map<No, M>();
  const padrao = (
    src: string,
    onde: string,
    modeloRecheio: Alcance | null,
    memo: Map<No, M>,
  ): Padrao => {
    let r: Padrao | undefined;
    em(onde, () => {
      const no = parse(src);
      r = {
        m: compilarNo(no, modeloRecheio ?? alcanceGlobal, memo),
        ini: inicio(no),
      };
    });
    return r as Padrao;
  };

  const modelos: ModeloC[] = lista.modelos.map((md, im) => {
    const onde = `modelos[${im}]`;
    const alcance = md.recheio ? criarRecheio(md.recheio) : null;
    const memo = alcance ? new Map<No, M>() : memoGlobal;
    const excecoes = md.excecoes.flatMap((e, ie) =>
      (lista.excecoes_compartilhadas[e] ?? [e]).map((src) =>
        padrao(src, `${onde}.excecoes[${ie}]`, alcance, memo),
      ),
    );
    const contexto = md.contexto.flatMap((c) =>
      frasesDe(lista.contextos_compartilhados[c] ?? [c]),
    );
    return {
      id: md.id,
      ativo: md.ativo,
      padroes: md.padroes.map((src, ip) =>
        padrao(src, `${onde}.padroes[${ip}]`, alcance, memo),
      ),
      excecoes,
      contexto,
      negacao: md.negacao_cancela,
      outra: md.outra_pessoa,
      fim: md.so_no_fim,
      fimPausa: md.fim_aceita_pausa,
    };
  });

  const porTamanho = new Map<number, string[]>();
  vocab.forEach((w) => {
    const l = porTamanho.get(w.length) ?? [];
    l.push(w);
    porTamanho.set(w.length, l);
  });

  const asterisco = (w: string): string => {
    const r = (porTamanho.get(w.length) ?? []).filter((c) =>
      [...w].every((x, i) => x === '*' || x === c[i]),
    );
    return r.length === 1 ? (r[0] as string) : w.replace(/\*/g, '');
  };

  const palavra = (bruto: string): string[] => {
    const w = junta(
      /[a-z]/.test(bruto)
        ? bruto.replace(/[0-9@$]/g, (c) => SIMBOLOS[c] ?? c)
        : bruto.replace(/[^0-9]/g, ''),
    );
    if (w === '') return [];
    const abr = abreviacoes.get(w);
    if (abr) return abr;
    if (w.includes('*')) {
      const r = asterisco(w);
      return r === '' ? [] : [r];
    }
    if (w.length >= 7 && !vocab.has(w))
      return [longas.find((l) => aUmaLetra(w, l)) ?? w];
    return [w];
  };

  /** Frases do texto, cada uma como lista de palavras e vírgulas. */
  const preparar = (texto: string): string[][] =>
    semAcento(texto)
      .replace(
        /(^|[^a-z0-9])([a-z](?: [a-z]){3,})(?![a-z0-9])/g,
        (_m, a: string, l: string) => a + l.replace(/ /g, ''),
      )
      .split(/[.!?;:\n\r…]+/)
      .map((f) =>
        (f.match(/[a-z0-9@$*]+|,/g) ?? []).flatMap((w) =>
          w === VIRGULA ? [w] : palavra(w),
        ),
      )
      .filter((t) => t.some((w) => w !== VIRGULA));

  const antes = (
    t: string[],
    s: number,
    n: number,
    ps: Set<string>,
  ): boolean => {
    for (let d = 1; d <= n; d++) {
      const w = t[s - d];
      if (w === undefined || ehPausa(w)) return false;
      if (ps.has(w)) return true;
    }
    return false;
  };

  const noFim = (t: string[], e: number, m: ModeloC): boolean => {
    const vistos = [e];
    for (let x = 0; x < vistos.length; x++) {
      const p = vistos[x] as number;
      const w = t[p];
      if (w === undefined || (m.fimPausa && ehPausa(w))) return true;
      for (const f of fechos)
        if (f.every((y, d) => t[p + d] === y) && !vistos.includes(p + f.length))
          vistos.push(p + f.length);
    }
    return false;
  };

  const achou = (m: ModeloC, t: string[]): boolean => {
    if (m.contexto.some((c) => contem(t, c))) return false;
    let excecoes: [number, number][] | undefined;
    for (const p of m.padroes)
      for (const [s, e] of acha(p, t)) {
        excecoes ??= m.excecoes.flatMap((x) => acha(x, t));
        if (excecoes.some(([a, b]) => a < e && b > s)) continue;
        if (m.negacao && antes(t, s, 2, neg)) continue;
        if (m.outra && antes(t, s, 3, outra)) continue;
        if (m.fim && !noFim(t, e, m)) continue;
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
    for (const m of modelos) {
      if (!m.ativo && !inativos) continue;
      if (frases.some((t) => achou(m, t))) {
        ids.push(m.id);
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

const ehObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const texto = (v: unknown): v is string =>
  typeof v === 'string' && v.trim() !== '';
const listaDe = (v: unknown): v is string[] =>
  Array.isArray(v) && v.length > 0 && v.every(texto);

/** Lista os problemas da lista (caminhos, nunca frases). Vazia = válida. */
export function errosDoApoioTermos(c: unknown): string[] {
  const erros: string[] = [];
  const ok = (cond: boolean, msg: string): void => {
    if (!cond) erros.push(msg);
  };
  if (!ehObjeto(c)) return ['apoio-termos: não é objeto'];
  const chaves = (
    o: Record<string, unknown>,
    esperadas: string[],
    onde: string,
  ) => {
    const k = Object.keys(o);
    ok(
      k.length === esperadas.length && esperadas.every((x) => k.includes(x)),
      `${onde}: chaves esperadas ${esperadas.join(', ')}`,
    );
  };
  chaves(
    c,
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
  ok(
    typeof c.versao === 'string' && /^\d+\.\d+\.\d+$/.test(c.versao),
    'versao: esperado x.y.z',
  );
  ok(
    c.revisao_profissional === null || texto(c.revisao_profissional),
    'revisao_profissional: null ou texto',
  );
  for (const k of [
    'classes',
    'excecoes_compartilhadas',
    'contextos_compartilhados',
  ]) {
    const o = c[k];
    if (!ehObjeto(o)) erros.push(`${k}: não é objeto`);
    else
      for (const [nome, v] of Object.entries(o))
        ok(listaDe(v), `${k}.${nome}: lista de textos não vazia`);
  }
  if (!ehObjeto(c.abreviacoes)) erros.push('abreviacoes: não é objeto');
  else
    for (const [k, v] of Object.entries(c.abreviacoes))
      ok(texto(k) && texto(v), `abreviacoes.${k}: texto`);
  for (const k of [
    'palavras_longas',
    'recheio',
    'fechos',
    'pausas',
    'outra_pessoa_palavras',
  ])
    ok(listaDe(c[k]), `${k}: lista de textos não vazia`);

  const ms = Array.isArray(c.modelos) ? c.modelos : [];
  ok(ms.length > 0, 'modelos: lista vazia');
  const ids = new Set<string>();
  ms.forEach((m, i) => {
    const onde = `modelos[${i}]`;
    if (!ehObjeto(m)) return void erros.push(`${onde}: não é objeto`);
    chaves(
      m,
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
    ok(
      typeof m.id === 'string' &&
        /^[A-Z]{3}\.\d{2}$/.test(m.id) &&
        !ids.has(m.id),
      `${onde}.id: inválido ou repetido`,
    );
    ids.add(String(m.id));
    ok(
      typeof m.categoria === 'string' &&
        CATEGORIAS.includes(m.categoria) &&
        String(m.id).startsWith(`${m.categoria}.`),
      `${onde}.categoria: inválida ou diferente do id`,
    );
    for (const k of [
      'ativo',
      'negacao_cancela',
      'outra_pessoa',
      'so_no_fim',
      'fim_aceita_pausa',
    ])
      ok(typeof m[k] === 'boolean', `${onde}.${k}: booleano`);
    ok(listaDe(m.padroes), `${onde}.padroes: lista de textos não vazia`);
    for (const k of ['excecoes', 'contexto']) {
      const v = m[k];
      ok(
        Array.isArray(v) && (v as unknown[]).every(texto),
        `${onde}.${k}: lista de textos`,
      );
      const chave =
        k === 'excecoes'
          ? 'excecoes_compartilhadas'
          : 'contextos_compartilhados';
      const conjuntos = ehObjeto(c[chave]) ? c[chave] : {};
      if (Array.isArray(v))
        for (const x of v)
          ok(
            typeof x !== 'string' ||
              !/^[CE]-[A-Z-]+$/.test(x) ||
              x in conjuntos,
            `${onde}.${k}: conjunto compartilhado inexistente`,
          );
    }
    ok(
      m.recheio === null || listaDe(m.recheio),
      `${onde}.recheio: null ou lista de textos`,
    );
    ok(listaDe(m.avisa), `${onde}.avisa: precisa de ao menos um exemplo`);
    ok(
      listaDe(m.nao_avisa),
      `${onde}.nao_avisa: precisa de ao menos um exemplo`,
    );
  });
  if (erros.length === 0) {
    try {
      compilar(c as ApoioTermos);
    } catch (e) {
      erros.push((e as Error).message);
    }
  }
  return erros;
}

export function validarApoioTermos(c: unknown): ApoioTermos {
  const erros = errosDoApoioTermos(c);
  if (erros.length > 0)
    throw new Error(`Lista de apoio inválida: ${erros.join('; ')}`);
  return c as ApoioTermos;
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
