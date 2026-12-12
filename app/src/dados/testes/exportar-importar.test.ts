import 'fake-indexeddb/auto';
import type { Table } from 'dexie';
import {
  CATALOGO,
  validarArquivo,
  type ArquivoExportado,
} from '@livre-arbitrio/dominio';
import { RepositorioDexie } from '../repositorio-dexie';
import type { NovoRegistro } from '../repositorio';

const pilar = CATALOGO.pilares[0]!;
const parte = pilar.partes[0]!.codigo;
const leve = CATALOGO.emocoes.find((e) => e.grupo === 'leve')!.codigo;
const pesada = CATALOGO.emocoes.find((e) => e.grupo === 'pesada')!.codigo;
const prazo = CATALOGO.prazos[0]!.codigo;

const base: NovoRegistro = {
  tipo: 'vivencia',
  texto: 'texto ficticio',
  pilares: [{ pilar: pilar.codigo, parte }],
  emocoes: [{ emocao: leve, intensidade: 'alta' }, { emocao: pesada }],
};
const EM = '2026-02-01T12:00:00.000Z';

let n = 0;
let ms = Date.UTC(2026, 0, 10, 15);
const abertos: RepositorioDexie[] = [];
const novo = (): RepositorioDexie => {
  const r = new RepositorioDexie(`ei-${n++}`, () => new Date((ms += 1000)));
  abertos.push(r);
  return r;
};
const tabelas = (r: RepositorioDexie) =>
  (r as unknown as { banco: Record<string, Table> }).banco;
const pelaRede = (a: ArquivoExportado): ArquivoExportado => {
  const v = validarArquivo(JSON.parse(JSON.stringify(a)));
  if (!v.valido) throw new Error('arquivo de teste invalido');
  return v.arquivo;
};
const semConsent = (a: ArquivoExportado) => ({
  ...a.dados,
  consentimentos: [],
});

afterEach(() => {
  jest.restoreAllMocks();
  while (abertos.length) abertos.pop()!.fechar();
});

async function popular(r: RepositorioDexie) {
  const escolha = await r.guardarRegistro({
    ...base,
    tipo: 'escolha',
    prazo_retorno: prazo,
  });
  await r.guardarRegistro(base);
  await r.guardarRegistro({
    ...base,
    tipo: 'retorno',
    escolha_id: escolha.registro.id,
  });
  const solta = await r.guardarRegistro({
    ...base,
    tipo: 'escolha',
    prazo_retorno: prazo,
  });
  await r.marcarAgoraNao(solta.registro.id);
  await r.guardarAnalise({
    tipo: 'dia',
    periodo_inicio: '2026-01-10',
    periodo_fim: '2026-01-10',
    texto: 'analise ficticia',
    registros_considerados: [escolha.registro.id],
  });
  await r.gravarPreferencia('pilares_visiveis', [pilar.codigo]);
  await r.registrarConsentimento({
    tipo: 'ia',
    versao_texto: '1',
    aceito: true,
    data: '2026-01-10',
  });
  return { escolha, solta };
}

describe('lerDadosDoDiario', () => {
  it('banco vazio: tudo vazio', async () => {
    const r = novo();
    expect(await r.lerDadosDoDiario()).toEqual({
      registros: [],
      registro_pilares: [],
      registro_emocoes: [],
      analises: [],
      consentimentos: [],
      preferencias: [],
      pedidos_retorno: [],
    });
    expect((await r.exportarDiario(EM)).exportado_em).toBe(EM);
  });

  it('ordena por criado_em e traz consentimento sem id', async () => {
    const r = novo();
    await popular(r);
    const d = await r.lerDadosDoDiario();
    const datas = d.registros.map((x) => x.criado_em);
    expect(datas).toEqual([...datas].sort());
    expect(d.registros).toHaveLength(4);
    expect(d.consentimentos).toEqual([
      { tipo: 'ia', versao_texto: '1', aceito: true, data: '2026-01-10' },
    ]);
    expect(d.pedidos_retorno).toHaveLength(1);
    expect(d.preferencias).toHaveLength(1);
  });
});

describe('importarArquivo', () => {
  it('ida e volta por JSON, em banco vazio, sem consentimentos', async () => {
    const a = novo();
    await popular(a);
    const arq = await a.exportarDiario(EM);
    const b = novo();
    const res = await b.importarArquivo(pelaRede(arq));
    expect(res).toEqual({ entraram: 5, ja_existiam: 0, recusados: 0 });
    const volta = await b.exportarDiario(EM);
    expect(volta.dados).toEqual(semConsent(arq));
    expect(await b.lerConsentimento('ia')).toBeUndefined();
  });

  it('importar duas vezes não duplica', async () => {
    const a = novo();
    await popular(a);
    const arq = pelaRede(await a.exportarDiario(EM));
    const b = novo();
    await b.importarArquivo(arq);
    const antes = await b.lerDadosDoDiario();
    expect(await b.importarArquivo(arq)).toEqual({
      entraram: 0,
      ja_existiam: 5,
      recusados: 0,
    });
    expect(await b.lerDadosDoDiario()).toEqual(antes);
  });

  it('não altera o que já existe no aparelho', async () => {
    const a = novo();
    const { solta } = await popular(a);
    const arq = pelaRede(await a.exportarDiario(EM));
    // mesmo id, conteúdo diferente no arquivo: o aparelho vence
    arq.dados.registros[0] = { ...arq.dados.registros[0]!, texto: 'outro' };
    arq.dados.analises[0] = { ...arq.dados.analises[0]!, texto: 'outra' };
    arq.dados.preferencias = [{ chave: 'pilares_visiveis', valor: [] }];
    arq.dados.pedidos_retorno = [
      {
        escolha_id: solta.registro.id,
        agora_nao: false,
        pedido_apagado: true,
      },
    ];
    const antes = await a.lerDadosDoDiario();
    const res = await a.importarArquivo(arq);
    expect(res.entraram).toBe(0);
    expect(await a.lerDadosDoDiario()).toEqual(antes);
  });

  it('consentimentos do arquivo nunca entram', async () => {
    const a = novo();
    await popular(a);
    // sem validarArquivo (que já descarta): o arquivo cru traz o consentimento
    const arq = await a.exportarDiario(EM);
    expect(arq.dados.consentimentos).toHaveLength(1);
    const b = novo();
    await b.importarArquivo(arq);
    expect((await b.lerDadosDoDiario()).consentimentos).toEqual([]);
  });

  it('falha no meio não deixa nada gravado e o erro não traz conteúdo', async () => {
    const a = novo();
    await popular(a);
    const arq = pelaRede(await a.exportarDiario(EM));
    const b = novo();
    const t = tabelas(b);
    jest
      .spyOn(t.analise!, 'bulkAdd')
      .mockRejectedValue(new Error('texto ficticio secreto'));
    const erro = await b.importarArquivo(arq).catch((e: Error) => e);
    expect(erro).toBeInstanceOf(Error);
    expect((erro as Error).message).not.toContain('secreto');
    jest.restoreAllMocks();
    expect(await b.lerDadosDoDiario()).toEqual(await novo().lerDadosDoDiario());
  });

  it('erro real do Dexie (chave repetida) desfaz tudo', async () => {
    const a = novo();
    await popular(a);
    const arq = pelaRede(await a.exportarDiario(EM));
    arq.dados.analises.push(arq.dados.analises[0]!); // id repetido dentro do arquivo
    const b = novo();
    await expect(b.importarArquivo(arq)).rejects.toThrow(
      'importacao falhou: nada foi gravado',
    );
    expect((await b.lerDadosDoDiario()).registros).toEqual([]);
  });

  describe('retorno', () => {
    const arquivoComRetorno = async () => {
      const a = novo();
      const { escolha } = await popular(a);
      return { arq: pelaRede(await a.exportarDiario(EM)), escolha };
    };

    it('escolha no arquivo: entra', async () => {
      const { arq } = await arquivoComRetorno();
      const b = novo();
      expect((await b.importarArquivo(arq)).recusados).toBe(0);
      expect(
        (await b.lerDadosDoDiario()).registros.filter(
          (x) => x.tipo === 'retorno',
        ),
      ).toHaveLength(1);
    });

    it('escolha só no aparelho: entra', async () => {
      const { arq, escolha } = await arquivoComRetorno();
      const b = novo();
      const e = arq.dados.registros.find((x) => x.id === escolha.registro.id)!;
      await tabelas(b).registro!.add(e);
      arq.dados.registros = arq.dados.registros.filter((x) => x.id !== e.id);
      arq.dados.registro_pilares = arq.dados.registro_pilares.filter(
        (x) => x.registro_id !== e.id,
      );
      arq.dados.registro_emocoes = arq.dados.registro_emocoes.filter(
        (x) => x.registro_id !== e.id,
      );
      const res = await b.importarArquivo(arq);
      expect(res.recusados).toBe(0);
      expect(
        (await b.lerDadosDoDiario()).registros.some(
          (x) => x.tipo === 'retorno',
        ),
      ).toBe(true);
    });

    it('escolha em nenhum dos dois: recusado, sem gravar', async () => {
      const { arq, escolha } = await arquivoComRetorno();
      arq.dados.registros = arq.dados.registros.filter(
        (x) => x.id !== escolha.registro.id,
      );
      arq.dados.registro_pilares = arq.dados.registro_pilares.filter(
        (x) => x.registro_id !== escolha.registro.id,
      );
      arq.dados.registro_emocoes = arq.dados.registro_emocoes.filter(
        (x) => x.registro_id !== escolha.registro.id,
      );
      const b = novo();
      expect((await b.importarArquivo(arq)).recusados).toBe(1);
      expect(
        (await b.lerDadosDoDiario()).registros.some(
          (x) => x.tipo === 'retorno',
        ),
      ).toBe(false);
    });
  });

  it('reflete nas leituras do app (listas e marcas)', async () => {
    // observarRegistros é um liveQuery sobre listarRegistros; sem teste aqui:
    // o liveQuery mantém o Jest aberto neste ambiente.
    const a = novo();
    await popular(a);
    const arq = pelaRede(await a.exportarDiario(EM));
    const b = novo();
    await b.importarArquivo(arq);
    expect(await b.listarRegistros()).toHaveLength(4);
    expect(await b.listarMarcas()).toHaveLength(1);
    expect(await b.listarAnalises()).toHaveLength(1);
    expect(await b.lerPreferencia('pilares_visiveis')).toEqual([pilar.codigo]);
  });
});
