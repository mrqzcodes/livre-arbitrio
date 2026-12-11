import {
  agruparPorDia,
  dataCompleta,
  diaPorExtenso,
  horario,
  rotuloDoDia,
} from '../agrupar';
import { muitosRegistros, registroEm } from './fixtures';

describe('rótulos de dia', () => {
  it('Hoje e Ontem seguem o guia (p. 11); os outros dias só a data', () => {
    expect(rotuloDoDia('2026-11-20', '2026-11-20')).toBe(
      'Hoje, 20 de novembro',
    );
    expect(rotuloDoDia('2026-11-19', '2026-11-20')).toBe(
      'Ontem, 19 de novembro',
    );
    expect(rotuloDoDia('2026-11-18', '2026-11-20')).toBe('18 de novembro');
  });

  it('Ontem atravessa a virada de mês e de ano', () => {
    expect(rotuloDoDia('2026-10-31', '2026-11-01')).toBe(
      'Ontem, 31 de outubro',
    );
    expect(rotuloDoDia('2025-12-31', '2026-01-01')).toBe(
      'Ontem, 31 de dezembro',
    );
  });

  it('escreve o dia e a data completa', () => {
    expect(diaPorExtenso('2026-03-05')).toBe('5 de março');
    expect(dataCompleta(new Date(2026, 10, 20))).toBe(
      'Sexta-feira, 20 de novembro de 2026',
    );
  });

  it('escreve o horário com dois dígitos', () => {
    expect(horario(new Date(2026, 10, 20, 9, 5).toISOString())).toBe('09h05');
    expect(horario(new Date(2026, 10, 20, 18, 45).toISOString())).toBe('18h45');
  });
});

describe('agruparPorDia', () => {
  it('agrupa por dia, do mais recente para o mais antigo, em qualquer ordem de entrada', () => {
    const a = registroEm(2026, 11, 19, 18, 45, { id: 'a' });
    const b = registroEm(2026, 11, 20, 9, 20, { id: 'b' });
    const c = registroEm(2026, 11, 20, 14, 0, { id: 'c' });
    const itens = agruparPorDia([a, b, c], '2026-11-20');
    expect(
      itens.map((i) => (i.tipo === 'dia' ? i.rotulo : i.dados.registro.id)),
    ).toEqual(['Hoje, 20 de novembro', 'c', 'b', 'Ontem, 19 de novembro', 'a']);
  });

  it('sem registros devolve lista vazia', () => {
    expect(agruparPorDia([], '2026-11-20')).toEqual([]);
  });

  it('não altera a lista de entrada', () => {
    const entrada = [
      registroEm(2026, 11, 19, 18, 45, { id: 'a' }),
      registroEm(2026, 11, 20, 9, 20, { id: 'b' }),
    ];
    agruparPorDia(entrada, '2026-11-20');
    expect(entrada.map((r) => r.registro.id)).toEqual(['a', 'b']);
  });

  it('as chaves são únicas, sem conteúdo de registro', () => {
    const itens = agruparPorDia(muitosRegistros(300), '2026-11-20');
    expect(new Set(itens.map((i) => i.chave)).size).toBe(itens.length);
    expect(itens.every((i) => !/Registro \d/.test(i.chave))).toBe(true);
  });

  it('agrupa 5.000 registros em tempo curto', () => {
    const registros = muitosRegistros(5000);
    const inicio = Date.now();
    const itens = agruparPorDia(registros, '2026-11-20');
    const tempo = Date.now() - inicio;
    expect(itens.filter((i) => i.tipo === 'registro')).toHaveLength(5000);
    expect(itens.filter((i) => i.tipo === 'dia')).toHaveLength(1000);
    expect(tempo).toBeLessThan(1000);
  });
});
