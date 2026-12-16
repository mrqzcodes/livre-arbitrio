import { CATALOGO, VERSAO_CATALOGO } from './catalogo';
import {
  lerDia,
  type MarcaDaEscolha,
  type TipoRegistro,
} from './escolhas-e-retornos';
import { dentroDoLimite } from './limite-de-texto';
import { copiaDoValor, erroDePreferencia } from './preferencias';

export const FORMATO_ARQUIVO = 'livre-arbitrio-diario';
export const VERSAO_FORMATO = 2;
/** Versões aceitas na importação: a 1 não traz as marcas do pedido de retorno. */
const VERSOES_ACEITAS: readonly number[] = [1, 2];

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
/**
 * Linha de `preferencia`. A chave vem da lista fechada de `preferencias.ts`.
 * Uma preferência nunca guarda conteúdo de registro.
 */
export type PreferenciaExportada = { chave: string; valor: unknown };

export type DadosDoDiario = {
  registros: RegistroExportado[];
  registro_pilares: RegistroPilarExportado[];
  registro_emocoes: RegistroEmocaoExportado[];
  analises: AnaliseExportada[];
  consentimentos: ConsentimentoExportado[];
  preferencias: PreferenciaExportada[];
  /** Marcas do pedido de retorno (versão 2); arquivos da versão 1 não trazem. */
  pedidos_retorno: MarcaDaEscolha[];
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
    // Decisão do Eli: `alerta_apoio` fica no aparelho e nunca sai no arquivo.
    dados: {
      ...dados,
      registros: dados.registros.map((registro) => {
        const semAlertaDeApoio = { ...registro };
        delete semAlertaDeApoio.alerta_apoio;
        return semAlertaDeApoio;
      }),
    },
  };
}

export type ResultadoValidacao =
  | { valido: true; arquivo: ArquivoExportado }
  | { valido: false; erros: string[] };

type Objeto = Record<string, unknown>;
type Regra = (valor: unknown) => boolean;

const ehObjeto = (valor: unknown): valor is Objeto =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const texto: Regra = (valor) => typeof valor === 'string';
const textoNaoVazio: Regra = (valor) =>
  typeof valor === 'string' && valor.trim() !== '';
// Formato do id que o app gera (UUID v7). Aceita UUID de qualquer versão, para
// não recusar diário legítimo; o id vai para o link do registro.
const FORMATO_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const idValido: Regra = (valor) =>
  typeof valor === 'string' && FORMATO_ID.test(valor);
const numero: Regra = (valor) =>
  typeof valor === 'number' && Number.isFinite(valor);
const booleano: Regra = (valor) => typeof valor === 'boolean';
const opcional =
  (regra: Regra): Regra =>
  (valor) =>
    valor === undefined || valor === null || regra(valor);
const umDe =
  (...valoresPermitidos: string[]): Regra =>
  (valor) =>
    typeof valor === 'string' && valoresPermitidos.includes(valor);

const MAX_ERROS = 50;

/** Lista de erros que ignora o que passa de `MAX_ERROS`: a memória não cresce com o arquivo. */
function criarListaDeErros(): string[] {
  const erros: string[] = [];
  erros.push = (...mensagens: string[]) => {
    for (const mensagem of mensagens)
      if (erros.length < MAX_ERROS) Array.prototype.push.call(erros, mensagem);
    return erros.length;
  };
  return erros;
}

const listaCheia = (erros: string[]): boolean => erros.length >= MAX_ERROS;

/** Lê só chave própria: `__proto__`, `constructor` etc. nunca vêm do protótipo. */
const ler = (objeto: Objeto, chave: string): unknown =>
  Object.hasOwn(objeto, chave) ? objeto[chave] : undefined;

/** Registra um erro por chave própria fora da lista (sem citar a chave). */
function chavesPermitidas(
  objeto: Objeto,
  permitidas: readonly string[],
  onde: string,
  erros: string[],
): void {
  for (const chave of Object.keys(objeto))
    if (!permitidas.includes(chave)) erros.push(`${onde}: campo não permitido`);
}

/**
 * Confere uma tabela e devolve cópias só com as chaves permitidas.
 * Erros só com o caminho do campo, nunca o valor.
 */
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
  for (const [posicao, linha] of valor.entries()) {
    // Lista cheia: o arquivo já é recusado e nenhuma mensagem nova entra.
    if (listaCheia(erros)) break;
    const ondeDaLinha = `${onde}[${posicao}]`;
    if (!ehObjeto(linha)) {
      erros.push(`${ondeDaLinha}: não é objeto`);
      continue;
    }
    chavesPermitidas(linha, Object.keys(campos), ondeDaLinha, erros);
    const copia: Objeto = {};
    for (const [campo, regra] of Object.entries(campos)) {
      const valorDoCampo = ler(linha, campo);
      if (!regra(valorDoCampo)) erros.push(`${ondeDaLinha}.${campo}: inválido`);
      if (valorDoCampo !== undefined) copia[campo] = valorDoCampo;
    }
    linhas.push(copia);
  }
  return linhas;
}

function idsUnicos(
  linhas: Objeto[],
  onde: string,
  erros: string[],
): Set<string> {
  const ids = new Set<string>();
  for (const linha of linhas) {
    const id = String(linha.id);
    if (ids.has(id)) erros.push(`${onde}: id repetido`);
    ids.add(id);
  }
  return ids;
}

const CAMPOS_REGISTRO: Record<string, Regra> = {
  id: idValido,
  criado_em: textoNaoVazio,
  dia_local: texto,
  tipo: umDe('vivencia', 'escolha', 'retorno'),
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
    umDe('pendente', 'ok', 'sem_texto', 'sem_consentimento', 'falhou'),
  ),
  alerta_apoio: opcional(booleano),
  versao_catalogo: opcional((valor) => Number.isInteger(valor)),
  versao_prompt: opcional((valor) => texto(valor) || numero(valor)),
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
  'pedidos_retorno',
];

/**
 * Valida a forma do arquivo (chaves, tipos, ids). Arquivo inválido é recusado
 * inteiro. O conteúdo dos registros (catálogo, dia_local, retorno) é conferido
 * item a item em `planejarImportacao`, que recusa só o registro.
 */
export function validarArquivo(valor: unknown): ResultadoValidacao {
  const erros = criarListaDeErros();
  const recusa = (): ResultadoValidacao => ({
    valido: false,
    erros: [...erros],
  });
  if (!ehObjeto(valor))
    return { valido: false, erros: ['arquivo: não é objeto'] };
  chavesPermitidas(valor, CHAVES_DO_ARQUIVO, 'arquivo', erros);
  const versaoCatalogo = ler(valor, 'versao_catalogo');
  const exportadoEm = ler(valor, 'exportado_em');
  if (ler(valor, 'formato') !== FORMATO_ARQUIVO)
    erros.push('formato: inválido');
  if (!VERSOES_ACEITAS.includes(ler(valor, 'versao_formato') as number))
    erros.push('versao_formato: versão desconhecida');
  if (!Number.isInteger(versaoCatalogo) || Number(versaoCatalogo) < 1)
    erros.push('versao_catalogo: inválido');
  if (!textoNaoVazio(exportadoEm)) erros.push('exportado_em: inválido');
  const dados = ler(valor, 'dados');
  if (!ehObjeto(dados)) {
    erros.push('dados: não é objeto');
    return recusa();
  }
  chavesPermitidas(dados, TABELAS, 'dados', erros);

  const registros = checarLinhas(
    ler(dados, 'registros'),
    'dados.registros',
    CAMPOS_REGISTRO,
    erros,
  );
  if (listaCheia(erros)) return recusa();
  const idsRegistros = idsUnicos(registros, 'dados.registros', erros);
  if (listaCheia(erros)) return recusa();
  for (const registro of registros)
    if (registro.tipo === 'retorno' && !idValido(registro.escolha_id))
      erros.push('dados.registros: retorno sem escolha_id');

  const pilares = checarLinhas(
    ler(dados, 'registro_pilares'),
    'dados.registro_pilares',
    { registro_id: idValido, pilar: texto, parte: texto },
    erros,
  );
  if (listaCheia(erros)) return recusa();
  const emocoes = checarLinhas(
    ler(dados, 'registro_emocoes'),
    'dados.registro_emocoes',
    { registro_id: idValido, emocao: texto, intensidade: opcional(texto) },
    erros,
  );
  if (listaCheia(erros)) return recusa();
  for (const linha of [...pilares, ...emocoes])
    if (!idsRegistros.has(String(linha.registro_id)))
      erros.push('dados: pilar ou emoção sem registro no arquivo');
  if (listaCheia(erros)) return recusa();

  const analises = checarLinhas(
    ler(dados, 'analises'),
    'dados.analises',
    {
      id: idValido,
      tipo: umDe('dia', 'resumo', 'padroes'),
      periodo_inicio: texto,
      periodo_fim: texto,
      texto,
      registros_considerados: (ids) =>
        Array.isArray(ids) && ids.every(idValido),
      criado_em: textoNaoVazio,
    },
    erros,
  );
  idsUnicos(analises, 'dados.analises', erros);
  if (listaCheia(erros)) return recusa();
  // Decisão do Eli (#19): consentimentos do arquivo não são conferidos nem
  // importados. Podem faltar ou vir malformados sem invalidar o arquivo.
  // Preferência com chave fora da lista, valor fora do tipo ou linha malformada
  // é ignorada em silêncio, sem invalidar o arquivo (DA-04). Só a tabela fora
  // do formato de lista invalida.
  const brutas = ler(dados, 'preferencias');
  const preferencias: PreferenciaExportada[] = [];
  if (!Array.isArray(brutas)) erros.push('dados.preferencias: esperado lista');
  else
    for (const linhaBruta of brutas) {
      if (!ehObjeto(linhaBruta)) continue;
      const chave = ler(linhaBruta, 'chave');
      const valor = ler(linhaBruta, 'valor');
      if (erroDePreferencia(chave, valor) === undefined)
        preferencias.push({
          chave: chave as string,
          valor: copiaDoValor(valor),
        });
    }

  // Marca inválida é ignorada em silêncio (DA-06); só a tabela que não é lista
  // invalida. Sem a tabela (versão 1), não há marcas. Uma por escolha: a primeira.
  const marcasBrutas = ler(dados, 'pedidos_retorno');
  const pedidos_retorno: MarcaDaEscolha[] = [];
  const escolhasComMarca = new Set<string>();
  if (marcasBrutas != null && !Array.isArray(marcasBrutas))
    erros.push('dados.pedidos_retorno: esperado lista');
  else
    for (const linhaBruta of marcasBrutas ?? []) {
      if (!ehObjeto(linhaBruta)) continue;
      const [id, agoraNao, apagado] = [
        ler(linhaBruta, 'escolha_id'),
        ler(linhaBruta, 'agora_nao'),
        ler(linhaBruta, 'pedido_apagado'),
      ];
      if (
        typeof id === 'string' &&
        idValido(id) &&
        typeof agoraNao === 'boolean' &&
        typeof apagado === 'boolean' &&
        !escolhasComMarca.has(id)
      ) {
        escolhasComMarca.add(id);
        pedidos_retorno.push({
          escolha_id: id,
          agora_nao: agoraNao,
          pedido_apagado: apagado,
        });
      }
    }

  if (erros.length > 0) return recusa();
  // Cópias só com as chaves permitidas: nada do objeto recebido passa adiante.
  const arquivo = {
    formato: FORMATO_ARQUIVO,
    versao_formato: ler(valor, 'versao_formato'),
    versao_catalogo: versaoCatalogo,
    exportado_em: exportadoEm,
    dados: {
      registros,
      registro_pilares: pilares,
      registro_emocoes: emocoes,
      analises,
      // Sempre vazio: nenhum consentimento do arquivo chega a quem grava.
      consentimentos: [],
      preferencias,
      pedidos_retorno,
    },
  };
  return { valido: true, arquivo: arquivo as unknown as ArquivoExportado };
}

export type PlanoDeImportacao = {
  registros: RegistroExportado[];
  registro_pilares: RegistroPilarExportado[];
  registro_emocoes: RegistroEmocaoExportado[];
  analises: AnaliseExportada[];
  /** Só chaves que ainda não existem no aparelho. */
  preferencias: PreferenciaExportada[];
  /** Só marcas de escolha que entra neste plano, ainda sem marca. */
  pedidos_retorno: MarcaDaEscolha[];
  contagem: { entraram: number; ja_existiam: number; recusados: number };
};

export type IdsGuardados = {
  registros: Iterable<string>;
  analises: Iterable<string>;
  /** Ids dos registros guardados do tipo `escolha` (alvo válido de um retorno). */
  escolhas: Iterable<string>;
  /** Chaves de preferência já gravadas no aparelho. */
  preferencias: Iterable<string>;
  /** `escolha_id` dos retornos já guardados: a escolha deles não recebe outro. */
  retornados?: Iterable<string>;
  /** `escolha_id` das escolhas que já têm marca no aparelho. */
  marcas?: Iterable<string>;
};

const entre = (
  valor: number | null | undefined,
  minimo: number,
  maximo: number,
) => valor == null || (valor >= minimo && valor <= maximo);

function diaValido(dia: string): boolean {
  try {
    lerDia(dia);
    return true;
  } catch {
    return false;
  }
}

const INSTANTE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/;
const instanteValido = (valor: string): boolean =>
  INSTANTE.test(valor) &&
  diaValido(valor.slice(0, 10)) &&
  !Number.isNaN(Date.parse(valor));

/** Conteúdo do registro cabe no catálogo atual e no calendário. */
function conteudoValido(
  registro: RegistroExportado,
  pilares: RegistroPilarExportado[],
  emocoes: RegistroEmocaoExportado[],
): boolean {
  if (!diaValido(registro.dia_local)) return false;
  if (!instanteValido(registro.criado_em)) return false;
  // Prazo e data de retorno ruins derrubariam a lista da área (R-07b).
  if (registro.tipo === 'escolha' && registro.prazo_retorno == null)
    return false;
  if (
    registro.prazo_retorno != null &&
    !CATALOGO.prazos.some((prazo) => prazo.codigo === registro.prazo_retorno)
  )
    return false;
  if (registro.data_retorno != null && !diaValido(registro.data_retorno))
    return false;
  // Linha repetida bateria na chave composta e derrubaria a importação toda.
  if (
    new Set(pilares.map((pilar) => `${pilar.pilar}\u0000${pilar.parte}`))
      .size !== pilares.length ||
    new Set(emocoes.map((emocao) => emocao.emocao)).size !== emocoes.length
  )
    return false;
  // Texto acima do limite é recusado com o registro, nunca cortado.
  if (typeof registro.texto === 'string' && !dentroDoLimite(registro.texto))
    return false;
  if (
    !entre(registro.peso_final, 0, 100) ||
    !entre(registro.nota_emocoes, 0, 100) ||
    !entre(registro.nota_ia, 0, 100) ||
    !entre(registro.nivel_ia, 1, 5) ||
    (registro.nivel_ia != null && !Number.isInteger(registro.nivel_ia))
  )
    return false;
  const pilaresOk = pilares.every((pilar) =>
    CATALOGO.pilares.some(
      (pilarDoCatalogo) =>
        pilarDoCatalogo.codigo === pilar.pilar &&
        pilarDoCatalogo.partes.some(
          (parteDoCatalogo) => parteDoCatalogo.codigo === pilar.parte,
        ),
    ),
  );
  const emocoesOk = emocoes.every(
    (emocao) =>
      CATALOGO.emocoes.some(
        (emocaoDoCatalogo) => emocaoDoCatalogo.codigo === emocao.emocao,
      ) &&
      (emocao.intensidade == null ||
        CATALOGO.intensidades.some(
          (intensidadeDoCatalogo) =>
            intensidadeDoCatalogo.codigo === emocao.intensidade,
        )),
  );
  return pilaresOk && emocoesOk;
}

/**
 * Decide o que entra. Só acrescenta ids novos; registro com id guardado nunca
 * muda e conta como "já existia". Pilares e emoções entram com o registro ou
 * não entram. Contam só registros e análises.
 */
export function planejarImportacao(
  arquivo: ArquivoExportado,
  guardados: IdsGuardados,
  idsMarcadosDeApoio: ReadonlySet<string>,
): PlanoDeImportacao {
  const { dados } = arquivo;
  const idsRegistros = new Set(guardados.registros);
  const idsAnalises = new Set(guardados.analises);
  const idsEscolhas = new Set(guardados.escolhas);
  const plano: PlanoDeImportacao = {
    registros: [],
    registro_pilares: [],
    registro_emocoes: [],
    analises: [],
    preferencias: [],
    pedidos_retorno: [],
    contagem: { entraram: 0, ja_existiam: 0, recusados: 0 },
  };
  const { contagem } = plano;

  const porRegistro = <T extends { registro_id: string }>(
    linhas: T[],
  ): Map<string, T[]> => {
    const mapa = new Map<string, T[]>();
    for (const linha of linhas) {
      const lista = mapa.get(linha.registro_id);
      if (lista) lista.push(linha);
      else mapa.set(linha.registro_id, [linha]);
    }
    return mapa;
  };
  const pilares = porRegistro(dados.registro_pilares);
  const emocoes = porRegistro(dados.registro_emocoes);

  const novos = dados.registros.filter(
    (registro) => !idsRegistros.has(registro.id),
  );
  contagem.ja_existiam += dados.registros.length - novos.length;
  const conteudoOk = new Set(
    novos
      .filter((registro) =>
        conteudoValido(
          registro,
          pilares.get(registro.id) ?? [],
          emocoes.get(registro.id) ?? [],
        ),
      )
      .map((registro) => registro.id),
  );
  const noArquivo = new Map(
    dados.registros.map((registro) => [registro.id, registro]),
  );
  // Uma escolha, um retorno. Entre os do arquivo, vence o de `criado_em` mais
  // antigo (empate: menor id), qualquer que seja a ordem no arquivo.
  const retornados = new Set(guardados.retornados);
  // O instante do vencedor fica guardado: não é lido de novo a cada disputa.
  const vencedor = new Map<
    string,
    { registro: RegistroExportado; instante: number }
  >();
  for (const registro of novos) {
    const escolha = registro.escolha_id ?? '';
    const atual = vencedor.get(escolha);
    const instanteDoRegistro = Date.parse(registro.criado_em);
    if (
      registro.tipo === 'retorno' &&
      conteudoOk.has(registro.id) &&
      !retornados.has(escolha) &&
      (idsEscolhas.has(escolha) ||
        (noArquivo.get(escolha)?.tipo === 'escolha' &&
          conteudoOk.has(escolha))) &&
      (!atual ||
        instanteDoRegistro < atual.instante ||
        (instanteDoRegistro === atual.instante &&
          registro.id < atual.registro.id))
    )
      vencedor.set(escolha, { registro, instante: instanteDoRegistro });
  }
  for (const registro of novos) {
    const retornoOk =
      registro.tipo !== 'retorno' ||
      vencedor.get(registro.escolha_id ?? '')?.registro.id === registro.id;
    if (!conteudoOk.has(registro.id) || !retornoOk) {
      contagem.recusados++;
      continue;
    }
    contagem.entraram++;
    // Decisão do Eli: o aviso do arquivo é ignorado; quem chama analisa o texto de novo.
    plano.registros.push({
      ...registro,
      alerta_apoio: idsMarcadosDeApoio.has(registro.id),
    });
    plano.registro_pilares.push(...(pilares.get(registro.id) ?? []));
    plano.registro_emocoes.push(...(emocoes.get(registro.id) ?? []));
  }

  // Análises entram por id; `registros_considerados` pode citar ids apagados.
  for (const analise of dados.analises) {
    if (idsAnalises.has(analise.id)) contagem.ja_existiam++;
    else {
      contagem.entraram++;
      plano.analises.push(analise);
    }
  }

  // Regra do Eli (issue #19): consentimentos do arquivo nunca são importados,
  // são ignorados em silêncio e não entram em nenhuma contagem. Preferências
  // entram por chave, só se a chave não existe no aparelho; nunca substituem e
  // também não entram nas contagens.
  const chavesPreferencias = new Set(guardados.preferencias);
  for (const preferencia of dados.preferencias) {
    if (erroDePreferencia(preferencia.chave, preferencia.valor) !== undefined)
      continue;
    if (chavesPreferencias.has(preferencia.chave)) continue;
    chavesPreferencias.add(preferencia.chave);
    plano.preferencias.push(preferencia);
  }

  // Marcas não entram nas contagens. Entram só para escolha que entra agora
  // (a que já está no aparelho não muda) e sem marca; as outras somem em silêncio.
  const escolhasPossiveis = new Set<string>();
  for (const registro of plano.registros)
    if (registro.tipo === 'escolha') escolhasPossiveis.add(registro.id);
  const comMarca = new Set(guardados.marcas ?? []);
  for (const marca of dados.pedidos_retorno ?? []) {
    if (
      !escolhasPossiveis.has(marca.escolha_id) ||
      comMarca.has(marca.escolha_id)
    )
      continue;
    comMarca.add(marca.escolha_id);
    plano.pedidos_retorno.push(marca);
  }
  return plano;
}
