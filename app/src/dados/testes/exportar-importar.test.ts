import 'fake-indexeddb/auto';
import type { Table } from 'dexie';
import {
  CATALOGO,
  listaDaArea,
  validarArquivo,
  type ArquivoExportado,
} from '@livre-arbitrio/dominio';
import { RepositorioDexie } from '../repositorio-dexie';
import type { NovoRegistro } from '../repositorio';

const pilar = CATALOGO.pilares[0]!;
const parte = pilar.partes[0]!.codigo;
const leve = CATALOGO.emocoes.find((emocao) => emocao.grupo === 'leve')!.codigo;
const pesada = CATALOGO.emocoes.find(
  (emocao) => emocao.grupo === 'pesada',
)!.codigo;
const prazo = CATALOGO.prazos[0]!.codigo;

const base: NovoRegistro = {
  tipo: 'vivencia',
  texto: 'texto ficticio',
  pilares: [{ pilar: pilar.codigo, parte }],
  emocoes: [{ emocao: leve, intensidade: 'alta' }, { emocao: pesada }],
};
const EXPORTADO_EM = '2026-02-01T12:00:00.000Z';

let contador = 0;
let milissegundos = Date.UTC(2026, 0, 10, 15);
const abertos: RepositorioDexie[] = [];
const novo = (): RepositorioDexie => {
  const repositorio = new RepositorioDexie(
    `ei-${contador++}`,
    () => new Date((milissegundos += 1000)),
  );
  abertos.push(repositorio);
  return repositorio;
};
const tabelas = (repositorio: RepositorioDexie) =>
  (repositorio as unknown as { banco: Record<string, Table> }).banco;
const pelaRede = (arquivo: ArquivoExportado): ArquivoExportado => {
  const validacao = validarArquivo(JSON.parse(JSON.stringify(arquivo)));
  if (!validacao.valido) throw new Error('arquivo de teste invalido');
  return validacao.arquivo;
};
const semConsent = (arquivo: ArquivoExportado) => ({
  ...arquivo.dados,
  consentimentos: [],
});

afterEach(() => {
  jest.restoreAllMocks();
  while (abertos.length) abertos.pop()!.fechar();
});

async function popular(repositorio: RepositorioDexie) {
  const escolha = await repositorio.guardarRegistro({
    ...base,
    tipo: 'escolha',
    prazo_retorno: prazo,
  });
  await repositorio.guardarRegistro(base);
  await repositorio.guardarRegistro({
    ...base,
    tipo: 'retorno',
    escolha_id: escolha.registro.id,
  });
  const solta = await repositorio.guardarRegistro({
    ...base,
    tipo: 'escolha',
    prazo_retorno: prazo,
  });
  await repositorio.marcarAgoraNao(solta.registro.id);
  await repositorio.guardarAnalise({
    tipo: 'dia',
    periodo_inicio: '2026-01-10',
    periodo_fim: '2026-01-10',
    texto: 'analise ficticia',
    registros_considerados: [escolha.registro.id],
  });
  await repositorio.gravarPreferencia('pilares_visiveis', [pilar.codigo]);
  await repositorio.registrarConsentimento({
    tipo: 'ia',
    versao_texto: '1',
    aceito: true,
    data: '2026-01-10',
  });
  return { escolha, solta };
}

describe('lerDadosDoDiario', () => {
  it('consentimentos saem na ordem do id (ordem de resposta)', async () => {
    const repositorio = novo();
    await repositorio.registrarConsentimento({
      tipo: 'ia',
      versao_texto: '1',
      aceito: true,
      data: '2026-01-01',
    });
    await repositorio.registrarConsentimento({
      tipo: 'notificacoes',
      versao_texto: '1',
      aceito: false,
      data: '2026-01-02',
    });
    await repositorio.registrarConsentimento({
      tipo: 'ia',
      versao_texto: '2',
      aceito: false,
      data: '2026-01-03',
    });
    expect(
      (await repositorio.lerDadosDoDiario()).consentimentos.map(
        (consentimento) => consentimento.data,
      ),
    ).toEqual(['2026-01-01', '2026-01-02', '2026-01-03']);
  });

  it('banco vazio: tudo vazio', async () => {
    const repositorio = novo();
    expect(await repositorio.lerDadosDoDiario()).toEqual({
      registros: [],
      registro_pilares: [],
      registro_emocoes: [],
      analises: [],
      consentimentos: [],
      preferencias: [],
      pedidos_retorno: [],
    });
    expect((await repositorio.exportarDiario(EXPORTADO_EM)).exportado_em).toBe(
      EXPORTADO_EM,
    );
  });

  it('ordena por criado_em e traz consentimento sem id', async () => {
    const repositorio = novo();
    await popular(repositorio);
    const dados = await repositorio.lerDadosDoDiario();
    const datas = dados.registros.map((registro) => registro.criado_em);
    expect(datas).toEqual([...datas].sort());
    expect(dados.registros).toHaveLength(4);
    expect(dados.consentimentos).toEqual([
      { tipo: 'ia', versao_texto: '1', aceito: true, data: '2026-01-10' },
    ]);
    expect(dados.pedidos_retorno).toHaveLength(1);
    expect(dados.preferencias).toHaveLength(1);
  });
});

describe('importarArquivo', () => {
  it('ida e volta por JSON, em banco vazio, sem consentimentos', async () => {
    const repositorioOrigem = novo();
    await popular(repositorioOrigem);
    const arquivo = await repositorioOrigem.exportarDiario(EXPORTADO_EM);
    const repositorioDestino = novo();
    const resultado = await repositorioDestino.importarArquivo(
      pelaRede(arquivo),
    );
    expect(resultado).toEqual({ entraram: 5, ja_existiam: 0, recusados: 0 });
    const volta = await repositorioDestino.exportarDiario(EXPORTADO_EM);
    expect(volta.dados).toEqual(semConsent(arquivo));
    expect(await repositorioDestino.lerConsentimento('ia')).toBeUndefined();
  });

  it('importar duas vezes não duplica', async () => {
    const repositorioOrigem = novo();
    await popular(repositorioOrigem);
    const arquivo = pelaRede(
      await repositorioOrigem.exportarDiario(EXPORTADO_EM),
    );
    const repositorioDestino = novo();
    await repositorioDestino.importarArquivo(arquivo);
    const antes = await repositorioDestino.lerDadosDoDiario();
    expect(await repositorioDestino.importarArquivo(arquivo)).toEqual({
      entraram: 0,
      ja_existiam: 5,
      recusados: 0,
    });
    expect(await repositorioDestino.lerDadosDoDiario()).toEqual(antes);
  });

  it('não altera o que já existe no aparelho', async () => {
    const repositorioOrigem = novo();
    const { solta } = await popular(repositorioOrigem);
    const arquivo = pelaRede(
      await repositorioOrigem.exportarDiario(EXPORTADO_EM),
    );
    // mesmo id, conteúdo diferente no arquivo: o aparelho vence
    arquivo.dados.registros[0] = {
      ...arquivo.dados.registros[0]!,
      texto: 'outro',
    };
    arquivo.dados.analises[0] = {
      ...arquivo.dados.analises[0]!,
      texto: 'outra',
    };
    arquivo.dados.preferencias = [{ chave: 'pilares_visiveis', valor: [] }];
    arquivo.dados.pedidos_retorno = [
      {
        escolha_id: solta.registro.id,
        agora_nao: false,
        pedido_apagado: true,
      },
    ];
    const antes = await repositorioOrigem.lerDadosDoDiario();
    const resultado = await repositorioOrigem.importarArquivo(arquivo);
    expect(resultado.entraram).toBe(0);
    expect(await repositorioOrigem.lerDadosDoDiario()).toEqual(antes);
  });

  it('alerta_apoio não sai no arquivo e, vindo nele, não é gravado', async () => {
    const repositorioOrigem = novo();
    const guardado = await repositorioOrigem.guardarRegistro(base);
    await repositorioOrigem.preencherCalculados(guardado.registro.id, {
      alerta_apoio: true,
    });
    expect(
      (await repositorioOrigem.lerDadosDoDiario()).registros[0]!.alerta_apoio,
    ).toBe(true);
    const arquivo = await repositorioOrigem.exportarDiario(EXPORTADO_EM);
    expect(JSON.stringify(arquivo)).not.toContain('alerta_apoio');
    arquivo.dados.registros[0] = {
      ...arquivo.dados.registros[0]!,
      alerta_apoio: true,
    };
    const repositorioDestino = novo();
    await repositorioDestino.importarArquivo(pelaRede(arquivo));
    expect(
      (await repositorioDestino.lerDadosDoDiario()).registros[0]!.alerta_apoio,
    ).toBe(false);
  });

  it('consentimentos do arquivo nunca entram', async () => {
    const repositorioOrigem = novo();
    await popular(repositorioOrigem);
    // sem validarArquivo (que já descarta): o arquivo cru traz o consentimento
    const arquivo = await repositorioOrigem.exportarDiario(EXPORTADO_EM);
    expect(arquivo.dados.consentimentos).toHaveLength(1);
    const repositorioDestino = novo();
    await repositorioDestino.importarArquivo(arquivo);
    expect(
      (await repositorioDestino.lerDadosDoDiario()).consentimentos,
    ).toEqual([]);
  });

  it('falha no meio não deixa nada gravado e o erro não traz conteúdo', async () => {
    const repositorioOrigem = novo();
    await popular(repositorioOrigem);
    const arquivo = pelaRede(
      await repositorioOrigem.exportarDiario(EXPORTADO_EM),
    );
    const repositorioDestino = novo();
    const tabelasDoDestino = tabelas(repositorioDestino);
    jest
      .spyOn(tabelasDoDestino.analise!, 'bulkAdd')
      .mockRejectedValue(new Error('texto ficticio secreto'));
    const erro = await repositorioDestino
      .importarArquivo(arquivo)
      .catch((falha: Error) => falha);
    expect(erro).toBeInstanceOf(Error);
    expect((erro as Error).message).not.toContain('secreto');
    jest.restoreAllMocks();
    expect(await repositorioDestino.lerDadosDoDiario()).toEqual(
      await novo().lerDadosDoDiario(),
    );
  });

  it('erro real do Dexie (chave repetida) desfaz tudo', async () => {
    const repositorioOrigem = novo();
    await popular(repositorioOrigem);
    const arquivo = pelaRede(
      await repositorioOrigem.exportarDiario(EXPORTADO_EM),
    );
    arquivo.dados.analises.push(arquivo.dados.analises[0]!); // id repetido dentro do arquivo
    const repositorioDestino = novo();
    await expect(repositorioDestino.importarArquivo(arquivo)).rejects.toThrow(
      'importacao falhou: nada foi gravado',
    );
    expect(await repositorioDestino.lerDadosDoDiario()).toEqual(
      await novo().lerDadosDoDiario(),
    );
  });

  it('nunca chama put, bulkPut nem update', async () => {
    const repositorioOrigem = novo();
    await popular(repositorioOrigem);
    const arquivo = pelaRede(
      await repositorioOrigem.exportarDiario(EXPORTADO_EM),
    );
    const repositorioDestino = novo();
    await popular(repositorioDestino);
    const espioes = Object.values(tabelas(repositorioDestino))
      .filter((tabela) => typeof tabela.put === 'function')
      .flatMap((tabela) =>
        ['put', 'bulkPut', 'update'].map((metodo) =>
          jest.spyOn(
            tabela as unknown as Record<string, () => unknown>,
            metodo,
          ),
        ),
      );
    expect(espioes).toHaveLength(21);
    await repositorioDestino.importarArquivo(arquivo);
    await repositorioDestino.importarArquivo(arquivo);
    for (const espiao of espioes) expect(espiao).not.toHaveBeenCalled();
  });

  it('escolha com prazo ruim é recusada e a lista da área segue funcionando', async () => {
    const repositorioOrigem = novo();
    await popular(repositorioOrigem);
    const arquivo = pelaRede(
      await repositorioOrigem.exportarDiario(EXPORTADO_EM),
    );
    const ruim = {
      ...arquivo.dados.registros[0]!,
      id: '019ba86c-0000-7000-8000-000000000001',
      prazo_retorno: 'abc',
    };
    arquivo.dados.registros.push(ruim);
    arquivo.dados.registro_pilares.push({
      registro_id: ruim.id,
      pilar: pilar.codigo,
      parte,
    });
    arquivo.dados.registro_emocoes.push({ registro_id: ruim.id, emocao: leve });
    const repositorioDestino = novo();
    await repositorioDestino.guardarRegistro({
      ...base,
      tipo: 'escolha',
      prazo_retorno: prazo,
    });
    const resultado = await repositorioDestino.importarArquivo(arquivo);
    expect(resultado.recusados).toBe(1);
    const registros = (await repositorioDestino.listarRegistros()).map(
      (item) => item.registro,
    );
    expect(registros.some((registro) => registro.id === ruim.id)).toBe(false);
    expect(() => listaDaArea(registros, [], '2026-02-01')).not.toThrow();
  });

  describe('retorno', () => {
    const arquivoComRetorno = async () => {
      const repositorioOrigem = novo();
      const { escolha } = await popular(repositorioOrigem);
      return {
        arq: pelaRede(await repositorioOrigem.exportarDiario(EXPORTADO_EM)),
        escolha,
      };
    };

    it('escolha no arquivo: entra', async () => {
      const { arq: arquivo } = await arquivoComRetorno();
      const repositorioDestino = novo();
      expect(
        (await repositorioDestino.importarArquivo(arquivo)).recusados,
      ).toBe(0);
      expect(
        (await repositorioDestino.lerDadosDoDiario()).registros.filter(
          (registro) => registro.tipo === 'retorno',
        ),
      ).toHaveLength(1);
    });

    it('escolha só no aparelho: entra', async () => {
      const { arq: arquivo, escolha } = await arquivoComRetorno();
      const repositorioDestino = novo();
      const escolhaDoArquivo = arquivo.dados.registros.find(
        (registro) => registro.id === escolha.registro.id,
      )!;
      await tabelas(repositorioDestino).registro!.add(escolhaDoArquivo);
      arquivo.dados.registros = arquivo.dados.registros.filter(
        (registro) => registro.id !== escolhaDoArquivo.id,
      );
      arquivo.dados.registro_pilares = arquivo.dados.registro_pilares.filter(
        (linha) => linha.registro_id !== escolhaDoArquivo.id,
      );
      arquivo.dados.registro_emocoes = arquivo.dados.registro_emocoes.filter(
        (linha) => linha.registro_id !== escolhaDoArquivo.id,
      );
      const resultado = await repositorioDestino.importarArquivo(arquivo);
      expect(resultado.recusados).toBe(0);
      expect(
        (await repositorioDestino.lerDadosDoDiario()).registros.some(
          (registro) => registro.tipo === 'retorno',
        ),
      ).toBe(true);
    });

    it('escolha do aparelho que já tem retorno: o do arquivo é recusado', async () => {
      const { arq: arquivo } = await arquivoComRetorno();
      const repositorio = novo();
      await repositorio.importarArquivo(arquivo);
      const retornoDoArquivo = arquivo.dados.registros.find(
        (registro) => registro.tipo === 'retorno',
      )!;
      const outro = {
        ...retornoDoArquivo,
        id: '019ba86c-0000-7000-8000-000000000002',
      };
      arquivo.dados.registros = [outro];
      arquivo.dados.registro_pilares = [
        { registro_id: outro.id, pilar: pilar.codigo, parte },
      ];
      arquivo.dados.registro_emocoes = [
        { registro_id: outro.id, emocao: leve },
      ];
      arquivo.dados.analises = [];
      arquivo.dados.consentimentos = [];
      arquivo.dados.preferencias = [];
      const antes = await repositorio.lerDadosDoDiario();
      expect(await repositorio.importarArquivo(arquivo)).toEqual({
        entraram: 0,
        ja_existiam: 0,
        recusados: 1,
      });
      expect(await repositorio.lerDadosDoDiario()).toEqual(antes);
    });

    it('pedido apagado no aparelho não impede o retorno, que fica Com retorno', async () => {
      const { arq: arquivo, escolha } = await arquivoComRetorno();
      const repositorio = novo();
      const escolhaDoArquivo = arquivo.dados.registros.find(
        (registro) => registro.id === escolha.registro.id,
      )!;
      await tabelas(repositorio).registro!.add(escolhaDoArquivo);
      await repositorio.apagarPedidoDeRetorno(escolhaDoArquivo.id);
      arquivo.dados.registros = arquivo.dados.registros.filter(
        (registro) => registro.tipo === 'retorno',
      );
      arquivo.dados.registro_pilares = arquivo.dados.registro_pilares.filter(
        (linha) =>
          arquivo.dados.registros.some(
            (registro) => registro.id === linha.registro_id,
          ),
      );
      arquivo.dados.registro_emocoes = arquivo.dados.registro_emocoes.filter(
        (linha) =>
          arquivo.dados.registros.some(
            (registro) => registro.id === linha.registro_id,
          ),
      );
      arquivo.dados.analises = [];
      arquivo.dados.consentimentos = [];
      arquivo.dados.preferencias = [];
      expect((await repositorio.importarArquivo(arquivo)).entraram).toBe(1);
      const registros = (await repositorio.listarRegistros()).map(
        (item) => item.registro,
      );
      const lista = listaDaArea(
        registros,
        await repositorio.listarMarcas(),
        '2026-02-01',
      );
      expect(lista.com_retorno.map((item) => item.id)).toEqual([
        escolhaDoArquivo.id,
      ]);
    });

    it('marca do arquivo não muda escolha que já está no aparelho', async () => {
      const { arq: arquivo, escolha } = await arquivoComRetorno();
      const repositorio = novo();
      await tabelas(repositorio).registro!.add(
        arquivo.dados.registros.find(
          (registro) => registro.id === escolha.registro.id,
        )!,
      );
      arquivo.dados.pedidos_retorno = [
        {
          escolha_id: escolha.registro.id,
          agora_nao: true,
          pedido_apagado: true,
        },
      ];
      await repositorio.importarArquivo(arquivo);
      expect(await repositorio.listarMarcas()).toEqual([]);
    });

    it('escolha em nenhum dos dois: recusado, sem gravar', async () => {
      const { arq: arquivo, escolha } = await arquivoComRetorno();
      arquivo.dados.registros = arquivo.dados.registros.filter(
        (registro) => registro.id !== escolha.registro.id,
      );
      arquivo.dados.registro_pilares = arquivo.dados.registro_pilares.filter(
        (linha) => linha.registro_id !== escolha.registro.id,
      );
      arquivo.dados.registro_emocoes = arquivo.dados.registro_emocoes.filter(
        (linha) => linha.registro_id !== escolha.registro.id,
      );
      const repositorioDestino = novo();
      expect(
        (await repositorioDestino.importarArquivo(arquivo)).recusados,
      ).toBe(1);
      expect(
        (await repositorioDestino.lerDadosDoDiario()).registros.some(
          (registro) => registro.tipo === 'retorno',
        ),
      ).toBe(false);
    });
  });

  it('reflete nas leituras do app (listas e marcas)', async () => {
    // observarRegistros é um liveQuery sobre listarRegistros; sem teste aqui:
    // o liveQuery mantém o Jest aberto neste ambiente.
    const repositorioOrigem = novo();
    await popular(repositorioOrigem);
    const arquivo = pelaRede(
      await repositorioOrigem.exportarDiario(EXPORTADO_EM),
    );
    const repositorioDestino = novo();
    await repositorioDestino.importarArquivo(arquivo);
    expect(await repositorioDestino.listarRegistros()).toHaveLength(4);
    expect(await repositorioDestino.listarMarcas()).toHaveLength(1);
    expect(await repositorioDestino.listarAnalises()).toHaveLength(1);
    expect(await repositorioDestino.lerPreferencia('pilares_visiveis')).toEqual(
      [pilar.codigo],
    );
  });
});
