import { describe, expect, it } from '@jest/globals';
import {
  diaDoCalendario,
  mesDoCalendario,
  type RegistroDoCalendario,
} from '../calendario';

const registroDoCalendario = (
  dia_local: string,
  peso_final: number,
  criado_em: string,
  ...emocoes: [string, string?][]
): RegistroDoCalendario => ({
  dia_local,
  peso_final,
  criado_em,
  pilares: [],
  emocoes: emocoes.map(([emocao, intensidade]) =>
    intensidade ? { emocao, intensidade } : { emocao },
  ),
});

describe('dia vazio', () => {
  it('sem marcador, peso, nome nem predominante', () => {
    const resultado = diaDoCalendario(
      [registroDoCalendario('2026-11-19', 50, '2026-11-19T10:00:00Z')],
      '2026-11-20',
    );
    expect(resultado).toEqual({
      dia: '2026-11-20',
      peso: null,
      registros: [],
      emocao_predominante: null,
      marcador: null,
      nome_acessivel: null,
    });
  });
  it('data inválida lança erro', () => {
    expect(() => diaDoCalendario([], '2026-02-30')).toThrow(/dia_local/);
  });
});

describe('fuso', () => {
  it('fica no dia_local gravado mesmo com criado_em em outro dia em UTC', () => {
    const registro = registroDoCalendario(
      '2026-11-20',
      80,
      '2026-11-21T01:30:00Z',
      ['a'],
    );
    expect(diaDoCalendario([registro], '2026-11-20').registros).toEqual([
      registro,
    ]);
    expect(diaDoCalendario([registro], '2026-11-21').registros).toEqual([]);
    expect(diaDoCalendario([registro], '2026-11-21').marcador).toBeNull();
  });
});

describe('peso, marcador e nome acessível', () => {
  it('85% Leve em novembro', () => {
    const resultado = diaDoCalendario(
      [registroDoCalendario('2026-11-20', 85, '2026-11-20T10:00:00Z')],
      '2026-11-20',
    );
    expect(resultado.marcador).toEqual({ leve: 85, pesado: 15 });
    expect(resultado.nome_acessivel).toBe(
      '20 de novembro: Leve 85%, Pesado 15%',
    );
  });
  it('média do dia e dia em dezembro', () => {
    const resultado = diaDoCalendario(
      [
        registroDoCalendario('2026-12-03', 90, '2026-12-03T10:00:00Z'),
        registroDoCalendario('2026-12-03', 40, '2026-12-03T11:00:00Z'),
      ],
      '2026-12-03',
    );
    expect(resultado.peso).toBe(65);
    expect(resultado.nome_acessivel).toBe(
      '3 de dezembro: Leve 65%, Pesado 35%',
    );
  });
  it('100% Leve', () => {
    const resultado = diaDoCalendario(
      [registroDoCalendario('2026-03-01', 100, '2026-03-01T10:00:00Z')],
      '2026-03-01',
    );
    expect(resultado.nome_acessivel).toBe('1 de março: Leve 100%, Pesado 0%');
  });
});

describe('emoção predominante', () => {
  it('a marcada em mais registros, com a intensidade mais marcada', () => {
    const resultado = diaDoCalendario(
      [
        registroDoCalendario(
          '2026-11-20',
          50,
          '2026-11-20T08:00:00Z',
          ['a', 'alta'],
          ['b', 'baixa'],
        ),
        registroDoCalendario('2026-11-20', 50, '2026-11-20T09:00:00Z', [
          'a',
          'alta',
        ]),
        registroDoCalendario('2026-11-20', 50, '2026-11-20T10:00:00Z', [
          'a',
          'baixa',
        ]),
        registroDoCalendario('2026-11-20', 50, '2026-11-20T11:00:00Z', [
          'b',
          'baixa',
        ]),
      ],
      '2026-11-20',
    );
    expect(resultado.emocao_predominante).toEqual({
      emocao: 'a',
      intensidade: 'alta',
    });
  });
  it('empate de emoção: criado_em mais recente, por Date.parse e não por texto', () => {
    const registros = [
      registroDoCalendario('2026-11-20', 50, '2026-11-20T10:00:00-03:00', [
        'a',
      ]), // 13:00Z
      registroDoCalendario('2026-11-20', 50, '2026-11-20T12:00:00Z', ['b']),
    ];
    for (const listaDeRegistros of [registros, [...registros].reverse()]) {
      expect(
        diaDoCalendario(listaDeRegistros, '2026-11-20').emocao_predominante
          ?.emocao,
      ).toBe('a');
    }
  });
  it('empate de intensidade: a mais recente', () => {
    const registros = [
      registroDoCalendario('2026-11-20', 50, '2026-11-20T08:00:00Z', [
        'a',
        'alta',
      ]),
      registroDoCalendario('2026-11-20', 50, '2026-11-20T09:00:00Z', [
        'a',
        'baixa',
      ]),
    ];
    expect(
      diaDoCalendario(registros, '2026-11-20').emocao_predominante,
    ).toEqual({
      emocao: 'a',
      intensidade: 'baixa',
    });
  });
  it('empate total: menor código, sem depender da ordem', () => {
    const registros = [
      registroDoCalendario('2026-11-20', 50, '2026-11-20T08:00:00Z', [
        'b',
        'alta',
      ]),
      registroDoCalendario('2026-11-20', 50, '2026-11-20T08:00:00Z', [
        'a',
        'alta',
      ]),
    ];
    for (const listaDeRegistros of [registros, [...registros].reverse()]) {
      expect(
        diaDoCalendario(listaDeRegistros, '2026-11-20').emocao_predominante
          ?.emocao,
      ).toBe('a');
    }
  });
  it('sem intensidade marcada fica sem intensidade', () => {
    const resultado = diaDoCalendario(
      [registroDoCalendario('2026-11-20', 50, '2026-11-20T08:00:00Z', ['a'])],
      '2026-11-20',
    );
    expect(resultado.emocao_predominante).toEqual({
      emocao: 'a',
      intensidade: null,
    });
  });
  it('registro sem emoções: sem predominante', () => {
    const resultado = diaDoCalendario(
      [registroDoCalendario('2026-11-20', 50, '2026-11-20T08:00:00Z')],
      '2026-11-20',
    );
    expect(resultado.emocao_predominante).toBeNull();
  });
});

describe('mesDoCalendario', () => {
  it('um item por dia, fevereiro bissexto', () => {
    const diasDoMes = mesDoCalendario(
      [registroDoCalendario('2024-02-29', 10, '2024-02-29T10:00:00Z')],
      2024,
      2,
    );
    expect(diasDoMes).toHaveLength(29);
    expect(diasDoMes[28]?.marcador).toEqual({ leve: 10, pesado: 90 });
    expect(diasDoMes[0]?.marcador).toBeNull();
  });
});
