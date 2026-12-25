import Dexie, { liveQuery, type Table } from 'dexie';
import {
  CATALOGO,
  VERSAO_CATALOGO,
  type PreferenciaExportada,
  type RegistroEmocaoExportado,
  type RegistroPilarExportado,
  copiaDoValor,
  erroDePreferencia,
  type ChaveDePreferencia,
  dataDoRetorno,
  idsParaApagar,
  podeReceberRetorno,
  situacaoDaEscolha,
  type MarcaDaEscolha,
  dentroDoLimite,
  ordenarEmocoes,
  ordenarPilares,
  pesoFinal,
  marcaDeApoio,
  montarArquivo,
  planejarImportacao,
  type ArquivoExportado,
  type DadosDoDiario,
} from '@livre-arbitrio/dominio';
import { avisarDiarioApagado } from './aviso-entre-abas';
import { diaLocalDe } from './dia-local';
import { idsComMarcaDeApoio } from './marcas-de-apoio';
import { DiarioApagadoErro } from './repositorio';
import type {
  Analise,
  CamposCalculados,
  Consentimento,
  ConsentimentoGravado,
  NovaAnalise,
  NovoRegistro,
  Registro,
  RegistroCompleto,
  RepositorioDoDiario,
} from './repositorio';
import { uuidV7 } from './uuid-v7';

export const NOME_DO_BANCO = 'livre-arbitrio';
/** Chave fora da lista de preferências: nem o arquivo nem a API a alcançam. */
const CHAVE_DO_DIARIO = 'diario_id';

class Banco extends Dexie {
  registro!: Table<Registro, string>;
  registro_pilar!: Table<RegistroPilarExportado>;
  registro_emocao!: Table<RegistroEmocaoExportado>;
  analise!: Table<Analise, string>;
  consentimento!: Table<ConsentimentoGravado, string>;
  preferencia!: Table<PreferenciaExportada, string>;
  pedido_retorno!: Table<MarcaDaEscolha, string>;

  constructor(nome: string) {
    super(nome);
    // Migrações: nunca altere uma versão já publicada. Para mudar o esquema,
    // acrescente this.version(N + 1).stores({...}).upgrade(...).
    // Desde a F0-09c, uma aba com o código antigo e outra com o novo convivem
    // no mesmo banco: a próxima versão do esquema precisa tratar isso.
    this.version(1).stores({
      registro: 'id, criado_em, dia_local, tipo, escolha_id',
      registro_pilar: '[registro_id+pilar+parte], registro_id, pilar',
      registro_emocao: '[registro_id+emocao], registro_id',
      analise: 'id, tipo, criado_em',
      consentimento: 'id, tipo',
      preferencia: 'chave',
    });
    // DA-06: marcas do pedido de retorno, uma linha por escolha.
    this.version(2).stores({ pedido_retorno: 'escolha_id' });
    // DA-08: uma escolha tem no máximo um retorno, mesmo em gravação direta.
    this.use({
      stack: 'dbcore',
      name: 'retorno_unico',
      create: (nucleo) => ({
        ...nucleo,
        table: (nomeDaTabela) => {
          const tabela = nucleo.table(nomeDaTabela);
          if (nomeDaTabela !== 'registro') return tabela;
          return {
            ...tabela,
            mutate: (pedido) => {
              if (pedido.type !== 'add' && pedido.type !== 'put')
                return tabela.mutate(pedido);
              // Em runtime `trans` é a IDBTransaction do próprio pedido.
              const transacao = pedido.trans as unknown as IDBTransaction;
              return temRetornoRepetido(transacao, pedido.values).then(
                (repetido) => {
                  if (!repetido) return tabela.mutate(pedido);
                  // Desfaz a transação inteira; só o motivo, nunca texto ou id.
                  transacao.abort();
                  throw new Error('escolha já tem retorno');
                },
              );
            },
          };
        },
      }),
    });
  }
}

/**
 * Lê pelo índice `escolha_id` o estado atual da própria transação. Usa a
 * promessa do Dexie: com a nativa, o Dexie perde a transação corrente.
 */
function retornosDaEscolha(
  transacao: IDBTransaction,
  escolhaId: string,
): Dexie.Promise<Registro[]> {
  return new Dexie.Promise<Registro[]>((resolver, rejeitar) => {
    const leitura = transacao
      .objectStore('registro')
      .index('escolha_id')
      .getAll(IDBKeyRange.only(escolhaId));
    leitura.onsuccess = () =>
      resolver(
        (leitura.result as Registro[]).filter(
          (registro) => registro.tipo === 'retorno',
        ),
      );
    leitura.onerror = () => rejeitar(new Error('leitura de retornos falhou'));
  });
}

/**
 * Um retorno é repetido se outro retorno com `id` diferente tem a mesma
 * `escolha_id`, no banco ou no mesmo lote. Regravar um retorno que já existe
 * com a mesma `escolha_id` passa, mesmo com repetidos antigos.
 */
function temRetornoRepetido(
  transacao: IDBTransaction,
  valores: readonly Registro[],
): Dexie.Promise<boolean> {
  const idPorEscolha = new Map<string, string>();
  for (const valor of valores) {
    if (valor.tipo !== 'retorno') continue;
    const escolhaId = valor.escolha_id!;
    const idNoLote = idPorEscolha.get(escolhaId);
    if (idNoLote !== undefined && idNoLote !== valor.id)
      return Dexie.Promise.resolve(true);
    idPorEscolha.set(escolhaId, valor.id);
  }
  return Dexie.Promise.all(
    [...idPorEscolha].map(([escolhaId, id]) =>
      retornosDaEscolha(transacao, escolhaId).then(
        (noBanco) =>
          noBanco.length > 0 && !noBanco.some((registro) => registro.id === id),
      ),
    ),
  ).then((resultados) => resultados.some(Boolean));
}

const CHAVES_CALCULADAS = [
  'nivel_ia',
  'nota_ia',
  'peso_final',
  'descricao_ia',
  'status_ia',
  'alerta_apoio',
  'versao_prompt',
] as const satisfies readonly (keyof CamposCalculados)[];

/** Erros só com o motivo; nunca o texto, os pilares ou as emoções. */
function validar(novoRegistro: NovoRegistro): void {
  if (
    novoRegistro.tipo !== 'vivencia' &&
    novoRegistro.tipo !== 'escolha' &&
    novoRegistro.tipo !== 'retorno'
  )
    throw new Error('tipo invalido');
  if (novoRegistro.texto && !dentroDoLimite(novoRegistro.texto))
    throw new Error('texto acima do limite');
  if (novoRegistro.pilares.length === 0)
    throw new Error('pilares: lista vazia');
  const vistos = new Set<string>();
  for (const { pilar, parte } of novoRegistro.pilares) {
    const pilarDoCatalogo = CATALOGO.pilares.find(
      (pilarCandidato) => pilarCandidato.codigo === pilar,
    );
    if (
      !pilarDoCatalogo?.partes.some(
        (parteCandidata) => parteCandidata.codigo === parte,
      )
    )
      throw new Error('pilar ou parte fora do catalogo');
    if (vistos.has(`${pilar}\u0000${parte}`))
      throw new Error('pilares: item repetido');
    vistos.add(`${pilar}\u0000${parte}`);
  }
  if (novoRegistro.emocoes.length === 0)
    throw new Error('emocoes: lista vazia');
  const emocoesVistas = new Set<string>();
  for (const { emocao, intensidade } of novoRegistro.emocoes) {
    if (
      !CATALOGO.emocoes.some(
        (emocaoCandidata) => emocaoCandidata.codigo === emocao,
      )
    )
      throw new Error('emocao fora do catalogo');
    if (
      intensidade !== undefined &&
      !CATALOGO.intensidades.some(
        (intensidadeCandidata) => intensidadeCandidata.codigo === intensidade,
      )
    )
      throw new Error('intensidade invalida');
    if (emocoesVistas.has(emocao)) throw new Error('emocoes: item repetido');
    emocoesVistas.add(emocao);
  }
  if (novoRegistro.tipo === 'escolha' && !novoRegistro.prazo_retorno)
    throw new Error('escolha sem prazo_retorno');
  if (novoRegistro.tipo === 'retorno' && !novoRegistro.escolha_id)
    throw new Error('retorno sem escolha_id');
}

function agruparPorRegistro<Linha extends { registro_id: string }>(
  linhas: readonly Linha[],
): Map<string, Linha[]> {
  const porRegistro = new Map<string, Linha[]>();
  for (const linha of linhas) {
    const grupo = porRegistro.get(linha.registro_id);
    if (grupo) grupo.push(linha);
    else porRegistro.set(linha.registro_id, [linha]);
  }
  return porRegistro;
}

export class RepositorioDexie implements RepositorioDoDiario {
  private readonly banco: Banco;
  private readonly agora: () => Date;
  private readonly observadores = new Set<{
    ouvinte: (registros: RegistroCompleto[]) => void;
    aoFalhar?: (erro: unknown) => void;
  }>();
  private inscricao: { unsubscribe(): void } | undefined;
  private ultimaLeitura: RegistroCompleto[] | undefined;
  /** Já houve leitura: sem cópia, então, ela foi invalidada por uma gravação. */
  private jaLeu = false;
  private invalidarCopia: (() => void) | undefined;
  // Campo, não método: o teste de interface sem edição lista o protótipo.
  private readonly encerrarObservacao = (): void => {
    this.inscricao?.unsubscribe();
    this.inscricao = undefined;
    this.ultimaLeitura = undefined;
    this.jaLeu = false;
    this.observadores.clear();
    if (this.invalidarCopia)
      Dexie.on.storagemutated.unsubscribe(this.invalidarCopia);
    this.invalidarCopia = undefined;
  };

  /** `agora` entra por parâmetro para os testes controlarem o relógio. */
  constructor(nome = NOME_DO_BANCO, agora: () => Date = () => new Date()) {
    this.banco = new Banco(nome);
    this.agora = agora;
  }

  /**
   * Chama `ouvinte` com a lista de registros agora e a cada registro guardado
   * ou apagado. Devolve a função que cancela. Erros vão para `aoFalhar` (sem
   * conteúdo de registro).
   */
  observarRegistros(
    ouvinte: (registros: RegistroCompleto[]) => void,
    aoFalhar?: (erro: unknown) => void,
  ): () => void {
    const observador = { ouvinte, aoFalhar };
    this.observadores.add(observador);
    if (this.inscricao === undefined) {
      // Uma leitura só atende todos: lista, baterias e pedido de retorno
      // abrem juntos e liam o diário inteiro cada um.
      // Dispara antes da releitura, na própria aba e vindo de outras: a
      // cópia anterior a uma gravação nunca vai a quem se inscreve depois.
      this.invalidarCopia = () => {
        this.ultimaLeitura = undefined;
      };
      Dexie.on.storagemutated.subscribe(this.invalidarCopia);
      const falhar = (erro: unknown) => {
        const inscritosNaFalha = [...this.observadores];
        this.encerrarObservacao();
        for (const inscrito of inscritosNaFalha) inscrito.aoFalhar?.(erro);
      };
      try {
        const inscricao = liveQuery(() => this.listarRegistros()).subscribe({
          next: (registros) => {
            this.ultimaLeitura = registros;
            this.jaLeu = true;
            for (const inscrito of [...this.observadores]) {
              if (this.observadores.has(inscrito)) inscrito.ouvinte(registros);
            }
          },
          error: falhar,
        });
        // `error` pode disparar antes de `subscribe` devolver.
        if (this.observadores.size > 0) this.inscricao = inscricao;
        else inscricao.unsubscribe();
      } catch (erro) {
        falhar(erro);
      }
    } else {
      void Promise.resolve().then(async () => {
        if (!this.observadores.has(observador)) return;
        // Antes da primeira leitura, ela chega a todos: nada a fazer aqui.
        if (this.ultimaLeitura === undefined && !this.jaLeu) return;
        try {
          // Gravação em outra tabela apaga a cópia sem o `liveQuery` reler:
          // sem cópia, quem chega depois lê por conta própria.
          const registros =
            this.ultimaLeitura ?? (await this.listarRegistros());
          if (this.observadores.has(observador)) ouvinte(registros);
        } catch (erro) {
          if (this.observadores.has(observador)) aoFalhar?.(erro);
        }
      });
    }
    return () => {
      this.observadores.delete(observador);
      // Sem ninguém olhando, nada do diário fica em memória.
      if (this.observadores.size === 0) this.encerrarObservacao();
    };
  }

  fechar(): void {
    this.encerrarObservacao();
    this.banco.close();
  }

  async guardarRegistro(
    novoRegistro: NovoRegistro,
    diarioEsperado?: string | null,
  ): Promise<RegistroCompleto> {
    validar(novoRegistro);
    const peso = pesoFinal(
      novoRegistro.emocoes.map((emocaoMarcada) => ({
        codigo: emocaoMarcada.emocao,
        intensidade: emocaoMarcada.intensidade,
      })),
    );
    const agora = this.agora();
    const dia_local = diaLocalDe(agora);
    const texto = novoRegistro.texto ?? '';
    const registro: Registro = {
      id: uuidV7(agora.getTime()),
      criado_em: agora.toISOString(),
      dia_local,
      tipo: novoRegistro.tipo,
      texto,
      escolha_id: novoRegistro.escolha_id ?? null,
      prazo_retorno: novoRegistro.prazo_retorno ?? null,
      data_retorno:
        novoRegistro.tipo === 'escolha' && novoRegistro.prazo_retorno
          ? dataDoRetorno(dia_local, novoRegistro.prazo_retorno)
          : null,
      continuacao_de: novoRegistro.continuacao_de ?? null,
      nota_emocoes: peso.nota_emocoes,
      nivel_ia: null,
      nota_ia: null,
      peso_final: peso.peso_final,
      descricao_ia: null,
      status_ia: texto.trim() === '' ? 'sem_texto' : 'pendente',
      alerta_apoio: marcaDeApoio(texto),
      versao_catalogo: VERSAO_CATALOGO,
      versao_prompt: null,
    };
    const pilares = ordenarPilares(novoRegistro.pilares).map(
      (pilarMarcado) => ({
        registro_id: registro.id,
        pilar: pilarMarcado.pilar,
        parte: pilarMarcado.parte,
      }),
    );
    const emocoes = ordenarEmocoes(novoRegistro.emocoes).map(
      (emocaoMarcada) => ({
        registro_id: registro.id,
        emocao: emocaoMarcada.emocao,
        ...(emocaoMarcada.intensidade
          ? { intensidade: emocaoMarcada.intensidade }
          : {}),
      }),
    );
    const banco = this.banco;
    await banco.transaction(
      'rw',
      [
        banco.registro,
        banco.registro_pilar,
        banco.registro_emocao,
        banco.pedido_retorno,
        banco.preferencia,
      ],
      async () => {
        if (
          diarioEsperado !== undefined &&
          (await this.lerIdentificadorDoDiario()) !== diarioEsperado
        )
          throw new DiarioApagadoErro();
        if (novoRegistro.tipo === 'retorno')
          await this.conferirEscolha(novoRegistro.escolha_id!, registro);
        await banco.registro.add(registro);
        await banco.registro_pilar.bulkAdd(pilares);
        await banco.registro_emocao.bulkAdd(emocoes);
      },
    );
    return { registro, pilares, emocoes };
  }

  async lerIdentificadorDoDiario(): Promise<string | null> {
    const linha = await this.banco.preferencia.get(CHAVE_DO_DIARIO);
    return typeof linha?.valor === 'string' ? linha.valor : null;
  }

  async preencherCalculados(
    id: string,
    camposRecebidos: CamposCalculados,
  ): Promise<boolean> {
    // Copia só as chaves calculadas, mesmo que venha campo a mais em runtime.
    const campos: CamposCalculados = {};
    for (const campo of CHAVES_CALCULADAS)
      if (Object.hasOwn(camposRecebidos, campo))
        Object.assign(campos, { [campo]: camposRecebidos[campo] });
    return (await this.banco.registro.update(id, campos)) === 1;
  }

  async buscarRegistro(id: string): Promise<RegistroCompleto | undefined> {
    const registro = await this.banco.registro.get(id);
    return registro && this.completar(registro);
  }

  async listarRegistros(): Promise<RegistroCompleto[]> {
    const banco = this.banco;
    // Uma transação de leitura: três buscas de um mesmo momento do banco,
    // sem busca por registro.
    const [registros, pilares, emocoes] = await banco.transaction(
      'r',
      [banco.registro, banco.registro_pilar, banco.registro_emocao],
      () =>
        Promise.all([
          banco.registro.orderBy('criado_em').reverse().toArray(),
          banco.registro_pilar.toArray(),
          banco.registro_emocao.toArray(),
        ]),
    );
    const pilaresPorRegistro = agruparPorRegistro(pilares);
    const emocoesPorRegistro = agruparPorRegistro(emocoes);
    return registros.map((registro) => ({
      registro,
      pilares: ordenarPilares(pilaresPorRegistro.get(registro.id) ?? []),
      emocoes: ordenarEmocoes(emocoesPorRegistro.get(registro.id) ?? []),
    }));
  }

  async apagarRegistro(id: string): Promise<string[]> {
    const banco = this.banco;
    return banco.transaction(
      'rw',
      [
        banco.registro,
        banco.registro_pilar,
        banco.registro_emocao,
        banco.pedido_retorno,
      ],
      async () => {
        const registro = await banco.registro.get(id);
        if (!registro) return [];
        const retornos = await banco.registro
          .where('escolha_id')
          .equals(id)
          .toArray();
        const ids = idsParaApagar(registro, [registro, ...retornos]);
        await banco.registro_pilar.where('registro_id').anyOf(ids).delete();
        await banco.registro_emocao.where('registro_id').anyOf(ids).delete();
        await banco.registro.bulkDelete(ids);
        if (registro.tipo === 'escolha') await banco.pedido_retorno.delete(id);
        else if (registro.tipo === 'retorno' && registro.escolha_id) {
          const marca = await banco.pedido_retorno.get(registro.escolha_id);
          if (marca?.agora_nao)
            await this.gravarMarca({ ...marca, agora_nao: false });
        }
        return ids;
      },
    );
  }

  async apagarDiario(): Promise<void> {
    const banco = this.banco;
    await banco.transaction(
      'rw',
      [
        banco.registro,
        banco.registro_pilar,
        banco.registro_emocao,
        banco.analise,
        banco.consentimento,
        banco.pedido_retorno,
        banco.preferencia,
      ],
      async () => {
        await banco.registro_pilar.clear();
        await banco.registro_emocao.clear();
        await banco.registro.clear();
        await banco.analise.clear();
        await banco.consentimento.clear();
        await banco.pedido_retorno.clear();
        await banco.preferencia.bulkDelete([
          'boas_vindas_vista',
          'pilares_visiveis',
        ]);
        // Depois de apagar o resto: quem tinha rascunho aberto não grava mais.
        // Instante 0: só bits aleatórios, o aparelho não guarda quando apagou.
        await banco.preferencia.put({
          chave: CHAVE_DO_DIARIO,
          valor: uuidV7(0),
        });
      },
    );
    // Só depois da transação confirmada; se ela falhar, o await lança antes.
    avisarDiarioApagado();
  }

  /** Dentro de transação: a escolha existe e aceita retorno (R-07b). */
  private async conferirEscolha(
    escolhaId: string,
    retorno: Registro,
  ): Promise<void> {
    const banco = this.banco;
    const escolha = await banco.registro.get(escolhaId);
    if (escolha?.tipo !== 'escolha')
      throw new Error('escolha_id: não é de escolha');
    const retornos = await banco.registro
      .where('escolha_id')
      .equals(escolhaId)
      .toArray();
    const marcas = await banco.pedido_retorno.toArray();
    const situacao = situacaoDaEscolha(
      escolha,
      [escolha, ...retornos],
      marcas,
      retorno.dia_local,
    );
    if (!podeReceberRetorno(situacao))
      throw new Error('escolha não aceita retorno');
  }

  /** Linha só com `false` nos dois campos não guarda nada: some. */
  private async gravarMarca(marca: MarcaDaEscolha): Promise<void> {
    const tabelaDePedidos = this.banco.pedido_retorno;
    if (marca.agora_nao || marca.pedido_apagado)
      await tabelaDePedidos.put(marca);
    else await tabelaDePedidos.delete(marca.escolha_id);
  }

  private async mudarMarca(
    escolhaId: string,
    campo: 'agora_nao' | 'pedido_apagado',
  ): Promise<void> {
    const banco = this.banco;
    await banco.transaction(
      'rw',
      [banco.registro, banco.pedido_retorno],
      async () => {
        if ((await banco.registro.get(escolhaId))?.tipo !== 'escolha')
          throw new Error('escolha_id: não é de escolha');
        const marca = (await banco.pedido_retorno.get(escolhaId)) ?? {
          escolha_id: escolhaId,
          agora_nao: false,
          pedido_apagado: false,
        };
        await this.gravarMarca({ ...marca, [campo]: true });
      },
    );
  }

  marcarAgoraNao(escolhaId: string): Promise<void> {
    return this.mudarMarca(escolhaId, 'agora_nao');
  }

  apagarPedidoDeRetorno(escolhaId: string): Promise<void> {
    return this.mudarMarca(escolhaId, 'pedido_apagado');
  }

  listarMarcas(): Promise<MarcaDaEscolha[]> {
    return this.banco.pedido_retorno.toArray();
  }

  private async completar(registro: Registro): Promise<RegistroCompleto> {
    const [pilares, emocoes] = await Promise.all([
      this.banco.registro_pilar
        .where('registro_id')
        .equals(registro.id)
        .toArray(),
      this.banco.registro_emocao
        .where('registro_id')
        .equals(registro.id)
        .toArray(),
    ]);
    return {
      registro,
      pilares: ordenarPilares(pilares),
      emocoes: ordenarEmocoes(emocoes),
    };
  }

  async guardarAnalise(novaAnalise: NovaAnalise): Promise<Analise> {
    const agora = this.agora();
    const analise: Analise = {
      tipo: novaAnalise.tipo,
      periodo_inicio: novaAnalise.periodo_inicio,
      periodo_fim: novaAnalise.periodo_fim,
      texto: novaAnalise.texto,
      registros_considerados: [...novaAnalise.registros_considerados],
      id: uuidV7(agora.getTime()),
      criado_em: agora.toISOString(),
    };
    await this.banco.analise.add(analise);
    return analise;
  }

  listarAnalises(): Promise<Analise[]> {
    return this.banco.analise.orderBy('criado_em').reverse().toArray();
  }

  /** Só acrescenta: cada resposta é uma linha nova, nada é sobrescrito (exceto em `apagarDiario`). */
  async registrarConsentimento(consentimento: Consentimento): Promise<void> {
    const tabela = this.banco.consentimento;
    await this.banco.transaction('rw', tabela, async () => {
      const anterior = await this.vigente(consentimento.tipo);
      let milissegundos = this.agora().getTime();
      let id = uuidV7(milissegundos);
      // Mesmo milissegundo: o id novo tem de ser maior que o da última resposta.
      while (anterior && id <= anterior.id) id = uuidV7(++milissegundos);
      await tabela.add({
        id,
        tipo: consentimento.tipo,
        versao_texto: consentimento.versao_texto,
        aceito: consentimento.aceito,
        data: consentimento.data,
      });
    });
  }

  private async vigente(
    tipo: Consentimento['tipo'],
  ): Promise<ConsentimentoGravado | undefined> {
    const linhas = await this.banco.consentimento
      .where('tipo')
      .equals(tipo)
      .toArray();
    return linhas.reduce<ConsentimentoGravado | undefined>(
      (maisRecente, linha) =>
        !maisRecente || linha.id > maisRecente.id ? linha : maisRecente,
      undefined,
    );
  }

  lerConsentimento(
    tipo: Consentimento['tipo'],
  ): Promise<ConsentimentoGravado | undefined> {
    return this.vigente(tipo);
  }

  async gravarPreferencia(
    chave: ChaveDePreferencia,
    valor: unknown,
  ): Promise<void> {
    const erro = erroDePreferencia(chave, valor);
    if (erro !== undefined) throw new Error(erro);
    await this.banco.preferencia.put({ chave, valor: copiaDoValor(valor) });
  }

  async lerPreferencia(chave: ChaveDePreferencia): Promise<unknown> {
    return (await this.banco.preferencia.get(chave))?.valor;
  }

  async lerDadosDoDiario(): Promise<DadosDoDiario> {
    const banco = this.banco;
    return banco.transaction(
      'r',
      [
        banco.registro,
        banco.registro_pilar,
        banco.registro_emocao,
        banco.analise,
        banco.consentimento,
        banco.preferencia,
        banco.pedido_retorno,
      ],
      async () => ({
        registros: await banco.registro.orderBy('criado_em').toArray(),
        registro_pilares: await banco.registro_pilar.toArray(),
        registro_emocoes: await banco.registro_emocao.toArray(),
        analises: await banco.analise.orderBy('criado_em').toArray(),
        consentimentos: (await banco.consentimento.orderBy('id').toArray()).map(
          ({ tipo, versao_texto, aceito, data }) => ({
            tipo,
            versao_texto,
            aceito,
            data,
          }),
        ),
        preferencias: (await banco.preferencia.toArray()).filter(
          (preferencia) => preferencia.chave !== CHAVE_DO_DIARIO,
        ),
        pedidos_retorno: await banco.pedido_retorno.toArray(),
      }),
    );
  }

  async exportarDiario(exportadoEm: string): Promise<ArquivoExportado> {
    return montarArquivo(await this.lerDadosDoDiario(), exportadoEm);
  }

  async importarArquivo(
    arquivo: ArquivoExportado,
    diarioEsperado?: string | null,
    // Só para testes: devolver a vez e medir o tempo sem relógio real.
    opcoes?: { pausa?: () => Promise<void>; agora?: () => number },
  ): Promise<{ entraram: number; ja_existiam: number; recusados: number }> {
    const banco = this.banco;
    try {
      // Antes da transação: esperar dentro dela a encerraria no IndexedDB.
      const idsMarcados = await idsComMarcaDeApoio(
        arquivo.dados.registros,
        opcoes?.pausa,
        opcoes?.agora,
      );
      return await banco.transaction(
        'rw',
        [
          banco.registro,
          banco.registro_pilar,
          banco.registro_emocao,
          banco.analise,
          banco.preferencia,
          banco.pedido_retorno,
        ],
        async () => {
          if (
            diarioEsperado !== undefined &&
            (await this.lerIdentificadorDoDiario()) !== diarioEsperado
          )
            throw new DiarioApagadoErro();
          const plano = planejarImportacao(
            arquivo,
            {
              registros: (await banco.registro
                .toCollection()
                .primaryKeys()) as string[],
              analises: (await banco.analise
                .toCollection()
                .primaryKeys()) as string[],
              escolhas: (await banco.registro
                .where('tipo')
                .equals('escolha')
                .primaryKeys()) as string[],
              preferencias: (await banco.preferencia
                .toCollection()
                .primaryKeys()) as string[],
              retornados: (
                await banco.registro.where('tipo').equals('retorno').toArray()
              ).map((retorno) => retorno.escolha_id ?? ''),
              marcas: (await banco.pedido_retorno
                .toCollection()
                .primaryKeys()) as string[],
            },
            idsMarcados,
          );
          await banco.registro.bulkAdd(plano.registros);
          await banco.registro_pilar.bulkAdd(plano.registro_pilares);
          await banco.registro_emocao.bulkAdd(plano.registro_emocoes);
          await banco.analise.bulkAdd(plano.analises);
          await banco.preferencia.bulkAdd(
            plano.preferencias.map((preferencia) => ({
              chave: preferencia.chave,
              valor: copiaDoValor(preferencia.valor),
            })),
          );
          await banco.pedido_retorno.bulkAdd(plano.pedidos_retorno);
          return plano.contagem;
        },
      );
    } catch {
      // Erros do Dexie podem citar chaves ou valores: sobe só o motivo.
      throw new Error('importacao falhou: nada foi gravado');
    }
  }
}
