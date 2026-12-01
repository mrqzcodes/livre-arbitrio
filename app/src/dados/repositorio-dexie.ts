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
import { dentroDoLimite } from '../../../pacotes/dominio/src/limite-de-texto';
import { pesoFinal } from '../../../pacotes/dominio/src/peso-final';
import { diaLocalDe } from './dia-local';
import type {
  Analise,
  CamposCalculados,
  Consentimento,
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
  consentimento!: Table<Consentimento, string>;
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
      consentimento: 'tipo',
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
  for (const { pilar, parte } of e.pilares) {
    const p = CATALOGO.pilares.find((x) => x.codigo === pilar);
    if (!p?.partes.some((x) => x.codigo === parte))
      throw new Error('pilar ou parte fora do catalogo');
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
    // Lança antes de gravar se emoção ou intensidade forem inválidas.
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
    const pilares = e.pilares.map((p) => ({ registro_id: registro.id, ...p }));
    const emocoes = e.emocoes.map((x) => ({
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
    return { registro, pilares, emocoes };
  }

  async guardarAnalise(e: NovaAnalise): Promise<Analise> {
    const agora = this.agora();
    const analise: Analise = {
      ...e,
      id: uuidV7(agora.getTime()),
      criado_em: agora.toISOString(),
    };
    await this.banco.analise.add(analise);
    return analise;
  }

  listarAnalises(): Promise<Analise[]> {
    return this.banco.analise.orderBy('criado_em').reverse().toArray();
  }

  async registrarConsentimento(e: Consentimento): Promise<void> {
    await this.banco.consentimento.put({ ...e });
  }

  lerConsentimento(
    tipo: Consentimento['tipo'],
  ): Promise<Consentimento | undefined> {
    return this.banco.consentimento.get(tipo);
  }

  async gravarPreferencia(chave: string, valor: unknown): Promise<void> {
    await this.banco.preferencia.put({ chave, valor });
  }

  async lerPreferencia(chave: string): Promise<unknown> {
    return (await this.banco.preferencia.get(chave))?.valor;
  }
}
