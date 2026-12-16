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
  montarArquivo,
  planejarImportacao,
  type ArquivoExportado,
  type DadosDoDiario,
} from '@livre-arbitrio/dominio';
import { diaLocalDe } from './dia-local';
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
  }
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
function validar(e: NovoRegistro): void {
  if (e.tipo !== 'vivencia' && e.tipo !== 'escolha' && e.tipo !== 'retorno')
    throw new Error('tipo invalido');
  if (e.texto && !dentroDoLimite(e.texto))
    throw new Error('texto acima do limite');
  if (e.pilares.length === 0) throw new Error('pilares: lista vazia');
  const vistos = new Set<string>();
  for (const { pilar, parte } of e.pilares) {
    const p = CATALOGO.pilares.find((x) => x.codigo === pilar);
    if (!p?.partes.some((x) => x.codigo === parte))
      throw new Error('pilar ou parte fora do catalogo');
    if (vistos.has(`${pilar}\u0000${parte}`))
      throw new Error('pilares: item repetido');
    vistos.add(`${pilar}\u0000${parte}`);
  }
  if (e.emocoes.length === 0) throw new Error('emocoes: lista vazia');
  const emocoesVistas = new Set<string>();
  for (const { emocao, intensidade } of e.emocoes) {
    if (!CATALOGO.emocoes.some((x) => x.codigo === emocao))
      throw new Error('emocao fora do catalogo');
    if (
      intensidade !== undefined &&
      !CATALOGO.intensidades.some((x) => x.codigo === intensidade)
    )
      throw new Error('intensidade invalida');
    if (emocoesVistas.has(emocao)) throw new Error('emocoes: item repetido');
    emocoesVistas.add(emocao);
  }
  if (e.tipo === 'escolha' && !e.prazo_retorno)
    throw new Error('escolha sem prazo_retorno');
  if (e.tipo === 'retorno' && !e.escolha_id)
    throw new Error('retorno sem escolha_id');
}

export class RepositorioDexie implements RepositorioDoDiario {
  private readonly banco: Banco;
  private readonly agora: () => Date;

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
    const inscricao = liveQuery(() => this.listarRegistros()).subscribe({
      next: ouvinte,
      error: aoFalhar,
    });
    return () => inscricao.unsubscribe();
  }

  fechar(): void {
    this.banco.close();
  }

  async guardarRegistro(e: NovoRegistro): Promise<RegistroCompleto> {
    validar(e);
    const peso = pesoFinal(
      e.emocoes.map((x) => ({ codigo: x.emocao, intensidade: x.intensidade })),
    );
    const agora = this.agora();
    const dia_local = diaLocalDe(agora);
    const texto = e.texto ?? '';
    const registro: Registro = {
      id: uuidV7(agora.getTime()),
      criado_em: agora.toISOString(),
      dia_local,
      tipo: e.tipo,
      texto,
      escolha_id: e.escolha_id ?? null,
      prazo_retorno: e.prazo_retorno ?? null,
      data_retorno:
        e.tipo === 'escolha' && e.prazo_retorno
          ? dataDoRetorno(dia_local, e.prazo_retorno)
          : null,
      continuacao_de: e.continuacao_de ?? null,
      nota_emocoes: peso.nota_emocoes,
      nivel_ia: null,
      nota_ia: null,
      peso_final: peso.peso_final,
      descricao_ia: null,
      status_ia: texto.trim() === '' ? 'sem_texto' : 'pendente',
      alerta_apoio: false,
      versao_catalogo: VERSAO_CATALOGO,
      versao_prompt: null,
    };
    const pilares = ordenarPilares(e.pilares).map((p) => ({
      registro_id: registro.id,
      pilar: p.pilar,
      parte: p.parte,
    }));
    const emocoes = ordenarEmocoes(e.emocoes).map((x) => ({
      registro_id: registro.id,
      emocao: x.emocao,
      ...(x.intensidade ? { intensidade: x.intensidade } : {}),
    }));
    const b = this.banco;
    await b.transaction(
      'rw',
      [b.registro, b.registro_pilar, b.registro_emocao, b.pedido_retorno],
      async () => {
        if (e.tipo === 'retorno')
          await this.conferirEscolha(e.escolha_id!, registro);
        await b.registro.add(registro);
        await b.registro_pilar.bulkAdd(pilares);
        await b.registro_emocao.bulkAdd(emocoes);
      },
    );
    return { registro, pilares, emocoes };
  }

  async preencherCalculados(id: string, c: CamposCalculados): Promise<boolean> {
    // Copia só as chaves calculadas, mesmo que venha campo a mais em runtime.
    const campos: CamposCalculados = {};
    for (const k of CHAVES_CALCULADAS)
      if (Object.hasOwn(c, k)) Object.assign(campos, { [k]: c[k] });
    return (await this.banco.registro.update(id, campos)) === 1;
  }

  async buscarRegistro(id: string): Promise<RegistroCompleto | undefined> {
    const registro = await this.banco.registro.get(id);
    return registro && this.completar(registro);
  }

  async listarRegistros(): Promise<RegistroCompleto[]> {
    const registros = await this.banco.registro
      .orderBy('criado_em')
      .reverse()
      .toArray();
    return Promise.all(registros.map((r) => this.completar(r)));
  }

  async apagarRegistro(id: string): Promise<string[]> {
    const b = this.banco;
    return b.transaction(
      'rw',
      [b.registro, b.registro_pilar, b.registro_emocao, b.pedido_retorno],
      async () => {
        const registro = await b.registro.get(id);
        if (!registro) return [];
        const retornos = await b.registro
          .where('escolha_id')
          .equals(id)
          .toArray();
        const ids = idsParaApagar(registro, [registro, ...retornos]);
        await b.registro_pilar.where('registro_id').anyOf(ids).delete();
        await b.registro_emocao.where('registro_id').anyOf(ids).delete();
        await b.registro.bulkDelete(ids);
        if (registro.tipo === 'escolha') await b.pedido_retorno.delete(id);
        else if (registro.tipo === 'retorno' && registro.escolha_id) {
          const marca = await b.pedido_retorno.get(registro.escolha_id);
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
      },
    );
  }

  /** Dentro de transação: a escolha existe e aceita retorno (R-07b). */
  private async conferirEscolha(
    escolhaId: string,
    retorno: Registro,
  ): Promise<void> {
    const b = this.banco;
    const escolha = await b.registro.get(escolhaId);
    if (escolha?.tipo !== 'escolha')
      throw new Error('escolha_id: não é de escolha');
    const retornos = await b.registro
      .where('escolha_id')
      .equals(escolhaId)
      .toArray();
    const marcas = await b.pedido_retorno.toArray();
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
    const t = this.banco.pedido_retorno;
    if (marca.agora_nao || marca.pedido_apagado) await t.put(marca);
    else await t.delete(marca.escolha_id);
  }

  private async mudarMarca(
    escolhaId: string,
    campo: 'agora_nao' | 'pedido_apagado',
  ): Promise<void> {
    const b = this.banco;
    await b.transaction('rw', [b.registro, b.pedido_retorno], async () => {
      if ((await b.registro.get(escolhaId))?.tipo !== 'escolha')
        throw new Error('escolha_id: não é de escolha');
      const marca = (await b.pedido_retorno.get(escolhaId)) ?? {
        escolha_id: escolhaId,
        agora_nao: false,
        pedido_apagado: false,
      };
      await this.gravarMarca({ ...marca, [campo]: true });
    });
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

  async guardarAnalise(e: NovaAnalise): Promise<Analise> {
    const agora = this.agora();
    const analise: Analise = {
      tipo: e.tipo,
      periodo_inicio: e.periodo_inicio,
      periodo_fim: e.periodo_fim,
      texto: e.texto,
      registros_considerados: [...e.registros_considerados],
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
  async registrarConsentimento(e: Consentimento): Promise<void> {
    const tabela = this.banco.consentimento;
    await this.banco.transaction('rw', tabela, async () => {
      const anterior = await this.vigente(e.tipo);
      let ms = this.agora().getTime();
      let id = uuidV7(ms);
      // Mesmo milissegundo: o id novo tem de ser maior que o da última resposta.
      while (anterior && id <= anterior.id) id = uuidV7(++ms);
      await tabela.add({
        id,
        tipo: e.tipo,
        versao_texto: e.versao_texto,
        aceito: e.aceito,
        data: e.data,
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
      (a, l) => (!a || l.id > a.id ? l : a),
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
    const b = this.banco;
    return b.transaction(
      'r',
      [
        b.registro,
        b.registro_pilar,
        b.registro_emocao,
        b.analise,
        b.consentimento,
        b.preferencia,
        b.pedido_retorno,
      ],
      async () => ({
        registros: await b.registro.orderBy('criado_em').toArray(),
        registro_pilares: await b.registro_pilar.toArray(),
        registro_emocoes: await b.registro_emocao.toArray(),
        analises: await b.analise.orderBy('criado_em').toArray(),
        consentimentos: (await b.consentimento.orderBy('id').toArray()).map(
          ({ tipo, versao_texto, aceito, data }) => ({
            tipo,
            versao_texto,
            aceito,
            data,
          }),
        ),
        preferencias: await b.preferencia.toArray(),
        pedidos_retorno: await b.pedido_retorno.toArray(),
      }),
    );
  }

  async exportarDiario(exportadoEm: string): Promise<ArquivoExportado> {
    return montarArquivo(await this.lerDadosDoDiario(), exportadoEm);
  }

  async importarArquivo(
    arquivo: ArquivoExportado,
  ): Promise<{ entraram: number; ja_existiam: number; recusados: number }> {
    const banco = this.banco;
    try {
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
          const plano = planejarImportacao(arquivo, {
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
          });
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
