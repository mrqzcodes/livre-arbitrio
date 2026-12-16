import { describe, expect, it } from '@jest/globals';
import {
  montarArquivo,
  planejarImportacao,
  validarArquivo,
  type DadosDoDiario,
  type IdsGuardados,
} from '../exportacao';

const base = (
  id: string,
  tipo: 'vivencia' | 'escolha' | 'retorno',
  extra = {},
) => ({
  id,
  criado_em: '2026-11-20T10:00:00Z',
  dia_local: '2026-11-20',
  tipo,
  texto: 'texto fictício',
  ...extra,
});
const pilares = [
  '00000000-0000-7000-8000-000000000001',
  '00000000-0000-7000-8000-000000000002',
  '00000000-0000-7000-8000-000000000003',
].map((registro_id) => ({
  registro_id,
  pilar: 'saude',
  parte: 'saude.corpo',
}));
const emocoes = [
  '00000000-0000-7000-8000-000000000001',
  '00000000-0000-7000-8000-000000000002',
  '00000000-0000-7000-8000-000000000003',
].map((registro_id) => ({
  registro_id,
  emocao: 'calma',
}));

const dados = (): DadosDoDiario => ({
  registros: [
    base('00000000-0000-7000-8000-000000000001', 'escolha', {
      prazo_retorno: '7_dias',
    }),
    base('00000000-0000-7000-8000-000000000002', 'vivencia'),
    base('00000000-0000-7000-8000-000000000003', 'retorno', {
      escolha_id: '00000000-0000-7000-8000-000000000001',
    }),
  ],
  registro_pilares: pilares,
  registro_emocoes: emocoes,
  analises: [],
  consentimentos: [],
  preferencias: [],
  pedidos_retorno: [],
});

const nenhum: IdsGuardados = {
  registros: [],
  analises: [],
  escolhas: [],
  preferencias: [],
};

const marca = (
  escolha_id: string,
  agora_nao = true,
  pedido_apagado = false,
) => ({
  escolha_id,
  agora_nao,
  pedido_apagado,
});

const comMarcas = (marcas: unknown, versao = 2) => {
  const arquivoBruto = JSON.parse(
    JSON.stringify(montarArquivo(dados(), '2026-11-28T12:00:00Z')),
  );
  arquivoBruto.versao_formato = versao;
  arquivoBruto.dados.pedidos_retorno = marcas;
  return validarArquivo(arquivoBruto);
};

const plano = (marcas: unknown, guardados: IdsGuardados = nenhum) => {
  const validacao = comMarcas(marcas);
  if (!validacao.valido) throw new Error('arquivo inválido');
  return planejarImportacao(validacao.arquivo, guardados, new Set<string>());
};

describe('marcas do pedido de retorno (DA-06)', () => {
  it('o arquivo montado traz as marcas, na versão 2', () => {
    const dadosComMarca = {
      ...dados(),
      pedidos_retorno: [marca('00000000-0000-7000-8000-000000000001')],
    };
    const arquivo = montarArquivo(dadosComMarca, '2026-11-28T12:00:00Z');
    expect(arquivo.versao_formato).toBe(2);
    expect(arquivo.dados.pedidos_retorno).toEqual([
      marca('00000000-0000-7000-8000-000000000001'),
    ]);
  });

  it('aceita versão 1 sem a tabela e versão 2; recusa outras', () => {
    const arquivoDaVersao1 = JSON.parse(
      JSON.stringify(montarArquivo(dados(), 'x')),
    );
    arquivoDaVersao1.versao_formato = 1;
    delete arquivoDaVersao1.dados.pedidos_retorno;
    const validacao = validarArquivo(arquivoDaVersao1);
    expect(validacao.valido && validacao.arquivo.dados.pedidos_retorno).toEqual(
      [],
    );
    expect(comMarcas([], 2).valido).toBe(true);
    expect(comMarcas([], 3).valido).toBe(false);
    expect(comMarcas([], 0).valido).toBe(false);
  });

  it('versão 1 importa registros e análises como antes', () => {
    const arquivoDaVersao1 = JSON.parse(
      JSON.stringify(montarArquivo(dados(), 'x')),
    );
    arquivoDaVersao1.versao_formato = 1;
    delete arquivoDaVersao1.dados.pedidos_retorno;
    const validacao = validarArquivo(arquivoDaVersao1);
    if (!validacao.valido) throw new Error('arquivo inválido');
    const planoDaImportacao = planejarImportacao(
      validacao.arquivo,
      nenhum,
      new Set<string>(),
    );
    expect(planoDaImportacao.contagem).toEqual({
      entraram: 3,
      ja_existiam: 0,
      recusados: 0,
    });
    expect(planoDaImportacao.pedidos_retorno).toEqual([]);
  });

  it('tabela que não é lista invalida o arquivo', () => {
    expect(comMarcas({ a: 1 }).valido).toBe(false);
  });

  it('marca da escolha do mesmo arquivo entra; fora das contagens', () => {
    const planoDaImportacao = plano([
      marca('00000000-0000-7000-8000-000000000001', true, true),
    ]);
    expect(planoDaImportacao.pedidos_retorno).toEqual([
      marca('00000000-0000-7000-8000-000000000001', true, true),
    ]);
    expect(planoDaImportacao.contagem).toEqual({
      entraram: 3,
      ja_existiam: 0,
      recusados: 0,
    });
  });

  it('marca de escolha que já está no aparelho não entra (DA-07)', () => {
    const idsGuardados = {
      ...nenhum,
      registros: ['00000000-0000-7000-8000-000000000001'],
      escolhas: ['00000000-0000-7000-8000-000000000001'],
    };
    expect(
      plano([marca('00000000-0000-7000-8000-000000000001')], idsGuardados)
        .pedidos_retorno,
    ).toEqual([]);
  });

  it('marca de escolha nova com marca órfã no aparelho não entra', () => {
    expect(
      plano([marca('00000000-0000-7000-8000-000000000001')], {
        ...nenhum,
        marcas: ['00000000-0000-7000-8000-000000000001'],
      }).pedidos_retorno,
    ).toEqual([]);
  });

  it('marca repetida no arquivo: só a primeira', () => {
    const planoDaImportacao = plano([
      marca('00000000-0000-7000-8000-000000000001', true, false),
      marca('00000000-0000-7000-8000-000000000001', false, true),
    ]);
    expect(planoDaImportacao.pedidos_retorno).toEqual([
      marca('00000000-0000-7000-8000-000000000001', true, false),
    ]);
  });

  it('marca inválida ou sem escolha é ignorada em silêncio', () => {
    const planoDaImportacao = plano([
      marca('00000000-0000-7000-8000-000000000002'),
      marca('00000000-0000-7000-8000-000000000003'),
      marca('nao-existe'),
      {
        escolha_id: '00000000-0000-7000-8000-000000000001',
        agora_nao: 'sim',
        pedido_apagado: false,
      },
      { escolha_id: '', agora_nao: true, pedido_apagado: false },
      { escolha_id: '00000000-0000-7000-8000-000000000001', agora_nao: true },
      'texto',
      null,
    ]);
    expect(planoDaImportacao.pedidos_retorno).toEqual([]);
    expect(planoDaImportacao.contagem.recusados).toBe(0);
  });

  it('marca de escolha recusada na importação não entra', () => {
    const validacao = comMarcas([
      marca('00000000-0000-7000-8000-000000000001'),
    ]);
    if (!validacao.valido) throw new Error('arquivo inválido');
    validacao.arquivo.dados.registros[0]!.dia_local = '2026-02-30';
    const planoDaImportacao = planejarImportacao(
      validacao.arquivo,
      nenhum,
      new Set<string>(),
    );
    expect(planoDaImportacao.pedidos_retorno).toEqual([]);
    expect(planoDaImportacao.contagem.recusados).toBeGreaterThan(0);
  });

  it('preferências, consentimentos e marcas não entram nas contagens', () => {
    const validacao = comMarcas([
      marca('00000000-0000-7000-8000-000000000001'),
    ]);
    if (!validacao.valido) throw new Error('arquivo inválido');
    validacao.arquivo.dados.preferencias = [
      { chave: 'boas_vindas_vista', valor: true },
    ];
    const planoDaImportacao = planejarImportacao(
      validacao.arquivo,
      nenhum,
      new Set<string>(),
    );
    expect(planoDaImportacao.preferencias).toHaveLength(1);
    expect(planoDaImportacao.pedidos_retorno).toHaveLength(1);
    expect(planoDaImportacao.contagem).toEqual({
      entraram: 3,
      ja_existiam: 0,
      recusados: 0,
    });
  });
});
