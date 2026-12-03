import Dexie, { type Table } from 'dexie';
import {
  CATALOGO,
  VERSAO_CATALOGO,
} from '../../../pacotes/dominio/src/catalogo';
import { dataDoRetorno } from '../../../pacotes/dominio/src/escolhas-e-retornos';
import type {
  PreferenciaExportada,
  RegistroEmocaoExportado,
  RegistroPilarExportado,
} from '../../../pacotes/dominio/src/exportacao';
import {
  copiaDoValor,
  erroDePreferencia,
  type ChaveDePreferencia,
} from '../../../pacotes/dominio/src/preferencias';
import { idsParaApagar } from '../../../pacotes/dominio/src/escolhas-e-retornos';
import { dentroDoLimite } from '../../../pacotes/dominio/src/limite-de-texto';
import {
  ordenarEmocoes,
  ordenarPilares,
} from '../../../pacotes/dominio/src/ordem-do-catalogo';
import { pesoFinal } from '../../../pacotes/dominio/src/peso-final';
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
      [b.registro, b.registro_pilar, b.registro_emocao],
      async () => {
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
      [b.registro, b.registro_pilar, b.registro_emocao],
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
        return ids;
      },
    );
  }

  async apagarDiario(): Promise<void> {
    const b = this.banco;
    await b.transaction(
      'rw',
      [
        b.registro,
        b.registro_pilar,
        b.registro_emocao,
        b.analise,
        b.consentimento,
      ],
      async () => {
        await b.registro_pilar.clear();
        await b.registro_emocao.clear();
        await b.registro.clear();
        await b.analise.clear();
        await b.consentimento.clear();
      },
    );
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
}
