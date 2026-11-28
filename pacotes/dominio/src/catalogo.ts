import catalogoJson from '../../../compartilhado/catalogo.json';

export type Parte = { codigo: string; nome: string; ajuda: string };
export type Pilar = { codigo: string; nome: string; partes: Parte[] };
export type Emocao = {
  codigo: string;
  nome: string;
  grupo: 'leve' | 'pesada' | 'neutro';
};
export type Intensidade = { codigo: string; nome: string };
export type NivelRegua = {
  nivel: number;
  percentual_leve: number;
  nome: string;
  descricao: string;
};
export type Prazo = {
  codigo: string;
  unidade: 'dia' | 'mes';
  quantidade: number;
};
export type LimitesIa = {
  registros_com_ia_por_dia: number;
  analises_do_dia_por_dia: number;
  resumos_terapia_por_dia: number;
  padroes_por_semana: number;
  padroes_meses_olhados: number;
};

/** Número da versão do catálogo; o registro guarda este valor. */
export type VersaoCatalogo = number;

export type Catalogo = {
  versao: VersaoCatalogo;
  pilares: Pilar[];
  emocoes: Emocao[];
  intensidades: Intensidade[];
  regua: NivelRegua[];
  prazos: Prazo[];
  limites_ia: LimitesIa;
};

const ehObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const texto = (v: unknown): v is string =>
  typeof v === 'string' && v.trim() !== '';
const inteiro = (v: unknown, min: number): v is number =>
  Number.isInteger(v) && (v as number) >= min;
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Lista os problemas do catálogo (caminhos, nunca valores). Vazia = válido. */
export function errosDoCatalogo(c: unknown): string[] {
  const erros: string[] = [];
  const ok = (cond: boolean, msg: string): void => {
    if (!cond) erros.push(msg);
  };
  if (!ehObjeto(c)) return ['catalogo: não é objeto'];
  const codigos = new Set<string>();
  const unico = (cod: unknown, onde: string): void => {
    ok(
      texto(cod) && /^[a-z0-9_]+(\.[a-z0-9_]+)?$/.test(cod),
      `${onde}: código inválido`,
    );
    ok(!codigos.has(String(cod)), `${onde}: código repetido`);
    codigos.add(String(cod));
  };

  const chaves = (
    o: Record<string, unknown>,
    permitidas: string[],
    onde: string,
  ): void => {
    for (const k of Object.keys(o))
      ok(permitidas.includes(k), `${onde}: campo não permitido ${k}`);
  };
  chaves(
    c,
    [
      'versao',
      'pilares',
      'emocoes',
      'intensidades',
      'regua',
      'prazos',
      'limites_ia',
    ],
    'catalogo',
  );

  ok(inteiro(c.versao, 1), 'versao: inteiro >= 1');

  const pilares = lista(c.pilares);
  ok(pilares.length === 7, 'pilares: devem ser 7');
  pilares.forEach((p, i) => {
    const onde = `pilares[${i}]`;
    if (!ehObjeto(p)) return void erros.push(`${onde}: não é objeto`);
    chaves(p, ['codigo', 'nome', 'partes'], onde);
    unico(p.codigo, onde);
    ok(texto(p.nome), `${onde}.nome`);
    const partes = lista(p.partes);
    ok(partes.length === 3, `${onde}.partes: devem ser 3`);
    partes.forEach((pt, j) => {
      const o = `${onde}.partes[${j}]`;
      if (!ehObjeto(pt)) return void erros.push(`${o}: não é objeto`);
      chaves(pt, ['codigo', 'nome', 'ajuda'], o);
      unico(pt.codigo, o);
      ok(
        typeof pt.codigo === 'string' &&
          typeof p.codigo === 'string' &&
          pt.codigo.startsWith(`${p.codigo}.`),
        `${o}.codigo: deve começar com o código do pilar`,
      );
      ok(texto(pt.nome), `${o}.nome`);
      ok(texto(pt.ajuda), `${o}.ajuda`);
    });
  });

  const emocoes = lista(c.emocoes);
  ok(emocoes.length === 22, 'emocoes: devem ser 22');
  const grupos = { leve: 0, pesada: 0, neutro: 0 };
  emocoes.forEach((e, i) => {
    const onde = `emocoes[${i}]`;
    if (!ehObjeto(e)) return void erros.push(`${onde}: não é objeto`);
    chaves(e, ['codigo', 'nome', 'grupo'], onde);
    unico(e.codigo, onde);
    ok(texto(e.nome), `${onde}.nome`);
    if (e.grupo === 'leve' || e.grupo === 'pesada' || e.grupo === 'neutro')
      grupos[e.grupo]++;
    else erros.push(`${onde}.grupo: inválido`);
  });
  ok(
    grupos.leve === 10 && grupos.pesada === 11 && grupos.neutro === 1,
    'emocoes: 10 leves, 11 pesadas, 1 neutro',
  );

  const intensidades = lista(c.intensidades);
  ok(intensidades.length === 3, 'intensidades: devem ser 3');
  intensidades.forEach((x, i) => {
    const onde = `intensidades[${i}]`;
    if (!ehObjeto(x)) return void erros.push(`${onde}: não é objeto`);
    chaves(x, ['codigo', 'nome'], onde);
    unico(x.codigo, onde);
    ok(
      x.codigo === ['baixa', 'media', 'alta'][i],
      `${onde}.codigo: esperado ${['baixa', 'media', 'alta'][i]}`,
    );
    ok(texto(x.nome), `${onde}.nome`);
  });

  const regua = lista(c.regua);
  const nomes = new Set<string>();
  ok(regua.length === 5, 'regua: deve ter 5 níveis');
  regua.forEach((n, i) => {
    const onde = `regua[${i}]`;
    if (!ehObjeto(n)) return void erros.push(`${onde}: não é objeto`);
    chaves(n, ['nivel', 'percentual_leve', 'nome', 'descricao'], onde);
    ok(texto(n.nome) && !nomes.has(n.nome), `${onde}.nome: repetido`);
    nomes.add(String(n.nome));
    ok(n.nivel === i + 1, `${onde}.nivel: esperado ${i + 1}`);
    ok(
      n.percentual_leve === i * 25,
      `${onde}.percentual_leve: esperado ${i * 25}`,
    );
    ok(texto(n.nome), `${onde}.nome`);
    ok(texto(n.descricao), `${onde}.descricao`);
  });

  const prazos = lista(c.prazos);
  const codigosPrazo = new Set<string>();
  const PRAZOS = [
    ['7_dias', 'dia', 7],
    ['30_dias', 'dia', 30],
    ['3_meses', 'mes', 3],
  ];
  ok(prazos.length === 3, 'prazos: devem ser 3');
  prazos.forEach((p, i) => {
    const onde = `prazos[${i}]`;
    if (!ehObjeto(p)) return void erros.push(`${onde}: não é objeto`);
    chaves(p, ['codigo', 'unidade', 'quantidade'], onde);
    ok(
      texto(p.codigo) && !codigosPrazo.has(p.codigo),
      `${onde}.codigo: inválido ou repetido`,
    );
    codigosPrazo.add(String(p.codigo));
    const esperado = PRAZOS[i];
    ok(
      esperado !== undefined &&
        p.codigo === esperado[0] &&
        p.unidade === esperado[1] &&
        p.quantidade === esperado[2],
      `${onde}: esperado ${esperado?.join(' ')}`,
    );
  });

  const l = c.limites_ia;
  if (!ehObjeto(l)) erros.push('limites_ia: não é objeto');
  else {
    const ks = [
      'registros_com_ia_por_dia',
      'analises_do_dia_por_dia',
      'resumos_terapia_por_dia',
      'padroes_por_semana',
      'padroes_meses_olhados',
    ];
    chaves(l, ks, 'limites_ia');
    for (const k of ks) {
      ok(inteiro(l[k], 1), `limites_ia.${k}`);
    }
  }
  return erros;
}

export function validarCatalogo(c: unknown): Catalogo {
  const erros = errosDoCatalogo(c);
  if (erros.length > 0)
    throw new Error(`Catálogo inválido: ${erros.join('; ')}`);
  return c as Catalogo;
}

export const CATALOGO: Catalogo = validarCatalogo(catalogoJson);
export const VERSAO_CATALOGO: VersaoCatalogo = CATALOGO.versao;
