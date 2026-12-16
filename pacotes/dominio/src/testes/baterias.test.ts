import { describe, expect, it } from '@jest/globals';
import {
  bateriaDoDia,
  bateriaDoPilar,
  bateriaPrincipal,
  percentuaisExibidos,
  type RegistroDaBateria,
} from '../baterias';

const reg = (
  dia_local: string,
  peso_final: number,
  ...pilares: string[]
): RegistroDaBateria => ({
  dia_local,
  peso_final,
  // 'pilar.parte' define a parte; sem ponto, parte 'x'.
  pilares: pilares.map((p) => {
    const [pilar = '', parte = 'x'] = p.split('.');
    return { pilar, parte };
  }),
});

const HOJE = '2026-06-15';
const PESO = /^peso invalido: esperado numero de 0 a 100$/;
const INVALIDO = /^dia_local inválido: esperado AAAA-MM-DD$/;

describe('bateriaPrincipal', () => {
  it('sem registros é null', () => {
    expect(bateriaPrincipal([], HOJE)).toBeNull();
  });
  it('30 dias atrás pesa metade de hoje: 66,67', () => {
    const v = bateriaPrincipal([reg(HOJE, 100), reg('2026-05-16', 0)], HOJE);
    expect(v).toBeCloseTo(66.6667, 3);
  });
  it('60 dias pesa um quarto; mesma idade dá média simples', () => {
    expect(
      bateriaPrincipal([reg(HOJE, 100), reg('2026-04-16', 0)], HOJE),
    ).toBeCloseTo(80, 5);
    expect(bateriaPrincipal([reg(HOJE, 100), reg(HOJE, 0)], HOJE)).toBeCloseTo(
      50,
      5,
    );
  });
  it('366 dias e virada de fevereiro bissexto', () => {
    expect(
      bateriaPrincipal([reg('2026-06-15', 100), reg('2025-06-14', 0)], HOJE),
    ).toBeCloseTo(100 / (1 + 0.5 ** (366 / 30)), 5);
    expect(
      bateriaPrincipal(
        [reg('2024-03-01', 100), reg('2024-02-28', 0)],
        '2024-03-01',
      ),
    ).toBeCloseTo(100 / (1 + 0.5 ** (2 / 30)), 5);
  });
  it('peso fora de 0 a 100 ou NaN lança erro sem o valor', () => {
    for (const v of [-1, 101, NaN, Infinity]) {
      expect(() => bateriaPrincipal([reg(HOJE, v)], HOJE)).toThrow(PESO);
    }
  });
  it('dia futuro conta como idade 0', () => {
    expect(
      bateriaPrincipal([reg('2026-07-01', 100), reg(HOJE, 0)], HOJE),
    ).toBeCloseTo(50, 5);
  });
  it('conta dias pelo calendário, em ano bissexto', () => {
    const w = 0.5 ** (1 / 30);
    expect(
      bateriaPrincipal(
        [reg('2024-03-01', 100), reg('2024-02-29', 0)],
        '2024-03-01',
      ),
    ).toBeCloseTo(100 / (1 + w), 5);
  });
  it('data inválida lança erro sem o valor', () => {
    expect(() => bateriaPrincipal([reg('2026-02-30', 1)], HOJE)).toThrow(
      INVALIDO,
    );
    expect(() => bateriaPrincipal([reg(HOJE, 1)], 'ontem')).toThrow(INVALIDO);
  });
});

describe('bateriaDoPilar', () => {
  const regs = [
    reg(HOJE, 100, 'trabalho', 'fe'),
    reg(HOJE, 0, 'trabalho'),
    reg(HOJE, 40, 'saude'),
  ];
  it('registro com dois pilares conta nos dois', () => {
    expect(bateriaDoPilar(regs, 'trabalho', HOJE)).toBeCloseTo(50, 5);
    expect(bateriaDoPilar(regs, 'fe', HOJE)).toBeCloseTo(100, 5);
  });
  it('registro com duas partes do mesmo pilar conta uma vez', () => {
    const v = bateriaDoPilar(
      [
        reg(HOJE, 100, 'trabalho.carreira', 'trabalho.salario'),
        reg(HOJE, 0, 'trabalho'),
      ],
      'trabalho',
      HOJE,
    );
    expect(v).toBeCloseTo(50, 5);
  });
  it('pilar sem registros é null', () => {
    expect(bateriaDoPilar(regs, 'familia', HOJE)).toBeNull();
  });
  it('agrupa pelo código, não pelo nome', () => {
    expect(bateriaDoPilar(regs, 'Trabalho', HOJE)).toBeNull();
  });
});

describe('bateriaDoDia', () => {
  const regs = [reg(HOJE, 100), reg(HOJE, 50), reg('2026-06-14', 0)];
  it('média simples dos registros do dia', () => {
    expect(bateriaDoDia(regs, HOJE)).toBe(75);
  });
  it('dia sem registros é null', () => {
    expect(bateriaDoDia(regs, '2026-06-01')).toBeNull();
  });
  it('peso inválido lança erro', () => {
    expect(() => bateriaDoDia([reg(HOJE, NaN)], HOJE)).toThrow(PESO);
  });
  it('dia_local inválido num registro lança como na principal', () => {
    expect(() => bateriaDoDia([reg('2026-02-30', 1)], HOJE)).toThrow(INVALIDO);
  });
  it('dia inválido lança erro', () => {
    expect(() => bateriaDoDia(regs, '2026-13-01')).toThrow(INVALIDO);
  });
});

describe('percentuaisExibidos', () => {
  it('soma 100 nos dois lados do arredondamento', () => {
    for (const leve of [66.5, 33.5, 0, 100, 49.49, 50.5, 66.6667]) {
      const p = percentuaisExibidos(leve);
      expect(p).not.toBeNull();
      expect(Number.isInteger(p?.leve)).toBe(true);
      expect((p?.leve ?? 0) + (p?.pesado ?? 0)).toBe(100);
    }
    expect(percentuaisExibidos(66.5)).toEqual({ leve: 67, pesado: 33 });
    expect(percentuaisExibidos(33.5)).toEqual({ leve: 34, pesado: 66 });
  });
  it('extremos 0 e 100', () => {
    expect(percentuaisExibidos(0)).toEqual({ leve: 0, pesado: 100 });
    expect(percentuaisExibidos(100)).toEqual({ leve: 100, pesado: 0 });
  });
  it('fora de 0 a 100 ou NaN lança erro sem o valor', () => {
    for (const v of [-0.6, 100.5, NaN]) {
      expect(() => percentuaisExibidos(v)).toThrow(PESO);
    }
  });
  it('null segue null', () => {
    expect(percentuaisExibidos(null)).toBeNull();
  });
});
