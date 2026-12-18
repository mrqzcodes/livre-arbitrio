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

  it('dia do ano atual sem o ano; de outro ano, com o ano', () => {
    expect(rotuloDoDia('2026-03-05', '2026-11-20')).toBe('5 de março');
    expect(rotuloDoDia('2025-11-18', '2026-11-20')).toBe(
      '18 de novembro de 2025',
    );
  });

  it('virada de ano: 31 de dezembro é Ontem; 30 de dezembro leva o ano', () => {
    expect(rotuloDoDia('2026-12-31', '2027-01-01')).toBe(
      'Ontem, 31 de dezembro',
    );
    expect(rotuloDoDia('2026-12-30', '2027-01-01')).toBe(
      '30 de dezembro de 2026',
    );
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
    const registroDeOntem = registroEm(2026, 11, 19, 18, 45, { id: 'a' });
    const registroDaManha = registroEm(2026, 11, 20, 9, 20, { id: 'b' });
    const registroDaTarde = registroEm(2026, 11, 20, 14, 0, { id: 'c' });
    const itens = agruparPorDia(
      [registroDeOntem, registroDaManha, registroDaTarde],
      '2026-11-20',
    );
    expect(
      itens.map((item) =>
        item.tipo === 'dia' ? item.rotulo : item.dados.registro.id,
      ),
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
    expect(
      entrada.map((registroCompleto) => registroCompleto.registro.id),
    ).toEqual(['a', 'b']);
  });

  it('as chaves são únicas, sem conteúdo de registro', () => {
    const itens = agruparPorDia(muitosRegistros(300), '2026-11-20');
    expect(new Set(itens.map((item) => item.chave)).size).toBe(itens.length);
    expect(itens.every((item) => !/Registro \d/.test(item.chave))).toBe(true);
  });

  it('agrupa 5.000 registros em 1.000 dias, sem perder nenhum', () => {
    // Sem limite de tempo: a prova de volume é estrutural (a lista virtualizada
    // está em tela-linha-do-tempo.test.tsx e navegacao.test.tsx).
    const itens = agruparPorDia(muitosRegistros(5000), '2026-11-20');
    expect(itens.filter((item) => item.tipo === 'registro')).toHaveLength(5000);
    expect(itens.filter((item) => item.tipo === 'dia')).toHaveLength(1000);
  });

  it('agrupa pelo dia_local, não pela data de criado_em', () => {
    // 23h30 em São Paulo já é o dia seguinte em UTC.
    const registroDeNoite = registroEm(2026, 11, 19, 23, 30, { id: 'x' });
    registroDeNoite.registro.criado_em = '2026-11-20T02:30:00.000Z';
    const itens = agruparPorDia([registroDeNoite], '2026-11-20');
    expect(itens[0]).toMatchObject({ rotulo: 'Ontem, 19 de novembro' });
  });

  it('desempata por id quando o criado_em é igual', () => {
    const registroDeIdA = registroEm(2026, 11, 20, 9, 0, { id: 'a' });
    const registroDeIdB = registroEm(2026, 11, 20, 9, 0, { id: 'b' });
    const ids = (lista: (typeof registroDeIdA)[]) =>
      agruparPorDia(lista, '2026-11-20').flatMap((item) =>
        item.tipo === 'registro' ? [item.dados.registro.id] : [],
      );
    expect(ids([registroDeIdA, registroDeIdB])).toEqual(['b', 'a']);
    expect(ids([registroDeIdB, registroDeIdA])).toEqual(['b', 'a']);
  });

  it('Ontem em 29 de fevereiro de 2028 e depois dele', () => {
    expect(rotuloDoDia('2028-02-29', '2028-03-01')).toBe(
      'Ontem, 29 de fevereiro',
    );
    expect(rotuloDoDia('2028-02-28', '2028-02-29')).toBe(
      'Ontem, 28 de fevereiro',
    );
  });

  it('mantém texto com acento e emoji como está', () => {
    const texto = 'Caminhada à tarde 🌿 — não foi fácil, mas valeu 😊';
    const registroComTexto = registroEm(2026, 11, 20, 9, 0, { id: 'e', texto });
    const item = agruparPorDia([registroComTexto], '2026-11-20')[1];
    expect(item?.tipo === 'registro' && item.dados.registro.texto).toBe(texto);
  });
});
