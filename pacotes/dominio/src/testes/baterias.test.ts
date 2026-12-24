import { describe, expect, it } from '@jest/globals';
import {
  bateriaDoDia,
  bateriaDoPilar,
  bateriaPrincipal,
  percentuaisExibidos,
  type RegistroDaBateria,
} from '../baterias';

const registroDaBateria = (
  dia_local: string,
  peso_final: number,
  ...pilares: string[]
): RegistroDaBateria => ({
  dia_local,
  peso_final,
  // 'pilar.parte' define a parte; sem ponto, parte 'x'.
  pilares: pilares.map((textoDoPilar) => {
    const [pilar = '', parte = 'x'] = textoDoPilar.split('.');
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
    const bateria = bateriaPrincipal(
      [registroDaBateria(HOJE, 100), registroDaBateria('2026-05-16', 0)],
      HOJE,
    );
    expect(bateria).toBeCloseTo(66.6667, 3);
  });
  it('60 dias pesa um quarto; mesma idade dá média simples', () => {
    expect(
      bateriaPrincipal(
        [registroDaBateria(HOJE, 100), registroDaBateria('2026-04-16', 0)],
        HOJE,
      ),
    ).toBeCloseTo(80, 5);
    expect(
      bateriaPrincipal(
        [registroDaBateria(HOJE, 100), registroDaBateria(HOJE, 0)],
        HOJE,
      ),
    ).toBeCloseTo(50, 5);
  });
  it('366 dias e virada de fevereiro bissexto', () => {
    expect(
      bateriaPrincipal(
        [
          registroDaBateria('2026-06-15', 100),
          registroDaBateria('2025-06-14', 0),
        ],
        HOJE,
      ),
    ).toBeCloseTo(100 / (1 + 0.5 ** (366 / 30)), 5);
    expect(
      bateriaPrincipal(
        [
          registroDaBateria('2024-03-01', 100),
          registroDaBateria('2024-02-28', 0),
        ],
        '2024-03-01',
      ),
    ).toBeCloseTo(100 / (1 + 0.5 ** (2 / 30)), 5);
  });
  it('peso fora de 0 a 100 ou NaN lança erro sem o valor', () => {
    for (const pesoInvalido of [-1, 101, NaN, Infinity]) {
      expect(() =>
        bateriaPrincipal([registroDaBateria(HOJE, pesoInvalido)], HOJE),
      ).toThrow(PESO);
    }
  });
  it('dia futuro conta como idade 0', () => {
    expect(
      bateriaPrincipal(
        [registroDaBateria('2026-07-01', 100), registroDaBateria(HOJE, 0)],
        HOJE,
      ),
    ).toBeCloseTo(50, 5);
  });
  it('conta dias pelo calendário, em ano bissexto', () => {
    const fatorDeUmDia = 0.5 ** (1 / 30);
    expect(
      bateriaPrincipal(
        [
          registroDaBateria('2024-03-01', 100),
          registroDaBateria('2024-02-29', 0),
        ],
        '2024-03-01',
      ),
    ).toBeCloseTo(100 / (1 + fatorDeUmDia), 5);
  });
  it('data inválida lança erro sem o valor', () => {
    expect(() =>
      bateriaPrincipal([registroDaBateria('2026-02-30', 1)], HOJE),
    ).toThrow(INVALIDO);
    expect(() =>
      bateriaPrincipal([registroDaBateria(HOJE, 1)], 'ontem'),
    ).toThrow(INVALIDO);
  });
});

describe('bateriaDoPilar', () => {
  const registros = [
    registroDaBateria(HOJE, 100, 'trabalho', 'fe'),
    registroDaBateria(HOJE, 0, 'trabalho'),
    registroDaBateria(HOJE, 40, 'saude'),
  ];
  it('registro com dois pilares conta nos dois', () => {
    expect(bateriaDoPilar(registros, 'trabalho', HOJE)).toBeCloseTo(50, 5);
    expect(bateriaDoPilar(registros, 'fe', HOJE)).toBeCloseTo(100, 5);
  });
  it('registro com duas partes do mesmo pilar conta uma vez', () => {
    const bateria = bateriaDoPilar(
      [
        registroDaBateria(HOJE, 100, 'trabalho.carreira', 'trabalho.salario'),
        registroDaBateria(HOJE, 0, 'trabalho'),
      ],
      'trabalho',
      HOJE,
    );
    expect(bateria).toBeCloseTo(50, 5);
  });
  it('pilar sem registros é null', () => {
    expect(bateriaDoPilar(registros, 'familia', HOJE)).toBeNull();
  });
  it('agrupa pelo código, não pelo nome', () => {
    expect(bateriaDoPilar(registros, 'Trabalho', HOJE)).toBeNull();
  });
});

describe('bateriaDoDia', () => {
  const registros = [
    registroDaBateria(HOJE, 100),
    registroDaBateria(HOJE, 50),
    registroDaBateria('2026-06-14', 0),
  ];
  it('média simples dos registros do dia', () => {
    expect(bateriaDoDia(registros, HOJE)).toBe(75);
  });
  it('dia sem registros é null', () => {
    expect(bateriaDoDia(registros, '2026-06-01')).toBeNull();
  });
  it('peso inválido lança erro', () => {
    expect(() => bateriaDoDia([registroDaBateria(HOJE, NaN)], HOJE)).toThrow(
      PESO,
    );
  });
  it('dia_local inválido num registro lança como na principal', () => {
    expect(() =>
      bateriaDoDia([registroDaBateria('2026-02-30', 1)], HOJE),
    ).toThrow(INVALIDO);
  });
  it('dia inválido lança erro', () => {
    expect(() => bateriaDoDia(registros, '2026-13-01')).toThrow(INVALIDO);
  });
});

describe('percentuaisExibidos', () => {
  it('soma 100 nos dois lados do arredondamento', () => {
    for (const leve of [66.5, 33.5, 0, 100, 49.49, 50.5, 66.6667]) {
      const percentuais = percentuaisExibidos(leve);
      expect(percentuais).not.toBeNull();
      expect(Number.isInteger(percentuais?.leve)).toBe(true);
      expect((percentuais?.leve ?? 0) + (percentuais?.pesado ?? 0)).toBe(100);
    }
    expect(percentuaisExibidos(66.5)).toEqual({ leve: 67, pesado: 33 });
    expect(percentuaisExibidos(33.5)).toEqual({ leve: 34, pesado: 66 });
  });
  it('extremos 0 e 100', () => {
    expect(percentuaisExibidos(0)).toEqual({ leve: 0, pesado: 100 });
    expect(percentuaisExibidos(100)).toEqual({ leve: 100, pesado: 0 });
  });
  it('fora de 0 a 100 ou NaN lança erro sem o valor', () => {
    for (const valorInvalido of [-0.6, 100.5, NaN]) {
      expect(() => percentuaisExibidos(valorInvalido)).toThrow(PESO);
    }
  });
  it('null segue null', () => {
    expect(percentuaisExibidos(null)).toBeNull();
  });
});

// Issue #301: com todos em 100, soma / pesos chegava a 100.00000000000001.
describe.each([100, 0])('dias seguidos com peso %i', (pesoFinal) => {
  const registros = Array.from({ length: 60 }, (_ignorado, idade) =>
    registroDaBateria(
      new Date(Date.parse(HOJE) - idade * 86_400_000)
        .toISOString()
        .slice(0, 10),
      pesoFinal,
      'trabalho',
    ),
  );
  const duracoes = registros.map((_ignorado, idade) => idade + 1);

  it.each([
    [
      'principal',
      (lista: RegistroDaBateria[]) => bateriaPrincipal(lista, HOJE),
    ],
    [
      'do pilar',
      (lista: RegistroDaBateria[]) => bateriaDoPilar(lista, 'trabalho', HOJE),
    ],
  ])('bateria %s, de 1 a 60 dias', (_nome, calcular) => {
    for (const duracao of duracoes) {
      const leve = calcular(registros.slice(0, duracao));
      expect(leve).toBeGreaterThanOrEqual(0);
      expect(leve).toBeLessThanOrEqual(100);
      expect(percentuaisExibidos(leve)).toEqual({
        leve: pesoFinal,
        pesado: 100 - pesoFinal,
      });
    }
  });
});
