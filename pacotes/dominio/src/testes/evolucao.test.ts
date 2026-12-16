import { describe, expect, it } from '@jest/globals';
import {
  evolucao,
  type PeriodoDaEvolucao,
  type RegistroDaEvolucao,
} from '../evolucao';

let seq = 0;
const reg = (
  dia_local: string,
  peso_final: number,
  extra: Partial<RegistroDaEvolucao> = {},
): RegistroDaEvolucao => ({
  tipo: 'vivencia',
  dia_local,
  peso_final,
  criado_em: `${dia_local}T12:00:00.${String(seq++).padStart(3, '0')}Z`,
  pilares: [{ pilar: 'p1', parte: 'x' }],
  emocoes: [{ emocao: 'e1' }],
  ...extra,
});

const ev = (
  r: RegistroDaEvolucao[],
  ref: string,
  p: PeriodoDaEvolucao = 'semana',
  so = false,
) => evolucao(r, p, ref, so);

describe('limites do período', () => {
  it('semana cruza meses: domingo 30/11 a sábado 06/12', () => {
    for (const ref of ['2025-11-30', '2025-12-03', '2025-12-06']) {
      const e = ev([], ref);
      expect([e.inicio, e.fim]).toEqual(['2025-11-30', '2025-12-06']);
    }
  });
  it('semana cruza anos', () => {
    const e = ev([reg('2025-12-28', 80), reg('2026-01-03', 60)], '2025-12-31');
    expect([e.inicio, e.fim]).toEqual(['2025-12-28', '2026-01-03']);
    expect(e.percentual_leve).toBe(70);
    expect(e.estatisticas.total_registros).toBe(2);
  });
  it('mês de calendário, fevereiro bissexto', () => {
    const e = ev([], '2024-02-10', 'mes');
    expect([e.inicio, e.fim]).toEqual(['2024-02-01', '2024-02-29']);
  });
  it('semana que cruza meses separa pelo dia_local', () => {
    const r = [
      reg('2025-11-29', 0),
      reg('2025-11-30', 100),
      reg('2025-12-06', 50),
    ];
    expect(ev(r, '2025-12-02').percentual_leve).toBe(75);
    expect(ev(r, '2025-12-02').estatisticas.total_registros).toBe(2);
  });
  it('data inválida lança erro', () => {
    expect(() => ev([], '2025-13-01')).toThrow(/dia_local inválido/);
    expect(() => ev([reg('x', 1)], '2025-12-01')).toThrow(/dia_local inválido/);
  });
});

describe('% Leve e diferença', () => {
  it('média simples e diferença positiva: 54 para 62 = +8', () => {
    const r = [reg('2025-11-26', 54), reg('2025-12-02', 62)];
    const e = ev(r, '2025-12-03');
    expect(e.percentual_leve).toBe(62);
    expect(e.comparacao).toEqual({ tipo: 'diferenca', pontos: 8 });
  });
  it('diferença negativa', () => {
    const r = [reg('2025-11-26', 80), reg('2025-12-02', 30)];
    expect(ev(r, '2025-12-03').comparacao).toEqual({
      tipo: 'diferenca',
      pontos: -50,
    });
  });
  it('usa os valores arredondados', () => {
    const r = [reg('2025-11-26', 53.6), reg('2025-12-02', 61.4)];
    expect(ev(r, '2025-12-03').comparacao).toEqual({
      tipo: 'diferenca',
      pontos: 7,
    });
  });
  it('mês com o anterior vazio: sem comparação', () => {
    const e = ev([reg('2025-12-02', 40)], '2025-12-15', 'mes');
    expect(e.percentual_leve).toBe(40);
    expect(e.comparacao).toEqual({ tipo: 'sem_comparacao' });
  });
  it('período atual vazio: sem percentual e sem comparação', () => {
    const e = ev([reg('2025-11-26', 40)], '2025-12-03');
    expect(e.percentual_leve).toBeNull();
    expect(e.comparacao).toEqual({ tipo: 'sem_comparacao' });
    expect(e.estatisticas).toEqual({
      total_registros: 0,
      total_escolhas: 0,
      emocao_mais_presente: null,
      pilar_mais_presente: null,
    });
  });
  it('peso inválido lança erro', () => {
    expect(() => ev([reg('2025-12-02', 101)], '2025-12-03')).toThrow(/peso/);
  });
});

describe('só escolhas', () => {
  const r = [
    reg('2025-12-01', 100, { tipo: 'vivencia' }),
    reg('2025-12-02', 50, { tipo: 'escolha' }),
    reg('2025-12-03', 30, { tipo: 'retorno' }),
    reg('2025-11-26', 90, { tipo: 'vivencia' }),
    reg('2025-11-27', 40, { tipo: 'retorno' }),
  ];
  it('sem filtro conta tudo', () => {
    const e = ev(r, '2025-12-03');
    expect(e.estatisticas.total_registros).toBe(3);
    expect(e.estatisticas.total_escolhas).toBe(1);
  });
  it('filtro mantém escolhas e retornos; total de escolhas só o tipo escolha', () => {
    const e = ev(r, '2025-12-03', 'semana', true);
    expect(e.estatisticas.total_registros).toBe(2);
    expect(e.estatisticas.total_escolhas).toBe(1);
    expect(e.percentual_leve).toBe(40);
    expect(e.comparacao).toEqual({ tipo: 'diferenca', pontos: 0 });
  });
  it('filtro sem escolhas no anterior: sem comparação', () => {
    const e = ev(r.slice(0, 4), '2025-12-03', 'semana', true);
    expect(e.comparacao).toEqual({ tipo: 'sem_comparacao' });
  });
});

describe('mais presente', () => {
  it('conta registros, não repetições no mesmo registro', () => {
    const r = [
      reg('2025-12-01', 50, { emocoes: [{ emocao: 'a' }, { emocao: 'a' }] }),
      reg('2025-12-02', 50, { emocoes: [{ emocao: 'b' }] }),
      reg('2025-12-03', 50, { emocoes: [{ emocao: 'b' }] }),
    ];
    expect(ev(r, '2025-12-03').estatisticas.emocao_mais_presente).toBe('b');
  });
  it('pilar contado pelo código, não pela parte', () => {
    const r = [
      reg('2025-12-01', 50, {
        pilares: [
          { pilar: 'a', parte: 'p1' },
          { pilar: 'a', parte: 'p2' },
        ],
      }),
      reg('2025-12-02', 50, { pilares: [{ pilar: 'b', parte: 'p1' }] }),
      reg('2025-12-03', 50, { pilares: [{ pilar: 'b', parte: 'p2' }] }),
    ];
    expect(ev(r, '2025-12-03').estatisticas.pilar_mais_presente).toBe('b');
  });
  it('empate vale o mais recente por criado_em, não por dia ou ordem', () => {
    const r = [
      reg('2025-12-02', 50, {
        criado_em: '2025-12-02T09:00:00Z',
        emocoes: [{ emocao: 'a' }],
        pilares: [{ pilar: 'pa', parte: 'x' }],
      }),
      reg('2025-12-01', 50, {
        criado_em: '2025-12-02T10:00:00Z',
        emocoes: [{ emocao: 'b' }],
        pilares: [{ pilar: 'pb', parte: 'x' }],
      }),
    ];
    for (const lista of [r, [...r].reverse()]) {
      const e = ev(lista, '2025-12-03').estatisticas;
      expect(e.emocao_mais_presente).toBe('b');
      expect(e.pilar_mais_presente).toBe('pb');
    }
  });
});
