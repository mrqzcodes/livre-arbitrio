import { describe, expect, it } from '@jest/globals';
import { CATALOGO } from '../catalogo';
import {
  dataDoRetorno,
  idsParaApagar,
  listaDaArea,
  pedidoDeMeuDiario,
  podeReceberRetorno,
  selecaoInicialDoRetorno,
  situacaoDaEscolha,
  type MarcaDaEscolha,
  type RegistroMinimo,
} from '../escolhas-e-retornos';

describe('dataDoRetorno', () => {
  it.each([
    ['2026-11-30', '3_meses', '2027-02-28'],
    ['2027-11-30', '3_meses', '2028-02-29'],
    ['2028-02-29', '3_meses', '2028-05-29'],
    ['2026-01-31', '3_meses', '2026-04-30'],
    ['2026-11-15', '3_meses', '2027-02-15'],
    ['2026-08-31', '3_meses', '2026-11-30'],
    ['2026-12-31', '3_meses', '2027-03-31'],
    ['2026-09-30', '3_meses', '2026-12-30'],
    ['2026-12-31', '7_dias', '2027-01-07'],
    ['2026-12-31', '30_dias', '2027-01-30'],
    ['2028-02-29', '30_dias', '2028-03-30'],
    ['2028-02-29', '7_dias', '2028-03-07'],
    ['2026-02-28', '7_dias', '2026-03-07'],
    ['2028-02-28', '7_dias', '2028-03-06'],
  ])('%s + %s = %s', (dia, prazo, esperado) => {
    expect(dataDoRetorno(dia, prazo)).toBe(esperado);
  });

  it('rejeita entrada inválida', () => {
    expect(() => dataDoRetorno('2026-02-30', '7_dias')).toThrow(dataRuim);
    expect(() => dataDoRetorno('26-01-01', '7_dias')).toThrow(dataRuim);
    expect(() => dataDoRetorno('2026-01-01', '1_dia')).toThrow(
      /^prazo inválido$/,
    );
  });
});

const escolha: RegistroMinimo = {
  id: 'e1',
  tipo: 'escolha',
  dia_local: '2026-11-01',
  prazo_retorno: '7_dias',
};
const retorno: RegistroMinimo = {
  id: 'r1',
  tipo: 'retorno',
  dia_local: '2026-11-08',
  escolha_id: 'e1',
};
const vivencia: RegistroMinimo = {
  id: 'v1',
  tipo: 'vivencia',
  dia_local: '2026-11-01',
};

const sem: MarcaDaEscolha[] = [];
const marca = (
  escolha_id: string,
  p: Partial<MarcaDaEscolha> = {},
): MarcaDaEscolha => ({
  escolha_id,
  agora_nao: false,
  pedido_apagado: false,
  ...p,
});
const sit = (
  e: RegistroMinimo,
  regs: RegistroMinimo[],
  hoje: string,
  marcas = sem,
) => situacaoDaEscolha(e, regs, marcas, hoje);
const dataRuim = /^dia_local inválido: esperado AAAA-MM-DD$/;

describe('situacaoDaEscolha', () => {
  it('antes do prazo no dia anterior', () => {
    expect(sit(escolha, [escolha], '2026-11-07')).toBe('antes_do_prazo');
  });
  it('aguardando no dia exato', () => {
    expect(sit(escolha, [escolha], '2026-11-08')).toBe('aguardando');
  });
  it('aguardando depois, sem data para acabar', () => {
    expect(sit(escolha, [escolha], '2030-01-01')).toBe('aguardando');
  });
  it('com retorno depois do prazo', () => {
    expect(sit(escolha, [escolha, retorno], '2026-11-08')).toBe('com_retorno');
  });
  it('com retorno antes do prazo', () => {
    const antes = { ...retorno, dia_local: '2026-11-03' };
    expect(sit(escolha, [escolha, antes], '2026-11-03')).toBe('com_retorno');
  });
  it('pedido apagado: sem retorno', () => {
    const m = [marca('e1', { pedido_apagado: true })];
    expect(sit(escolha, [escolha], '2026-11-02', m)).toBe('sem_retorno');
    expect(sit(escolha, [escolha], '2026-12-02', m)).toBe('sem_retorno');
  });
  it('retorno ligado vence o pedido apagado', () => {
    const m = [marca('e1', { pedido_apagado: true })];
    expect(sit(escolha, [escolha, retorno], '2026-11-08', m)).toBe(
      'com_retorno',
    );
  });
  it('retorno apagado antes do prazo volta a antes_do_prazo', () => {
    const antes = { ...retorno, dia_local: '2026-11-05' };
    expect(sit(escolha, [escolha, antes], '2026-11-05')).toBe('com_retorno');
    expect(sit(escolha, [escolha], '2026-11-05')).toBe('antes_do_prazo');
  });
  it('retorno apagado depois do prazo volta a aguardando', () => {
    const depois = { ...retorno, dia_local: '2026-11-20' };
    expect(sit(escolha, [escolha, depois], '2026-11-20')).toBe('com_retorno');
    expect(sit(escolha, [escolha], '2026-11-20')).toBe('aguardando');
  });
  it('retorno de outra escolha não conta', () => {
    const outro = { ...retorno, escolha_id: 'e2' };
    expect(sit(escolha, [escolha, outro], '2026-11-08')).toBe('aguardando');
  });
  it('marca de outra escolha não conta', () => {
    const m = [marca('e2', { pedido_apagado: true })];
    expect(sit(escolha, [escolha], '2026-11-08', m)).toBe('aguardando');
  });
  it('"Agora não" não muda a situação', () => {
    const m = [marca('e1', { agora_nao: true })];
    expect(sit(escolha, [escolha], '2026-11-08', m)).toBe('aguardando');
  });
  it.each([
    ['7_dias', '2026-11-08', '2026-11-07'],
    ['30_dias', '2026-12-01', '2026-11-30'],
    ['3_meses', '2027-02-01', '2027-01-31'],
  ])('prazo %s: aguardando em %s, antes em %s', (prazo, data, antes) => {
    const e = { ...escolha, prazo_retorno: prazo };
    expect(sit(e, [e], antes)).toBe('antes_do_prazo');
    expect(sit(e, [e], data)).toBe('aguardando');
  });
  it('fim de mês e ano bissexto', () => {
    const e = { ...escolha, dia_local: '2027-11-30', prazo_retorno: '3_meses' };
    expect(sit(e, [e], '2028-02-28')).toBe('antes_do_prazo');
    expect(sit(e, [e], '2028-02-29')).toBe('aguardando');
  });
  it('rejeita vivência, escolha sem prazo e datas inválidas', () => {
    expect(() => sit(vivencia, [vivencia], '2026-12-01')).toThrow(
      /^registro não é escolha$/,
    );
    const semPrazo = { ...escolha, prazo_retorno: null };
    expect(() => sit(semPrazo, [semPrazo], '2026-12-01')).toThrow(
      /^escolha sem prazo_retorno$/,
    );
    expect(() => sit(escolha, [escolha], '2026-1-5')).toThrow(dataRuim);
    const ruim = { ...escolha, dia_local: '2026-02-30' };
    expect(() => sit(ruim, [ruim], '2026-12-01')).toThrow(dataRuim);
  });
});

describe('podeReceberRetorno', () => {
  it.each([
    ['antes_do_prazo', true],
    ['aguardando', true],
    ['com_retorno', false],
    ['sem_retorno', false],
  ] as const)('%s: %s', (s, esperado) => {
    expect(podeReceberRetorno(s)).toBe(esperado);
  });
});

const esc = (
  id: string,
  dia_local: string,
  criado_em: string,
): RegistroMinimo => ({
  id,
  tipo: 'escolha',
  dia_local,
  prazo_retorno: '7_dias',
  criado_em,
});
const ret = (id: string, escolha_id: string): RegistroMinimo => ({
  id,
  tipo: 'retorno',
  dia_local: '2026-12-01',
  escolha_id,
});
const ids = (l: RegistroMinimo[]) => l.map((r) => r.id);

describe('listaDaArea', () => {
  it('agrupa e ordena cada seção', () => {
    const regs = [
      vivencia,
      // aguardando: retorno em 11-08 (a), 11-08 (b, criada depois), 11-05 (c)
      esc('a', '2026-11-01', '2026-11-01T10:00:00Z'),
      esc('b', '2026-11-01', '2026-11-01T11:00:00Z'),
      esc('c', '2026-10-29', '2026-10-29T10:00:00Z'),
      // antes do prazo: 12-20 (d), 12-10 (e), 12-10 (f, criada depois)
      esc('d', '2026-12-13', '2026-12-13T10:00:00Z'),
      esc('e', '2026-12-03', '2026-12-03T10:00:00Z'),
      esc('f', '2026-12-03', '2026-12-03T12:00:00Z'),
      // com retorno
      esc('g', '2026-10-01', '2026-10-01T10:00:00Z'),
      esc('h', '2026-10-05', '2026-10-05T10:00:00Z'),
      esc('i', '2026-10-05', '2026-10-05T12:00:00Z'),
      ret('r1', 'g'),
      ret('r2', 'h'),
      ret('r3', 'i'),
      // sem retorno
      esc('j', '2026-09-01', '2026-09-01T10:00:00Z'),
      esc('k', '2026-09-20', '2026-09-20T10:00:00Z'),
    ];
    const m = [
      marca('j', { pedido_apagado: true }),
      marca('k', { pedido_apagado: true }),
    ];
    const l = listaDaArea(regs, m, '2026-12-05');
    expect(ids(l.aguardando)).toEqual(['c', 'a', 'b']);
    expect(ids(l.antes_do_prazo)).toEqual(['e', 'f', 'd']);
    expect(ids(l.com_retorno)).toEqual(['i', 'h', 'g']);
    expect(ids(l.sem_retorno)).toEqual(['k', 'j']);
  });
  it('escolha sem prazo e sem retorno é ignorada', () => {
    const semPrazo = { ...escolha, prazo_retorno: null };
    const l = listaDaArea([semPrazo], sem, '2026-12-05');
    expect(Object.values(l).flat()).toEqual([]);
  });
  it('escolha com retorno e sem prazo entra em com_retorno', () => {
    const semPrazo = { ...escolha, prazo_retorno: null };
    const l = listaDaArea([semPrazo, retorno], sem, '2026-12-05');
    expect(ids(l.com_retorno)).toEqual(['e1']);
  });
  it('área vazia', () => {
    expect(listaDaArea([vivencia], sem, '2026-12-05')).toEqual({
      aguardando: [],
      antes_do_prazo: [],
      com_retorno: [],
      sem_retorno: [],
    });
  });
});

describe('pedidoDeMeuDiario', () => {
  const a = esc('a', '2026-11-01', '2026-11-01T10:00:00Z');
  const b = esc('b', '2026-11-05', '2026-11-05T10:00:00Z');
  const c = esc('c', '2026-11-10', '2026-11-10T10:00:00Z');
  const hoje = '2026-12-01';
  const agoraNao = (...x: string[]) =>
    x.map((id) => marca(id, { agora_nao: true }));

  it('sem escolha aguardando, sem cartão', () => {
    expect(pedidoDeMeuDiario([vivencia], sem, hoje)).toBeNull();
    expect(pedidoDeMeuDiario([a], sem, '2026-11-07')).toBeNull();
    expect(pedidoDeMeuDiario([a, ret('r', 'a')], sem, hoje)).toBeNull();
  });
  it('uma aguardando', () => {
    expect(pedidoDeMeuDiario([a], sem, hoje)).toEqual({
      escolha: a,
      outras: 0,
    });
  });
  it('uma aguardando com "Agora não": sem cartão', () => {
    expect(pedidoDeMeuDiario([a], agoraNao('a'), hoje)).toBeNull();
  });
  it('duas: a mais antiga aparece; "Agora não" mostra a outra', () => {
    expect(pedidoDeMeuDiario([b, a], sem, hoje)).toEqual({
      escolha: a,
      outras: 1,
    });
    expect(pedidoDeMeuDiario([b, a], agoraNao('a'), hoje)).toEqual({
      escolha: b,
      outras: 1,
    });
  });
  it('três: "Agora não" avança e a contagem inclui as marcadas', () => {
    const regs = [c, b, a];
    expect(pedidoDeMeuDiario(regs, sem, hoje)).toEqual({
      escolha: a,
      outras: 2,
    });
    expect(pedidoDeMeuDiario(regs, agoraNao('a'), hoje)).toEqual({
      escolha: b,
      outras: 2,
    });
    expect(pedidoDeMeuDiario(regs, agoraNao('a', 'b'), hoje)).toEqual({
      escolha: c,
      outras: 2,
    });
    expect(pedidoDeMeuDiario(regs, agoraNao('a', 'b', 'c'), hoje)).toBeNull();
  });
  it('pedido apagado e antes do prazo não entram', () => {
    const m = [marca('a', { pedido_apagado: true })];
    expect(pedidoDeMeuDiario([a, b], m, hoje)).toEqual({
      escolha: b,
      outras: 0,
    });
    expect(pedidoDeMeuDiario([a, b], sem, '2026-11-08')).toEqual({
      escolha: a,
      outras: 0,
    });
  });
  it('retorno apagado: sem retorno e sem marca, o cartão volta', () => {
    expect(pedidoDeMeuDiario([a, ret('r', 'a')], sem, hoje)).toBeNull();
    expect(pedidoDeMeuDiario([a], sem, hoje)?.escolha).toBe(a);
  });
});

describe('selecaoInicialDoRetorno', () => {
  it('copia sem compartilhar referência', () => {
    const origem = {
      pilares: [{ pilar: 'a', parte: 'b' }],
      emocoes: [{ emocao: 'c', intensidade: 'd' }, { emocao: 'e' }],
    };
    const copia = selecaoInicialDoRetorno(origem);
    expect(copia).toEqual(origem);
    expect(copia).not.toBe(origem);
    expect(copia.pilares).not.toBe(origem.pilares);
    expect(copia.pilares[0]).not.toBe(origem.pilares[0]);
    expect(copia.emocoes[0]).not.toBe(origem.emocoes[0]);
    copia.pilares[0]!.parte = 'x';
    copia.emocoes[0]!.intensidade = 'z';
    copia.emocoes.push({ emocao: 'y' });
    expect(origem.emocoes[0]!.intensidade).toBe('d');
    expect(origem.pilares[0]!.parte).toBe('b');
    expect(origem.emocoes).toHaveLength(2);
  });
  it('sai na ordem do catálogo', () => {
    const [p1, p2] = CATALOGO.pilares;
    const [e1, e2] = CATALOGO.emocoes;
    const r = selecaoInicialDoRetorno({
      pilares: [
        { pilar: p2!.codigo, parte: p2!.partes[0]!.codigo },
        { pilar: p1!.codigo, parte: p1!.partes[0]!.codigo },
      ],
      emocoes: [
        { emocao: e2!.codigo },
        { emocao: e1!.codigo, intensidade: 'x' },
      ],
    });
    expect(r.pilares.map((p) => p.pilar)).toEqual([p1!.codigo, p2!.codigo]);
    expect(r.emocoes.map((e) => e.emocao)).toEqual([e1!.codigo, e2!.codigo]);
  });
});

describe('idsParaApagar', () => {
  const todos = [vivencia, escolha, retorno];
  it('escolha com retorno', () => {
    expect(idsParaApagar(escolha, todos)).toEqual(['e1', 'r1']);
  });
  it('escolha sem retorno', () => {
    expect(idsParaApagar(escolha, [vivencia, escolha])).toEqual(['e1']);
  });
  it('retornos de duas escolhas: só o ligado', () => {
    const e2 = { ...escolha, id: 'e2' };
    const r2 = { ...retorno, id: 'r2', escolha_id: 'e2' };
    expect(idsParaApagar(escolha, [escolha, e2, retorno, r2])).toEqual([
      'e1',
      'r1',
    ]);
    expect(idsParaApagar(e2, [escolha, e2, retorno, r2])).toEqual(['e2', 'r2']);
  });
  it('registro comum', () => {
    expect(idsParaApagar(vivencia, todos)).toEqual(['v1']);
  });
  it('retorno apaga só ele', () => {
    expect(idsParaApagar(retorno, todos)).toEqual(['r1']);
  });
});
