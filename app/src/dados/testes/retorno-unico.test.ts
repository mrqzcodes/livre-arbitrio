import 'fake-indexeddb/auto';
import Dexie, { type Table } from 'dexie';
import { CATALOGO } from '@livre-arbitrio/dominio';
import { RepositorioDexie } from '../repositorio-dexie';
import type { NovoRegistro } from '../repositorio';

const pilar = CATALOGO.pilares[0]!;
const parte = pilar.partes[0]!.codigo;
const emocao = CATALOGO.emocoes[0]!.codigo;
const TEXTO_SIGILOSO = 'texto-sigiloso-ficticio';
const MENSAGEM_DA_RECUSA = 'escolha já tem retorno';
const idDaEscolhaComRetorno = '01900000-0000-7000-8000-0000000000a1';

const registroBase: NovoRegistro = {
  tipo: 'vivencia',
  texto: TEXTO_SIGILOSO,
  pilares: [{ pilar: pilar.codigo, parte }],
  emocoes: [{ emocao }],
};
const escolhaNova: NovoRegistro = {
  ...registroBase,
  tipo: 'escolha',
  prazo_retorno: CATALOGO.prazos[0]!.codigo,
};
const retornoNovoDe = (idDaEscolha: string): NovoRegistro => ({
  ...registroBase,
  tipo: 'retorno',
  escolha_id: idDaEscolha,
});
const linhaDeRetorno = (id: string, idDaEscolha: string) => ({
  id,
  criado_em: `2026-02-01T10:00:00.${id.length}00Z`,
  dia_local: '2026-02-01',
  tipo: 'retorno',
  texto: TEXTO_SIGILOSO,
  escolha_id: idDaEscolha,
});

type BancoDoRepositorio = Record<string, Table> & {
  transaction: Dexie['transaction'];
};
let contadorDeBancos = 0;
let nomeDoBanco = '';
let relogio = new Date(2026, 0, 31, 23, 30);
let repositorio: RepositorioDexie;
const bancoDoRepositorio = () =>
  (repositorio as unknown as { banco: BancoDoRepositorio }).banco;

beforeEach(() => {
  nomeDoBanco = `retorno-unico-${contadorDeBancos++}`;
  relogio = new Date(2026, 0, 31, 23, 30);
  repositorio = new RepositorioDexie(nomeDoBanco, () => relogio);
});
afterEach(() => repositorio.fechar());

async function escolhaComRetorno() {
  const escolha = await repositorio.guardarRegistro(escolhaNova);
  const retorno = await repositorio.guardarRegistro(
    retornoNovoDe(escolha.registro.id),
  );
  return { escolha, retorno };
}

const gravacoesDiretas = {
  add: (linha: object) => bancoDoRepositorio().registro!.add(linha),
  put: (linha: object) => bancoDoRepositorio().registro!.put(linha),
  bulkAdd: (linha: object) => bancoDoRepositorio().registro!.bulkAdd([linha]),
  bulkPut: (linha: object) => bancoDoRepositorio().registro!.bulkPut([linha]),
} as const;

describe('retorno único: gravação direta', () => {
  it.each(Object.keys(gravacoesDiretas) as (keyof typeof gravacoesDiretas)[])(
    '%s de um segundo retorno falha na transação implícita e não grava nada',
    async (operacao) => {
      const { escolha } = await escolhaComRetorno();
      const antes = await bancoDoRepositorio().registro!.toArray();
      const erro = await gravacoesDiretas[operacao](
        linhaDeRetorno('segundo', escolha.registro.id),
      ).catch((falha: Error) => falha);
      expect(erro).toEqual(new Error(MENSAGEM_DA_RECUSA));
      expect(await bancoDoRepositorio().registro!.toArray()).toEqual(antes);
    },
  );

  it.each(Object.keys(gravacoesDiretas) as (keyof typeof gravacoesDiretas)[])(
    '%s de um segundo retorno falha na transação explícita e desfaz registro, pilar e emoção',
    async (operacao) => {
      const { escolha } = await escolhaComRetorno();
      const banco = bancoDoRepositorio();
      await expect(
        banco.transaction(
          'rw',
          [banco.registro!, banco.registro_pilar!, banco.registro_emocao!],
          async () => {
            await banco.registro_pilar!.add({
              registro_id: 'segundo',
              pilar: pilar.codigo,
              parte,
            });
            await banco.registro_emocao!.add({
              registro_id: 'segundo',
              emocao,
            });
            await gravacoesDiretas[operacao](
              linhaDeRetorno('segundo', escolha.registro.id),
            );
          },
        ),
      ).rejects.toThrow(MENSAGEM_DA_RECUSA);
      expect(await banco.registro!.get('segundo')).toBeUndefined();
      expect(
        await banco
          .registro_pilar!.where('registro_id')
          .equals('segundo')
          .count(),
      ).toBe(0);
      expect(
        await banco
          .registro_emocao!.where('registro_id')
          .equals('segundo')
          .count(),
      ).toBe(0);
    },
  );

  it.each(['bulkAdd', 'bulkPut'] as const)(
    '%s com dois retornos da mesma escolha no mesmo lote recusa e nenhum entra',
    async (operacao) => {
      const banco = bancoDoRepositorio();
      await expect(
        banco.registro![operacao]([
          linhaDeRetorno('a', idDaEscolhaComRetorno),
          linhaDeRetorno('bb', idDaEscolhaComRetorno),
        ]),
      ).rejects.toThrow(MENSAGEM_DA_RECUSA);
      expect(await banco.registro!.count()).toBe(0);
    },
  );

  it('duas gravações concorrentes, sem esperar a primeira: só uma entra', async () => {
    const banco = bancoDoRepositorio();
    const resultados = await Promise.allSettled([
      banco.registro!.add(linhaDeRetorno('a', idDaEscolhaComRetorno)),
      banco.registro!.add(linhaDeRetorno('bb', idDaEscolhaComRetorno)),
    ]);
    expect(resultados.map((resultado) => resultado.status).sort()).toEqual([
      'fulfilled',
      'rejected',
    ]);
    expect(await banco.registro!.count()).toBe(1);
  });

  it('dois guardarRegistro concorrentes da mesma escolha: só um entra', async () => {
    const escolha = await repositorio.guardarRegistro(escolhaNova);
    const resultados = await Promise.allSettled([
      repositorio.guardarRegistro(retornoNovoDe(escolha.registro.id)),
      repositorio.guardarRegistro(retornoNovoDe(escolha.registro.id)),
    ]);
    expect(
      resultados.filter((resultado) => resultado.status === 'fulfilled'),
    ).toHaveLength(1);
    expect(await bancoDoRepositorio().registro!.count()).toBe(2);
  });

  it('o primeiro retorno entra; vivências e escolhas sem escolha_id entram sem limite', async () => {
    await repositorio.guardarRegistro(escolhaNova);
    await repositorio.guardarRegistro(escolhaNova);
    await repositorio.guardarRegistro(registroBase);
    await repositorio.guardarRegistro(registroBase);
    const banco = bancoDoRepositorio();
    await banco.registro!.bulkAdd([
      {
        id: 'v1',
        tipo: 'vivencia',
        criado_em: 'c',
        dia_local: 'd',
        escolha_id: null,
      },
      { id: 'v2', tipo: 'vivencia', criado_em: 'c', dia_local: 'd' },
      { id: 'e1', tipo: 'escolha', criado_em: 'c', dia_local: 'd' },
    ]);
    const escolhas = await banco
      .registro!.where('tipo')
      .equals('escolha')
      .toArray();
    await repositorio.guardarRegistro(retornoNovoDe(escolhas[0]!.id));
    expect(await banco.registro!.count()).toBe(8);
  });

  it('a mensagem do erro não traz texto nem id', async () => {
    const { escolha } = await escolhaComRetorno();
    const erro = await gravacoesDiretas
      .add(linhaDeRetorno('segundo', escolha.registro.id))
      .catch((falha: Error) => falha);
    expect(String(erro)).toBe(`Error: ${MENSAGEM_DA_RECUSA}`);
    expect(String(erro)).not.toContain(TEXTO_SIGILOSO);
    expect(String(erro)).not.toContain(escolha.registro.id);
  });

  it('um erro que não é a recusa segue o caminho normal', async () => {
    const { retorno } = await escolhaComRetorno();
    const erro = await gravacoesDiretas
      .add({ ...retorno.registro, escolha_id: null, tipo: 'vivencia' })
      .catch((falha: Error) => falha);
    expect((erro as Error).message).not.toBe(MENSAGEM_DA_RECUSA);
  });
});

describe('retorno único: apagar e responder de novo', () => {
  it('responder de novo depois de apagar o retorno', async () => {
    const { escolha, retorno } = await escolhaComRetorno();
    await repositorio.apagarRegistro(retorno.registro.id);
    await repositorio.guardarRegistro(retornoNovoDe(escolha.registro.id));
    expect(await bancoDoRepositorio().registro!.count()).toBe(2);
  });

  it('importar depois de apagar o diário', async () => {
    await escolhaComRetorno();
    const arquivo = await repositorio.exportarDiario(
      '2026-02-01T12:00:00.000Z',
    );
    await repositorio.apagarDiario();
    expect(await repositorio.importarArquivo(arquivo)).toEqual({
      entraram: 2,
      ja_existiam: 0,
      recusados: 0,
    });
  });

  it('importar segundo retorno de escolha respondida segue recusado pela regra de sempre', async () => {
    const { escolha } = await escolhaComRetorno();
    const arquivo = await repositorio.exportarDiario(
      '2026-02-01T12:00:00.000Z',
    );
    const copia = {
      ...arquivo.dados.registros.find(
        (registro) => registro.tipo === 'retorno',
      )!,
      id: '01900000-0000-7000-8000-000000000001',
      escolha_id: escolha.registro.id,
    };
    arquivo.dados.registros.push(copia);
    arquivo.dados.registro_pilares.push({
      registro_id: copia.id,
      pilar: pilar.codigo,
      parte,
    });
    arquivo.dados.registro_emocoes.push({ registro_id: copia.id, emocao });
    expect((await repositorio.importarArquivo(arquivo)).recusados).toBe(1);
    expect(await bancoDoRepositorio().registro!.count()).toBe(2);
  });

  it('o arquivo exportado não muda de formato', async () => {
    await escolhaComRetorno();
    const arquivo = await repositorio.exportarDiario(
      '2026-02-01T12:00:00.000Z',
    );
    expect(Object.keys(arquivo.dados).sort()).toEqual(
      [
        'analises',
        'consentimentos',
        'pedidos_retorno',
        'preferencias',
        'registro_emocoes',
        'registro_pilares',
        'registros',
      ].sort(),
    );
  });
});

describe('retorno único: banco já existente', () => {
  async function gravarBancoAntigo(comRepetidos: boolean) {
    repositorio.fechar();
    const bancoAntigo = new Dexie(nomeDoBanco);
    bancoAntigo.version(1).stores({
      registro: 'id, criado_em, dia_local, tipo, escolha_id',
      registro_pilar: '[registro_id+pilar+parte], registro_id, pilar',
      registro_emocao: '[registro_id+emocao], registro_id',
      analise: 'id, tipo, criado_em',
      consentimento: 'id, tipo',
      preferencia: 'chave',
    });
    bancoAntigo.version(2).stores({ pedido_retorno: 'escolha_id' });
    const linhas = [
      linhaDeRetorno('r1', idDaEscolhaComRetorno),
      {
        id: 'v1',
        tipo: 'vivencia',
        criado_em: 'c',
        dia_local: 'd',
        escolha_id: null,
      },
      { id: 'v2', tipo: 'vivencia', criado_em: 'c', dia_local: 'd' },
      {
        id: 'e1',
        tipo: 'escolha',
        criado_em: 'c',
        dia_local: 'd',
        escolha_id: null,
      },
    ];
    if (comRepetidos) linhas.push(linhaDeRetorno('r22', idDaEscolhaComRetorno));
    await bancoAntigo.table('registro').bulkAdd(linhas);
    bancoAntigo.close();
    repositorio = new RepositorioDexie(nomeDoBanco, () => relogio);
    return [...linhas].sort((primeira, segunda) =>
      primeira.id.localeCompare(segunda.id),
    );
  }
  const registrosOrdenados = async () =>
    (await bancoDoRepositorio().registro!.toArray()).sort((primeiro, segundo) =>
      primeiro.id.localeCompare(segundo.id),
    );

  it.each([false, true])(
    'abre, mantém todos os registros idênticos e recusa novo retorno (repetidos: %s)',
    async (comRepetidos) => {
      const linhas = await gravarBancoAntigo(comRepetidos);
      expect(await registrosOrdenados()).toEqual(linhas);
      await expect(
        gravacoesDiretas.add(linhaDeRetorno('novo', idDaEscolhaComRetorno)),
      ).rejects.toThrow(MENSAGEM_DA_RECUSA);
      expect(await registrosOrdenados()).toEqual(linhas);
    },
  );

  it('preencherCalculados funciona num retorno existente, com repetidos antigos', async () => {
    await gravarBancoAntigo(true);
    expect(await repositorio.preencherCalculados('r1', { nota_ia: 3 })).toBe(
      true,
    );
    expect(await repositorio.preencherCalculados('r22', { nota_ia: 4 })).toBe(
      true,
    );
    expect((await bancoDoRepositorio().registro!.get('r1'))!.nota_ia).toBe(3);
  });

  it('com repetidos, apagar um ainda recusa um novo e apagar o último libera', async () => {
    await gravarBancoAntigo(true);
    await repositorio.apagarRegistro('r1');
    await expect(
      gravacoesDiretas.add(linhaDeRetorno('novo', idDaEscolhaComRetorno)),
    ).rejects.toThrow(MENSAGEM_DA_RECUSA);
    await repositorio.apagarRegistro('r22');
    await gravacoesDiretas.add(linhaDeRetorno('novo', idDaEscolhaComRetorno));
    expect(await bancoDoRepositorio().registro!.get('novo')).toBeDefined();
  });
});
