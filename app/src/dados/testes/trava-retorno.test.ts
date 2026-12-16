import 'fake-indexeddb/auto';
import Dexie, { type Table } from 'dexie';
import { CATALOGO } from '@livre-arbitrio/dominio';
import { RepositorioDexie } from '../repositorio-dexie';
import type { NovoRegistro } from '../repositorio';

const pilar = CATALOGO.pilares[0]!;
const parte = pilar.partes[0]!.codigo;
const emocao = CATALOGO.emocoes[0]!.codigo;
const TEXTO_SIGILOSO = 'texto-sigiloso-ficticio';

const base: NovoRegistro = {
  tipo: 'vivencia',
  texto: TEXTO_SIGILOSO,
  pilares: [{ pilar: pilar.codigo, parte }],
  emocoes: [{ emocao }],
};
const escolha: NovoRegistro = {
  ...base,
  tipo: 'escolha',
  prazo_retorno: CATALOGO.prazos[0]!.codigo,
};
const retornoDe = (escolhaId: string): NovoRegistro => ({
  ...base,
  tipo: 'retorno',
  escolha_id: escolhaId,
});

type Tabelas = Record<string, Table> & { transaction: Dexie['transaction'] };
let contador = 0;
let nome = '';
let relogio = new Date(2026, 0, 31, 23, 30);
let repositorio: RepositorioDexie;
const tabelas = () => (repositorio as unknown as { banco: Tabelas }).banco;

beforeEach(() => {
  nome = `trava-${contador++}`;
  relogio = new Date(2026, 0, 31, 23, 30);
  repositorio = new RepositorioDexie(nome, () => relogio);
});
afterEach(() => repositorio.fechar());

const linhaDeRetorno = (id: string, escolhaId: string) => ({
  id,
  criado_em: `2026-02-01T10:00:0${id.length}.000Z`,
  dia_local: '2026-02-01',
  tipo: 'retorno',
  texto: TEXTO_SIGILOSO,
  escolha_id: escolhaId,
});

describe('trava_retorno: escrita direta', () => {
  it('primeiro retorno entra e vivencias e escolhas sem escolha_id entram sem limite', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.guardarRegistro(escolha);
    await repositorio.guardarRegistro(base);
    await repositorio.guardarRegistro(base);
    await repositorio.guardarRegistro(retornoDe(escolhaGuardada.registro.id));
    const banco = tabelas();
    expect(await banco.registro!.count()).toBe(5);
    expect(await banco.trava_retorno!.toArray()).toEqual([
      { escolha_id: escolhaGuardada.registro.id },
    ]);
  });

  it('transacao implicita: segundo retorno falha e nao sobra nada', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.guardarRegistro(retornoDe(escolhaGuardada.registro.id));
    const banco = tabelas();
    const antes = await banco.registro!.count();
    const erro = await banco
      .registro!.add(linhaDeRetorno('segundo', escolhaGuardada.registro.id))
      .catch((falha: Error) => falha);
    expect(erro).toEqual(new Error('escolha já tem retorno'));
    expect(await banco.registro!.count()).toBe(antes);
    expect(await banco.registro!.get('segundo')).toBeUndefined();
  });

  it('transacao explicita: segundo retorno desfaz registro, pilar e emocao', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.guardarRegistro(retornoDe(escolhaGuardada.registro.id));
    const banco = tabelas();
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
          await banco.registro!.add(
            linhaDeRetorno('segundo', escolhaGuardada.registro.id),
          );
        },
      ),
    ).rejects.toThrow('escolha já tem retorno');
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
  });

  it('bulkAdd com dois retornos da mesma escolha falha inteiro', async () => {
    const banco = tabelas();
    await expect(
      banco.registro!.bulkAdd([
        linhaDeRetorno('a', 'escolha-x'),
        linhaDeRetorno('bb', 'escolha-x'),
      ]),
    ).rejects.toThrow('escolha já tem retorno');
    expect(await banco.registro!.count()).toBe(0);
    expect(await banco.trava_retorno!.count()).toBe(0);
  });

  it('a mensagem do erro nao leva conteudo de registro', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.guardarRegistro(retornoDe(escolhaGuardada.registro.id));
    const erro = await tabelas()
      .registro!.add(linhaDeRetorno('segundo', escolhaGuardada.registro.id))
      .catch((falha: Error) => falha);
    expect(String(erro)).not.toContain(TEXTO_SIGILOSO);
    expect(String(erro)).not.toContain(escolhaGuardada.registro.id);
  });

  it('atualizar um campo calculado do retorno continua funcionando', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    const retorno = await repositorio.guardarRegistro(
      retornoDe(escolhaGuardada.registro.id),
    );
    expect(
      await repositorio.preencherCalculados(retorno.registro.id, {
        nota_ia: 3,
      }),
    ).toBe(true);
  });
});

describe('trava_retorno: apagar e responder de novo', () => {
  it('apagar o retorno solta a trava e permite responder de novo', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    const retorno = await repositorio.guardarRegistro(
      retornoDe(escolhaGuardada.registro.id),
    );
    await repositorio.apagarRegistro(retorno.registro.id);
    expect(await tabelas().trava_retorno!.count()).toBe(0);
    await repositorio.guardarRegistro(retornoDe(escolhaGuardada.registro.id));
    expect(await tabelas().trava_retorno!.count()).toBe(1);
  });

  it('apagar a escolha solta a trava', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.guardarRegistro(retornoDe(escolhaGuardada.registro.id));
    await repositorio.apagarRegistro(escolhaGuardada.registro.id);
    expect(await tabelas().trava_retorno!.count()).toBe(0);
  });

  it('apagar o diario limpa a trava e importar depois funciona', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.guardarRegistro(retornoDe(escolhaGuardada.registro.id));
    const arquivo = await repositorio.exportarDiario(
      '2026-02-01T12:00:00.000Z',
    );
    await repositorio.apagarDiario();
    expect(await tabelas().trava_retorno!.count()).toBe(0);
    expect(await repositorio.importarArquivo(arquivo)).toEqual({
      entraram: 2,
      ja_existiam: 0,
      recusados: 0,
    });
    expect(await tabelas().trava_retorno!.count()).toBe(1);
  });

  it('importar segundo retorno de escolha ja respondida segue recusado pela regra de sempre', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.guardarRegistro(retornoDe(escolhaGuardada.registro.id));
    const arquivo = await repositorio.exportarDiario(
      '2026-02-01T12:00:00.000Z',
    );
    const retorno = arquivo.dados.registros.find(
      (registro) => registro.tipo === 'retorno',
    )!;
    const copia = { ...retorno, id: '01900000-0000-7000-8000-000000000001' };
    arquivo.dados.registros.push(copia);
    arquivo.dados.registro_pilares.push({
      registro_id: copia.id,
      pilar: pilar.codigo,
      parte,
    });
    arquivo.dados.registro_emocoes.push({ registro_id: copia.id, emocao });
    const resultado = await repositorio.importarArquivo(arquivo);
    expect(resultado.recusados).toBe(1);
    expect(await tabelas().registro!.count()).toBe(2);
  });

  it('o arquivo exportado nao traz a tabela', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.guardarRegistro(retornoDe(escolhaGuardada.registro.id));
    const arquivo = await repositorio.exportarDiario(
      '2026-02-01T12:00:00.000Z',
    );
    expect(JSON.stringify(arquivo)).not.toContain('trava_retorno');
    expect(Object.keys(arquivo.dados)).not.toContain('trava_retorno');
  });
});

describe('trava_retorno: atualização da v2', () => {
  const ESCOLHA = '01900000-0000-7000-8000-0000000000a1';
  async function bancoDaV2(comRepetidos: boolean) {
    const antigo = new Dexie(nome);
    antigo.version(1).stores({
      registro: 'id, criado_em, dia_local, tipo, escolha_id',
      registro_pilar: '[registro_id+pilar+parte], registro_id, pilar',
      registro_emocao: '[registro_id+emocao], registro_id',
      analise: 'id, tipo, criado_em',
      consentimento: 'id, tipo',
      preferencia: 'chave',
    });
    antigo.version(2).stores({ pedido_retorno: 'escolha_id' });
    const linhas = [
      { ...linhaDeRetorno('r1', ESCOLHA), tipo: 'retorno' },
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
    if (comRepetidos) linhas.push(linhaDeRetorno('r22', ESCOLHA));
    await antigo.table('registro').bulkAdd(linhas);
    antigo.close();
    return linhas;
  }

  it.each([false, true])(
    'abre, mantem todos os registros e recusa novo retorno (repetidos: %s)',
    async (comRepetidos) => {
      const linhas = await bancoDaV2(comRepetidos);
      repositorio = new RepositorioDexie(nome, () => relogio);
      const banco = tabelas();
      const gravados = await banco.registro!.toArray();
      expect(gravados).toHaveLength(linhas.length);
      expect(gravados).toEqual(
        expect.arrayContaining(
          linhas.map((linha) => expect.objectContaining(linha)),
        ),
      );
      expect(await banco.trava_retorno!.toArray()).toEqual([
        { escolha_id: ESCOLHA },
      ]);
      await expect(
        banco.registro!.add(linhaDeRetorno('novo', ESCOLHA)),
      ).rejects.toThrow('escolha já tem retorno');
      expect(await banco.registro!.count()).toBe(linhas.length);
    },
  );

  it('com repetidos, apagar um mantem a trava e apagar o ultimo solta', async () => {
    await bancoDaV2(true);
    repositorio = new RepositorioDexie(nome, () => relogio);
    const banco = tabelas();
    await repositorio.apagarRegistro('r1');
    expect(await banco.trava_retorno!.count()).toBe(1);
    await expect(
      banco.registro!.add(linhaDeRetorno('novo', ESCOLHA)),
    ).rejects.toThrow('escolha já tem retorno');
    await repositorio.apagarRegistro('r22');
    expect(await banco.trava_retorno!.count()).toBe(0);
  });
});
