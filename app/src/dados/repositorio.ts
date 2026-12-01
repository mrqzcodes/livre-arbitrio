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

export type Registro = RegistroExportado;
export type Analise = AnaliseExportada;
export type Consentimento = ConsentimentoExportado;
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

  guardarAnalise(entrada: NovaAnalise): Promise<Analise>;
  listarAnalises(): Promise<Analise[]>;

  /** Guarda a resposta mais recente de cada tipo. */
  registrarConsentimento(entrada: Consentimento): Promise<void>;
  lerConsentimento(
    tipo: Consentimento['tipo'],
  ): Promise<Consentimento | undefined>;

  gravarPreferencia(chave: string, valor: unknown): Promise<void>;
  lerPreferencia(chave: string): Promise<unknown>;
}
