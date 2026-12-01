import { describe, expect, it } from '@jest/globals';
import {
  dataDoRetorno,
  idsParaApagar,
  pedidoPendente,
  selecaoInicialDoRetorno,
  type RegistroMinimo,
} from './escolhas-e-retornos';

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
    const dataRuim = /^dia_local inválido: esperado AAAA-MM-DD$/;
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

describe('pedidoPendente', () => {
  it('não pende antes da data', () => {
    expect(pedidoPendente(escolha, [escolha], '2026-11-07')).toBe(false);
  });
  it('pende no dia', () => {
    expect(pedidoPendente(escolha, [escolha], '2026-11-08')).toBe(true);
  });
  it('pende depois da data', () => {
    expect(pedidoPendente(escolha, [escolha], '2026-12-30')).toBe(true);
  });
  it('não pende com retorno feito', () => {
    expect(pedidoPendente(escolha, [escolha, retorno], '2026-11-08')).toBe(
      false,
    );
  });
  it('retorno de outra escolha não conta', () => {
    const outro = { ...retorno, escolha_id: 'e2' };
    expect(pedidoPendente(escolha, [escolha, outro], '2026-11-08')).toBe(true);
  });
  it('só escolha com prazo pende', () => {
    expect(pedidoPendente(vivencia, [vivencia], '2026-12-01')).toBe(false);
  });
  it('escolha sem prazo_retorno não pende', () => {
    const semPrazo = { ...escolha, prazo_retorno: null };
    expect(pedidoPendente(semPrazo, [semPrazo], '2026-12-01')).toBe(false);
  });
  it('hoje inválido lança erro', () => {
    expect(() => pedidoPendente(escolha, [escolha], '2026-1-5')).toThrow(
      /^dia_local inválido: esperado AAAA-MM-DD$/,
    );
  });
  it('dia_local inválido na escolha lança erro', () => {
    const ruim = { ...escolha, dia_local: '2026-02-30' };
    expect(() => pedidoPendente(ruim, [ruim], '2026-12-01')).toThrow(
      /^dia_local inválido: esperado AAAA-MM-DD$/,
    );
  });
  it('duas escolhas: só a sem retorno pende', () => {
    const e2 = { ...escolha, id: 'e2' };
    const lista = [escolha, e2, retorno];
    expect(pedidoPendente(escolha, lista, '2026-11-08')).toBe(false);
    expect(pedidoPendente(e2, lista, '2026-11-08')).toBe(true);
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
