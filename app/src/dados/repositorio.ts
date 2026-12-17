import {
  type EmocaoEscolhida,
  type MarcaDaEscolha,
  type PilarEscolhido,
  type TipoRegistro,
  type AnaliseExportada,
  type ConsentimentoExportado,
  type RegistroEmocaoExportado,
  type RegistroExportado,
  type RegistroPilarExportado,
  type StatusIa,
  type ChaveDePreferencia,
  type ArquivoExportado,
  type DadosDoDiario,
} from '@livre-arbitrio/dominio';
/** O diário foi apagado depois de aberto o rascunho. A mensagem não traz conteúdo. */
export class DiarioApagadoErro extends Error {
  constructor() {
    super('diario_apagado');
    this.name = 'DiarioApagadoErro';
  }
}

export type Registro = RegistroExportado;
export type Analise = AnaliseExportada;
export type Consentimento = ConsentimentoExportado;
/** Linha da tabela: cada resposta é uma linha nova, com id UUID v7. */
export type ConsentimentoGravado = Consentimento & { id: string };
export type { MarcaDaEscolha, StatusIa, TipoRegistro };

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
  /**
   * Grava o registro. Um retorno exige escolha existente que aceite retorno
   * (`situacaoDaEscolha` e `podeReceberRetorno`): sem retorno já ligado e sem
   * pedido apagado; vale antes do prazo. Senão rejeita com erro que traz só o
   * motivo, nunca o conteúdo.
   */
  guardarRegistro(
    entrada: NovoRegistro,
    /**
     * Identificador do diário que a tela viu ao abrir o rascunho
     * (`lerIdentificadorDoDiario`). `undefined`: a tela não informou, sem
     * conferência. `null`: o diário nunca tinha sido apagado. Se o diário foi
     * apagado desde então, nada é gravado e rejeita com `DiarioApagadoErro`.
     */
    diarioEsperado?: string | null,
  ): Promise<RegistroCompleto>;
  /**
   * Identificador do diário: muda a cada `apagarDiario`. `null`: nunca foi
   * apagado. Não vai no arquivo exportado nem é aceito pela importação.
   */
  lerIdentificadorDoDiario(): Promise<string | null>;
  /** Só preenche campos calculados; devolve false se o registro não existe. */
  preencherCalculados(id: string, campos: CamposCalculados): Promise<boolean>;
  buscarRegistro(id: string): Promise<RegistroCompleto | undefined>;
  /** Do mais novo para o mais antigo. */
  listarRegistros(): Promise<RegistroCompleto[]>;
  /**
   * Apaga o registro com pilares e emoções. Numa escolha, apaga também o
   * retorno ligado a ela. Devolve os ids apagados; id inexistente: lista vazia.
   * Não mexe nas análises. Na mesma transação: apagar uma escolha apaga a
   * linha dela em `pedido_retorno`; apagar um retorno tira o `agora_nao` da
   * escolha. A continuação de um registro apagado fica guardada.
   */
  apagarRegistro(id: string): Promise<string[]>;
  /**
   * Apaga do aparelho, numa única transação, todos os registros (com pilares
   * e emoções), todas as análises todos os consentimentos e todas as marcas do
   * pedido de retorno, e as preferências `boas_vindas_vista` e
   * `pilares_visiveis`. As outras preferências ficam. Tudo ou nada: se falhar, nada é apagado. Com o
   * diário vazio, não faz nada e não dá erro. Depois, nenhuma leitura devolve
   * registro, análise ou consentimento (`lerConsentimento` devolve undefined).
   */
  apagarDiario(): Promise<void>;

  /**
   * Marca "Agora não" na escolha. Recusa id que não seja de escolha (erro só
   * com o motivo). A marca fica à parte: o registro não muda.
   */
  marcarAgoraNao(escolhaId: string): Promise<void>;
  /** Marca o pedido de retorno da escolha como apagado. Mesmas recusas. */
  apagarPedidoDeRetorno(escolhaId: string): Promise<void>;
  /** Marcas guardadas, para as funções da R-07b. */
  listarMarcas(): Promise<MarcaDaEscolha[]>;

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

  /**
   * PD-02: lê todas as tabelas numa transação só. Registros e análises por
   * `criado_em`; consentimentos por `id`, sem o `id`.
   */
  lerDadosDoDiario(): Promise<DadosDoDiario>;
  /** Monta o arquivo com os dados lidos. `exportadoEm` vem de fora. */
  exportarDiario(exportadoEm: string): Promise<ArquivoExportado>;
  /**
   * PD-03: recebe arquivo já validado por `validarArquivo`. Só acrescenta,
   * numa transação: nada que já existe muda; consentimentos nunca entram.
   * Se a gravação falhar, nada fica gravado; o erro não traz conteúdo.
   * Devolve a contagem do plano (entraram, ja_existiam, recusados).
   * `diarioEsperado`: identificador lido (`lerIdentificadorDoDiario`) quando a
   * pessoa escolheu o arquivo; mesmo sentido que em `guardarRegistro`. Se o
   * diário foi apagado desde então, nada é gravado e rejeita como qualquer
   * falha da importação.
   */
  importarArquivo(
    arquivo: ArquivoExportado,
    diarioEsperado?: string | null,
  ): Promise<{ entraram: number; ja_existiam: number; recusados: number }>;
}
