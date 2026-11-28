import { CATALOGO, VERSAO_CATALOGO } from './catalogo';
import { lerDia, type TipoRegistro } from './escolhas-e-retornos';

export const FORMATO_ARQUIVO = 'livre-arbitrio-diario';
export const VERSAO_FORMATO = 1;

export type StatusIa =
  'pendente' | 'ok' | 'sem_texto' | 'sem_consentimento' | 'falhou';

/** Linha de `registro` (Arquitetura, "Modelo de dados no aparelho"). */
export type RegistroExportado = {
  id: string;
  criado_em: string;
  dia_local: string;
  tipo: TipoRegistro;
  texto?: string | null;
  escolha_id?: string | null;
  prazo_retorno?: string | null;
  data_retorno?: string | null;
  continuacao_de?: string | null;
  nota_emocoes?: number | null;
  nivel_ia?: number | null;
  nota_ia?: number | null;
  peso_final?: number | null;
  descricao_ia?: string | null;
  status_ia?: StatusIa | null;
  alerta_apoio?: boolean | null;
  versao_catalogo?: number | null;
  versao_prompt?: string | number | null;
};
export type RegistroPilarExportado = {
  registro_id: string;
  pilar: string;
  parte: string;
};
export type RegistroEmocaoExportado = {
  registro_id: string;
  emocao: string;
  intensidade?: string | null;
};
export type AnaliseExportada = {
  id: string;
  tipo: 'dia' | 'resumo' | 'padroes';
  periodo_inicio: string;
  periodo_fim: string;
  texto: string;
  registros_considerados: string[];
  criado_em: string;
};
export type ConsentimentoExportado = {
  tipo: 'ia' | 'notificacoes';
  versao_texto: string;
  aceito: boolean;
  data: string;
};
export type PreferenciaExportada = { chave: string; valor: unknown };

export type DadosDoDiario = {
  registros: RegistroExportado[];
  registro_pilares: RegistroPilarExportado[];
  registro_emocoes: RegistroEmocaoExportado[];
  analises: AnaliseExportada[];
  consentimentos: ConsentimentoExportado[];
  preferencias: PreferenciaExportada[];
};

export type ArquivoExportado = {
  formato: typeof FORMATO_ARQUIVO;
  versao_formato: number;
  versao_catalogo: number;
  exportado_em: string;
  dados: DadosDoDiario;
};

/** Monta o arquivo de exportação. `exportadoEm` entra por parâmetro (sem relógio). */
export function montarArquivo(
  dados: DadosDoDiario,
  exportadoEm: string,
): ArquivoExportado {
  return {
    formato: FORMATO_ARQUIVO,
    versao_formato: VERSAO_FORMATO,
    versao_catalogo: VERSAO_CATALOGO,
    exportado_em: exportadoEm,
    dados,
  };
}

export type ResultadoValidacao =
  | { valido: true; arquivo: ArquivoExportado }
  | { valido: false; erros: string[] };

type Objeto = Record<string, unknown>;
type Regra = (v: unknown) => boolean;

const ehObjeto = (v: unknown): v is Objeto =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const texto: Regra = (v) => typeof v === 'string';
const idValido: Regra = (v) => typeof v === 'string' && v.trim() !== '';
const numero: Regra = (v) => typeof v === 'number' && Number.isFinite(v);
const booleano: Regra = (v) => typeof v === 'boolean';
const opcional =
  (r: Regra): Regra =>
  (v) =>
    v === undefined || v === null || r(v);
const em =
  (...ops: string[]): Regra =>
  (v) =>
    typeof v === 'string' && ops.includes(v);

/** Confere uma tabela. Erros só com o caminho do campo, nunca o valor. */
function checarLinhas(
  valor: unknown,
  onde: string,
  campos: Record<string, Regra>,
  erros: string[],
): Objeto[] {
  if (!Array.isArray(valor)) {
    erros.push(`${onde}: esperado lista`);
    return [];
  }
  const linhas: Objeto[] = [];
  valor.forEach((l, i) => {
    const o = `${onde}[${i}]`;
    if (!ehObjeto(l)) return void erros.push(`${o}: não é objeto`);
    for (const k of Object.keys(l))
      if (!(k in campos)) erros.push(`${o}: campo não permitido`);
    for (const [k, regra] of Object.entries(campos))
      if (!regra(l[k])) erros.push(`${o}.${k}: inválido`);
    linhas.push(l);
  });
  return linhas;
}

function idsUnicos(
  linhas: Objeto[],
  onde: string,
  erros: string[],
): Set<string> {
  const ids = new Set<string>();
  for (const l of linhas) {
    const id = String(l.id);
    if (ids.has(id)) erros.push(`${onde}: id repetido`);
    ids.add(id);
  }
  return ids;
}

const CAMPOS_REGISTRO: Record<string, Regra> = {
  id: idValido,
  criado_em: idValido,
  dia_local: texto,
  tipo: em('vivencia', 'escolha', 'retorno'),
  texto: opcional(texto),
  escolha_id: opcional(idValido),
  prazo_retorno: opcional(texto),
  data_retorno: opcional(texto),
  continuacao_de: opcional(idValido),
  nota_emocoes: opcional(numero),
  nivel_ia: opcional(numero),
  nota_ia: opcional(numero),
  peso_final: opcional(numero),
  descricao_ia: opcional(texto),
  status_ia: opcional(
    em('pendente', 'ok', 'sem_texto', 'sem_consentimento', 'falhou'),
  ),
  alerta_apoio: opcional(booleano),
  versao_catalogo: opcional((v) => Number.isInteger(v)),
  versao_prompt: opcional((v) => texto(v) || numero(v)),
};

const CHAVES_DO_ARQUIVO = [
  'formato',
  'versao_formato',
  'versao_catalogo',
  'exportado_em',
  'dados',
];
const TABELAS = [
  'registros',
  'registro_pilares',
  'registro_emocoes',
  'analises',
  'consentimentos',
  'preferencias',
];

/**
 * Valida a forma do arquivo (chaves, tipos, ids). Arquivo inválido é recusado
 * inteiro. O conteúdo dos registros (catálogo, dia_local, retorno) é conferido
 * item a item em `planejarImportacao`, que recusa só o registro.
 */
export function validarArquivo(valor: unknown): ResultadoValidacao {
  const erros: string[] = [];
  if (!ehObjeto(valor))
    return { valido: false, erros: ['arquivo: não é objeto'] };
  for (const k of Object.keys(valor))
    if (!CHAVES_DO_ARQUIVO.includes(k))
      erros.push('arquivo: campo não permitido');
  if (valor.formato !== FORMATO_ARQUIVO) erros.push('formato: inválido');
  if (valor.versao_formato !== VERSAO_FORMATO)
    erros.push('versao_formato: versão desconhecida');
  if (
    !Number.isInteger(valor.versao_catalogo) ||
    Number(valor.versao_catalogo) < 1
  )
    erros.push('versao_catalogo: inválido');
  if (!idValido(valor.exportado_em)) erros.push('exportado_em: inválido');
  const dados = valor.dados;
  if (!ehObjeto(dados)) {
    erros.push('dados: não é objeto');
    return { valido: false, erros };
  }
  for (const k of Object.keys(dados))
    if (!TABELAS.includes(k)) erros.push('dados: campo não permitido');

  const registros = checarLinhas(
    dados.registros,
    'dados.registros',
    CAMPOS_REGISTRO,
    erros,
  );
  const idsRegistros = idsUnicos(registros, 'dados.registros', erros);
  for (const r of registros)
    if (r.tipo === 'retorno' && !idValido(r.escolha_id))
      erros.push('dados.registros: retorno sem escolha_id');

  const pilares = checarLinhas(
    dados.registro_pilares,
    'dados.registro_pilares',
    { registro_id: idValido, pilar: texto, parte: texto },
    erros,
  );
  const emocoes = checarLinhas(
    dados.registro_emocoes,
    'dados.registro_emocoes',
    { registro_id: idValido, emocao: texto, intensidade: opcional(texto) },
    erros,
  );
  for (const l of [...pilares, ...emocoes])
    if (!idsRegistros.has(String(l.registro_id)))
      erros.push('dados: pilar ou emoção sem registro no arquivo');

  const analises = checarLinhas(
    dados.analises,
    'dados.analises',
    {
      id: idValido,
      tipo: em('dia', 'resumo', 'padroes'),
      periodo_inicio: texto,
      periodo_fim: texto,
      texto,
      registros_considerados: (v) => Array.isArray(v) && v.every(idValido),
      criado_em: idValido,
    },
    erros,
  );
  idsUnicos(analises, 'dados.analises', erros);
  checarLinhas(
    dados.consentimentos,
    'dados.consentimentos',
    {
      tipo: em('ia', 'notificacoes'),
      versao_texto: texto,
      aceito: booleano,
      data: idValido,
    },
    erros,
  );
  checarLinhas(
    dados.preferencias,
    'dados.preferencias',
    { chave: idValido, valor: () => true },
    erros,
  );

  return erros.length > 0
    ? { valido: false, erros }
    : { valido: true, arquivo: valor as unknown as ArquivoExportado };
}

export type PlanoDeImportacao = {
  registros: RegistroExportado[];
  registro_pilares: RegistroPilarExportado[];
  registro_emocoes: RegistroEmocaoExportado[];
  analises: AnaliseExportada[];
  contagem: { entraram: number; ja_existiam: number; recusados: number };
};

export type IdsGuardados = {
  registros: Iterable<string>;
  analises: Iterable<string>;
};

function diaValido(dia: string): boolean {
  try {
    lerDia(dia);
    return true;
  } catch {
    return false;
  }
}

/** Conteúdo do registro cabe no catálogo atual e no calendário. */
function conteudoValido(
  r: RegistroExportado,
  pilares: RegistroPilarExportado[],
  emocoes: RegistroEmocaoExportado[],
): boolean {
  if (!diaValido(r.dia_local)) return false;
  const pilaresOk = pilares.every((p) =>
    CATALOGO.pilares.some(
      (c) =>
        c.codigo === p.pilar && c.partes.some((pt) => pt.codigo === p.parte),
    ),
  );
  const emocoesOk = emocoes.every(
    (e) =>
      CATALOGO.emocoes.some((c) => c.codigo === e.emocao) &&
      (e.intensidade == null ||
        CATALOGO.intensidades.some((i) => i.codigo === e.intensidade)),
  );
  return pilaresOk && emocoesOk;
}

/**
 * Decide o que entra. Só acrescenta ids novos; registro com id guardado nunca
 * muda e conta como "já existia". Pilares e emoções entram com o registro ou
 * não entram. Contam registros e análises.
 */
export function planejarImportacao(
  arquivo: ArquivoExportado,
  guardados: IdsGuardados,
): PlanoDeImportacao {
  const { dados } = arquivo;
  const idsRegistros = new Set(guardados.registros);
  const idsAnalises = new Set(guardados.analises);
  const plano: PlanoDeImportacao = {
    registros: [],
    registro_pilares: [],
    registro_emocoes: [],
    analises: [],
    contagem: { entraram: 0, ja_existiam: 0, recusados: 0 },
  };
  const { contagem } = plano;

  const doRegistro = <T extends { registro_id: string }>(
    linhas: T[],
    id: string,
  ): T[] => linhas.filter((l) => l.registro_id === id);

  const novos = dados.registros.filter((r) => !idsRegistros.has(r.id));
  contagem.ja_existiam += dados.registros.length - novos.length;
  const conteudoOk = new Set(
    novos
      .filter((r) =>
        conteudoValido(
          r,
          doRegistro(dados.registro_pilares, r.id),
          doRegistro(dados.registro_emocoes, r.id),
        ),
      )
      .map((r) => r.id),
  );
  const noArquivo = new Map(dados.registros.map((r) => [r.id, r]));
  for (const r of novos) {
    const escolha = r.escolha_id ?? '';
    const retornoOk =
      r.tipo !== 'retorno' ||
      idsRegistros.has(escolha) ||
      (noArquivo.get(escolha)?.tipo === 'escolha' && conteudoOk.has(escolha));
    if (!conteudoOk.has(r.id) || !retornoOk) {
      contagem.recusados++;
      continue;
    }
    contagem.entraram++;
    plano.registros.push(r);
    plano.registro_pilares.push(...doRegistro(dados.registro_pilares, r.id));
    plano.registro_emocoes.push(...doRegistro(dados.registro_emocoes, r.id));
  }

  // Análises entram por id; `registros_considerados` pode citar ids apagados.
  for (const a of dados.analises) {
    if (idsAnalises.has(a.id)) contagem.ja_existiam++;
    else {
      contagem.entraram++;
      plano.analises.push(a);
    }
  }

  // Consentimentos e preferências: ficam fora do plano e das contagens por
  // enquanto. A regra de importação deles está com o Eli (issue #19).
  return plano;
}
