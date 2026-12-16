import { describe, expect, it } from '@jest/globals';
import {
  evolucao,
  type PeriodoDaEvolucao,
  type RegistroDaEvolucao,
} from '../evolucao';

let sequencia = 0;
const registroDaEvolucao = (
  dia_local: string,
  peso_final: number,
  extra: Partial<RegistroDaEvolucao> = {},
): RegistroDaEvolucao => ({
  tipo: 'vivencia',
  dia_local,
  peso_final,
  criado_em: `${dia_local}T12:00:00.${String(sequencia++).padStart(3, '0')}Z`,
  pilares: [{ pilar: 'p1', parte: 'x' }],
  emocoes: [{ emocao: 'e1' }],
  ...extra,
});

const calcularEvolucao = (
  registros: RegistroDaEvolucao[],
  referencia: string,
  periodo: PeriodoDaEvolucao = 'semana',
  soEscolhas = false,
) => evolucao(registros, periodo, referencia, soEscolhas);

describe('limites do período', () => {
  it('semana cruza meses: domingo 30/11 a sábado 06/12', () => {
    for (const referencia of ['2025-11-30', '2025-12-03', '2025-12-06']) {
      const resultado = calcularEvolucao([], referencia);
      expect([resultado.inicio, resultado.fim]).toEqual([
        '2025-11-30',
        '2025-12-06',
      ]);
    }
  });
  it('semana cruza anos', () => {
    const resultado = calcularEvolucao(
      [
        registroDaEvolucao('2025-12-28', 80),
        registroDaEvolucao('2026-01-03', 60),
      ],
      '2025-12-31',
    );
    expect([resultado.inicio, resultado.fim]).toEqual([
      '2025-12-28',
      '2026-01-03',
    ]);
    expect(resultado.percentual_leve).toBe(70);
    expect(resultado.estatisticas.total_registros).toBe(2);
  });
  it('mês de calendário, fevereiro bissexto', () => {
    const resultado = calcularEvolucao([], '2024-02-10', 'mes');
    expect([resultado.inicio, resultado.fim]).toEqual([
      '2024-02-01',
      '2024-02-29',
    ]);
  });
  it('semana que cruza meses separa pelo dia_local', () => {
    const registros = [
      registroDaEvolucao('2025-11-29', 0),
      registroDaEvolucao('2025-11-30', 100),
      registroDaEvolucao('2025-12-06', 50),
    ];
    expect(calcularEvolucao(registros, '2025-12-02').percentual_leve).toBe(75);
    expect(
      calcularEvolucao(registros, '2025-12-02').estatisticas.total_registros,
    ).toBe(2);
  });
  it('data inválida lança erro', () => {
    expect(() => calcularEvolucao([], '2025-13-01')).toThrow(
      /dia_local inválido/,
    );
    expect(() =>
      calcularEvolucao([registroDaEvolucao('x', 1)], '2025-12-01'),
    ).toThrow(/dia_local inválido/);
  });
});

describe('% Leve e diferença', () => {
  it('média simples e diferença positiva: 54 para 62 = +8', () => {
    const registros = [
      registroDaEvolucao('2025-11-26', 54),
      registroDaEvolucao('2025-12-02', 62),
    ];
    const resultado = calcularEvolucao(registros, '2025-12-03');
    expect(resultado.percentual_leve).toBe(62);
    expect(resultado.comparacao).toEqual({ tipo: 'diferenca', pontos: 8 });
  });
  it('diferença negativa', () => {
    const registros = [
      registroDaEvolucao('2025-11-26', 80),
      registroDaEvolucao('2025-12-02', 30),
    ];
    expect(calcularEvolucao(registros, '2025-12-03').comparacao).toEqual({
      tipo: 'diferenca',
      pontos: -50,
    });
  });
  it('usa os valores arredondados', () => {
    const registros = [
      registroDaEvolucao('2025-11-26', 53.6),
      registroDaEvolucao('2025-12-02', 61.4),
    ];
    expect(calcularEvolucao(registros, '2025-12-03').comparacao).toEqual({
      tipo: 'diferenca',
      pontos: 7,
    });
  });
  it('mês com o anterior vazio: sem comparação', () => {
    const resultado = calcularEvolucao(
      [registroDaEvolucao('2025-12-02', 40)],
      '2025-12-15',
      'mes',
    );
    expect(resultado.percentual_leve).toBe(40);
    expect(resultado.comparacao).toEqual({ tipo: 'sem_comparacao' });
  });
  it('período atual vazio: sem percentual e sem comparação', () => {
    const resultado = calcularEvolucao(
      [registroDaEvolucao('2025-11-26', 40)],
      '2025-12-03',
    );
    expect(resultado.percentual_leve).toBeNull();
    expect(resultado.comparacao).toEqual({ tipo: 'sem_comparacao' });
    expect(resultado.estatisticas).toEqual({
      total_registros: 0,
      total_escolhas: 0,
      emocao_mais_presente: null,
      pilar_mais_presente: null,
    });
  });
  it('peso inválido lança erro', () => {
    expect(() =>
      calcularEvolucao([registroDaEvolucao('2025-12-02', 101)], '2025-12-03'),
    ).toThrow(/peso/);
  });
});

describe('só escolhas', () => {
  const registros = [
    registroDaEvolucao('2025-12-01', 100, { tipo: 'vivencia' }),
    registroDaEvolucao('2025-12-02', 50, { tipo: 'escolha' }),
    registroDaEvolucao('2025-12-03', 30, { tipo: 'retorno' }),
    registroDaEvolucao('2025-11-26', 90, { tipo: 'vivencia' }),
    registroDaEvolucao('2025-11-27', 40, { tipo: 'retorno' }),
  ];
  it('sem filtro conta tudo', () => {
    const resultado = calcularEvolucao(registros, '2025-12-03');
    expect(resultado.estatisticas.total_registros).toBe(3);
    expect(resultado.estatisticas.total_escolhas).toBe(1);
  });
  it('filtro mantém escolhas e retornos; total de escolhas só o tipo escolha', () => {
    const resultado = calcularEvolucao(registros, '2025-12-03', 'semana', true);
    expect(resultado.estatisticas.total_registros).toBe(2);
    expect(resultado.estatisticas.total_escolhas).toBe(1);
    expect(resultado.percentual_leve).toBe(40);
    expect(resultado.comparacao).toEqual({ tipo: 'diferenca', pontos: 0 });
  });
  it('filtro sem escolhas no anterior: sem comparação', () => {
    const resultado = calcularEvolucao(
      registros.slice(0, 4),
      '2025-12-03',
      'semana',
      true,
    );
    expect(resultado.comparacao).toEqual({ tipo: 'sem_comparacao' });
  });
});

describe('mais presente', () => {
  it('conta registros, não repetições no mesmo registro', () => {
    const registros = [
      registroDaEvolucao('2025-12-01', 50, {
        emocoes: [{ emocao: 'a' }, { emocao: 'a' }],
      }),
      registroDaEvolucao('2025-12-02', 50, { emocoes: [{ emocao: 'b' }] }),
      registroDaEvolucao('2025-12-03', 50, { emocoes: [{ emocao: 'b' }] }),
    ];
    expect(
      calcularEvolucao(registros, '2025-12-03').estatisticas
        .emocao_mais_presente,
    ).toBe('b');
  });
  it('pilar contado pelo código, não pela parte', () => {
    const registros = [
      registroDaEvolucao('2025-12-01', 50, {
        pilares: [
          { pilar: 'a', parte: 'p1' },
          { pilar: 'a', parte: 'p2' },
        ],
      }),
      registroDaEvolucao('2025-12-02', 50, {
        pilares: [{ pilar: 'b', parte: 'p1' }],
      }),
      registroDaEvolucao('2025-12-03', 50, {
        pilares: [{ pilar: 'b', parte: 'p2' }],
      }),
    ];
    expect(
      calcularEvolucao(registros, '2025-12-03').estatisticas
        .pilar_mais_presente,
    ).toBe('b');
  });
  it('empate vale o mais recente por criado_em, não por dia ou ordem', () => {
    const registros = [
      registroDaEvolucao('2025-12-02', 50, {
        criado_em: '2025-12-02T09:00:00Z',
        emocoes: [{ emocao: 'a' }],
        pilares: [{ pilar: 'pa', parte: 'x' }],
      }),
      registroDaEvolucao('2025-12-01', 50, {
        criado_em: '2025-12-02T10:00:00Z',
        emocoes: [{ emocao: 'b' }],
        pilares: [{ pilar: 'pb', parte: 'x' }],
      }),
    ];
    for (const lista of [registros, [...registros].reverse()]) {
      const resultado = calcularEvolucao(lista, '2025-12-03').estatisticas;
      expect(resultado.emocao_mais_presente).toBe('b');
      expect(resultado.pilar_mais_presente).toBe('pb');
    }
  });
});
