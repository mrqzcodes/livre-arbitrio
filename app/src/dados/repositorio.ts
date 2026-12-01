import type {
  EmocaoEscolhida,
  PilarEscolhido,
  TipoRegistro,
} from '../../../pacotes/dominio/src/escolhas-e-retornos';
import type {
  AnaliseExportada,
  ConsentimentoExportado,
  RegistroEmocaoExportado,
  RegistroExportado,
  RegistroPilarExportado,
  StatusIa,
} from '../../../pacotes/dominio/src/exportacao';

import type { ChaveDePreferencia } from '../../../pacotes/dominio/src/preferencias';

export type Registro = RegistroExportado;
export type Analise = AnaliseExportada;
export type Consentimento = ConsentimentoExportado;
/** Linha da tabela: cada resposta é uma linha nova, com id UUID v7. */
export type ConsentimentoGravado = Consentimento & { id: string };
export type { StatusIa, TipoRegistro };

/** Registro com os pilares e as emoções marcados, por código do catálogo. */
export type RegistroCompleto = {
  registro: Registro;
  pilares: RegistroPilarExportado[];
  emocoes: RegistroEmocaoExportado[];
};

/**
 * Tudo o que a pessoa escreve e marca. Gravado uma vez; o repositório
 * calcula id, criado_em, dia_local, data_retorno, nota_emocoes e peso_final.
 */
export type NovoRegistro = {
  tipo: TipoRegistro;
  /** Vazio ou ausente: o registro fica com status_ia = sem_texto. */
  texto?: string;
  pilares: PilarEscolhido[];
  emocoes: EmocaoEscolhida[];
  /** Obrigatório no retorno: id da escolha ligada. */
  escolha_id?: string;
  /** Obrigatório na escolha: código do prazo do catálogo. */
  prazo_retorno?: string;
  continuacao_de?: string;
};

/** Os únicos campos que podem ser preenchidos depois de gravado o registro. */
export type CamposCalculados = {
  nivel_ia?: number | null;
  nota_ia?: number | null;
  peso_final?: number | null;
  descricao_ia?: string | null;
  status_ia?: StatusIa;
  alerta_apoio?: boolean;
  versao_prompt?: string | number | null;
};

export type NovaAnalise = Omit<Analise, 'id' | 'criado_em'>;

/**
 * Contrato do banco do diário. A implementação Dexie (web) é uma delas;
 * expo-sqlite implementará o mesmo contrato nos apps.
 * Não existe operação para editar texto, pilares ou emoções.
 */
export interface RepositorioDoDiario {
  guardarRegistro(entrada: NovoRegistro): Promise<RegistroCompleto>;
  /** Só preenche campos calculados; devolve false se o registro não existe. */
  preencherCalculados(id: string, campos: CamposCalculados): Promise<boolean>;
  buscarRegistro(id: string): Promise<RegistroCompleto | undefined>;
  /** Do mais novo para o mais antigo. */
  listarRegistros(): Promise<RegistroCompleto[]>;
  /**
   * Apaga o registro com pilares e emoções. Numa escolha, apaga também o
   * retorno ligado a ela. Devolve os ids apagados; id inexistente: lista vazia.
   * Não mexe nas análises.
   */
  apagarRegistro(id: string): Promise<string[]>;
  /**
   * Apaga do aparelho, numa única transação, todos os registros (com pilares
   * e emoções), todas as análises e todos os consentimentos. As preferências
   * (como o tema) ficam. Tudo ou nada: se falhar, nada é apagado. Com o
   * diário vazio, não faz nada e não dá erro. Depois, nenhuma leitura devolve
   * registro, análise ou consentimento (`lerConsentimento` devolve undefined).
   */
  apagarDiario(): Promise<void>;

  guardarAnalise(entrada: NovaAnalise): Promise<Analise>;
  listarAnalises(): Promise<Analise[]>;

  /**
   * Só acrescenta uma linha por resposta; nada é sobrescrito nem apagado.
   * A única exceção é `apagarDiario`, que apaga todos os consentimentos.
   */
  registrarConsentimento(entrada: Consentimento): Promise<void>;
  /** Resposta vigente do tipo: a mais recente. */
  lerConsentimento(
    tipo: Consentimento['tipo'],
  ): Promise<ConsentimentoGravado | undefined>;

  /**
   * Grava (ou sobrescreve) uma preferência. Só aceita chave da lista fechada
   * do domínio e valor do tipo da chave; senão rejeita com erro que traz só o
   * motivo, nunca o valor. Uma preferência nunca guarda conteúdo de registro.
   */
  gravarPreferencia(chave: ChaveDePreferencia, valor: unknown): Promise<void>;
  lerPreferencia(chave: ChaveDePreferencia): Promise<unknown>;
}
