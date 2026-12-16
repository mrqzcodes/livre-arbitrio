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
const pilares = ['r1', 'r2', 'r3'].map((registro_id) => ({
  registro_id,
  pilar: 'saude',
  parte: 'saude.corpo',
}));
const emocoes = ['r1', 'r2', 'r3'].map((registro_id) => ({
  registro_id,
  emocao: 'calma',
}));

const dados = (): DadosDoDiario => ({
  registros: [
    base('r1', 'escolha', { prazo_retorno: '7_dias' }),
    base('r2', 'vivencia'),
    base('r3', 'retorno', { escolha_id: 'r1' }),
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
  const a = JSON.parse(
    JSON.stringify(montarArquivo(dados(), '2026-11-28T12:00:00Z')),
  );
  a.versao_formato = versao;
  a.dados.pedidos_retorno = marcas;
  return validarArquivo(a);
};

const plano = (marcas: unknown, guardados: IdsGuardados = nenhum) => {
  const v = comMarcas(marcas);
  if (!v.valido) throw new Error('arquivo inválido');
  return planejarImportacao(v.arquivo, guardados);
};

describe('marcas do pedido de retorno (DA-06)', () => {
  it('o arquivo montado traz as marcas, na versão 2', () => {
    const d = { ...dados(), pedidos_retorno: [marca('r1')] };
    const a = montarArquivo(d, '2026-11-28T12:00:00Z');
    expect(a.versao_formato).toBe(2);
    expect(a.dados.pedidos_retorno).toEqual([marca('r1')]);
  });

  it('aceita versão 1 sem a tabela e versão 2; recusa outras', () => {
    const v1 = JSON.parse(JSON.stringify(montarArquivo(dados(), 'x')));
    v1.versao_formato = 1;
    delete v1.dados.pedidos_retorno;
    const r = validarArquivo(v1);
    expect(r.valido && r.arquivo.dados.pedidos_retorno).toEqual([]);
    expect(comMarcas([], 2).valido).toBe(true);
    expect(comMarcas([], 3).valido).toBe(false);
    expect(comMarcas([], 0).valido).toBe(false);
  });

  it('versão 1 importa registros e análises como antes', () => {
    const v1 = JSON.parse(JSON.stringify(montarArquivo(dados(), 'x')));
    v1.versao_formato = 1;
    delete v1.dados.pedidos_retorno;
    const r = validarArquivo(v1);
    if (!r.valido) throw new Error('arquivo inválido');
    const p = planejarImportacao(r.arquivo, nenhum);
    expect(p.contagem).toEqual({ entraram: 3, ja_existiam: 0, recusados: 0 });
    expect(p.pedidos_retorno).toEqual([]);
  });

  it('tabela que não é lista invalida o arquivo', () => {
    expect(comMarcas({ a: 1 }).valido).toBe(false);
  });

  it('marca da escolha do mesmo arquivo entra; fora das contagens', () => {
    const p = plano([marca('r1', true, true)]);
    expect(p.pedidos_retorno).toEqual([marca('r1', true, true)]);
    expect(p.contagem).toEqual({ entraram: 3, ja_existiam: 0, recusados: 0 });
  });

  it('marca de escolha que já está no aparelho não entra (DA-07)', () => {
    const idsGuardados = { ...nenhum, registros: ['r1'], escolhas: ['r1'] };
    expect(plano([marca('r1')], idsGuardados).pedidos_retorno).toEqual([]);
  });

  it('marca de escolha nova com marca órfã no aparelho não entra', () => {
    expect(
      plano([marca('r1')], { ...nenhum, marcas: ['r1'] }).pedidos_retorno,
    ).toEqual([]);
  });

  it('marca repetida no arquivo: só a primeira', () => {
    const p = plano([marca('r1', true, false), marca('r1', false, true)]);
    expect(p.pedidos_retorno).toEqual([marca('r1', true, false)]);
  });

  it('marca inválida ou sem escolha é ignorada em silêncio', () => {
    const p = plano([
      marca('r2'),
      marca('r3'),
      marca('nao-existe'),
      { escolha_id: 'r1', agora_nao: 'sim', pedido_apagado: false },
      { escolha_id: '', agora_nao: true, pedido_apagado: false },
      { escolha_id: 'r1', agora_nao: true },
      'texto',
      null,
    ]);
    expect(p.pedidos_retorno).toEqual([]);
    expect(p.contagem.recusados).toBe(0);
  });

  it('marca de escolha recusada na importação não entra', () => {
    const v = comMarcas([marca('r1')]);
    if (!v.valido) throw new Error('arquivo inválido');
    v.arquivo.dados.registros[0]!.dia_local = '2026-02-30';
    const p = planejarImportacao(v.arquivo, nenhum);
    expect(p.pedidos_retorno).toEqual([]);
    expect(p.contagem.recusados).toBeGreaterThan(0);
  });

  it('preferências, consentimentos e marcas não entram nas contagens', () => {
    const v = comMarcas([marca('r1')]);
    if (!v.valido) throw new Error('arquivo inválido');
    v.arquivo.dados.preferencias = [
      { chave: 'boas_vindas_vista', valor: true },
    ];
    const p = planejarImportacao(v.arquivo, nenhum);
    expect(p.preferencias).toHaveLength(1);
    expect(p.pedidos_retorno).toHaveLength(1);
    expect(p.contagem).toEqual({ entraram: 3, ja_existiam: 0, recusados: 0 });
  });
});
