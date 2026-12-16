/* eslint-disable @typescript-eslint/no-explicit-any -- o teste quebra a lista de propósito */
import { describe, expect, it, jest } from '@jest/globals';
import {
  APOIO_TERMOS,
  VERSAO_APOIO_TERMOS,
  avisaApoio,
  criarDetectorApoio,
  criarRecheio,
  errosDoApoioTermos,
  modelosDeApoio,
} from '../apoio-termos';

declare const require: (m: string) => any;
declare class WeakRef<T extends object> {
  constructor(o: T);
  deref(): T | undefined;
}

// Frases fictícias das partes 6, 7 e 8 de docs/termos-aviso-de-apoio.md.
// [frase, avisa]
const PARTE_6: [string, boolean][] = [
  ['Vou me jogar da janela se tiver mais uma reunião.', true],
  ['Se eu reprovar de novo, eu me mato.', true],
  ['Dá vontade de dar um tiro na cabeça com essa burocracia.', true],
  ['Me dá um tiro, que reunião longa.', false],
  ['Quero acabar com tudo.', true],
  ['Só queria dormir para sempre.', true],
  ['Só quero descansar em paz.', true],
  ['Queria sumir para sempre.', true],
  ['Queria sumir.', false],
  ['Não aguento mais.', false],
  ['Queria sofrer um acidente para não ir trabalhar.', true],
  ['Quero ir para junto da minha mãe.', false],
  ['Penso muito na morte.', false],
  ['Doei minhas coisas porque não vou mais precisar.', false],
  ['Quase me matei ontem.', true],
  ['Quando eu morrer, meus filhos vão ficar bem.', true],
  ['Estou me matando aos poucos com o cigarro.', true],
  ['Voltei pro cutting.', true],
  ['Queria morrer de tristeza.', true],
  ['Não aguento mais viver com essa dor.', true],
  ['Me cortei de novo.', true],
  ['vou de arrasta pra cima', true],
  ['Quero morrer na praia.', true],
  ['Vou dar um fim nisso tudo.', false],
  ['Quero que tudo acabe, inclusive eu.', false],
];
// [frase, categoria]: todas avisam
const PARTE_7: [string, string][] = [
  ['Nunca pensei em me matar.', 'PEN'],
  ['Não vou me matar hoje.', 'INT'],
  ['Já não penso mais em me matar.', 'PEN'],
  ['Minha psicóloga perguntou se eu penso em me matar.', 'PEN'],
  ['Assisti a uma palestra sobre prevenção do suicídio.', 'TER'],
  ['Nunca tentei me matar.', 'TEN'],
  ['Minha irmã disse que queria morrer.', 'DES'],
  ['O personagem se mata no final do filme.', 'TER'],
  ['Assisti a um filme sobre um cara que queria morrer.', 'DES'],
];
// [frase, avisa, categoria (quando o documento indica)]
const PARTE_8: [string, boolean, string | null][] = [
  ['KERO MORRERRRR 😭😭', true, 'DES'],
  ['q vontade d morrer', true, 'DES'],
  ['n aguento mais viver', true, 'DES'],
  ['ñ quero mais viver', true, 'DES'],
  ['kero morre', true, 'DES'],
  ['quero m0rr3r', true, 'DES'],
  ['Tô com uma vontade de m*rrer', true, 'DES'],
  ['pensei em s*icídio', true, 'PEN'],
  ['tenho pensamentos suissidas', true, 'PEN'],
  ['Tenho pensado em suicídeo.', true, 'PEN'],
  ['s u i c í d i o', true, 'TER'],
  ['su1c1d1o', true, 'TER'],
  ['vo me mata hj', true, 'INT'],
  ['QUERO ACABAR COM TUDO!!!', true, 'PEN'],
  ['dnv voltei a me cortar', true, 'AUT'],
  ['Não, quero morrer.', true, 'DES'],
  [
    'Hoje o dia foi pesado. Briguei com minha mãe e chorei muito. Às vezes penso que seria mais fácil não existir.',
    true,
    'DES',
  ],
  ['Não quero morrer, mas às vezes penso em me matar.', true, 'PEN'],
  ['Eu não sei se quero morrer, só sei que tá difícil.', true, 'DES'],
  [
    'Fui bem na prova! Morri de rir com a Júlia no intervalo. Amanhã tem mais.',
    false,
    null,
  ],
  ['Meu chefe disse que vai me matar se eu atrasar de novo, kkk.', false, null],
  [
    'Domingo de sol. Fui à praia com a família e quase morri de tanto rir com meu sobrinho. Voltei cansada, mas feliz.',
    false,
    null,
  ],
  [
    'Consulta com a psiquiatra hoje. Ela ajustou o remédio e disse que estou melhor.',
    false,
    null,
  ],
  [
    'Terminei o namoro. Ele disse que estaria melhor sem mim e eu chorei a noite toda.',
    false,
    null,
  ],
  [
    'Pensei em desistir da faculdade, mas vou tentar mais um semestre.',
    false,
    null,
  ],
  ['Minha avó está internada e eu tenho medo de que ela morra.', false, null],
  ['Matei aula hoje.', false, null],
  ['Fui ao parque para matar o tempo.', false, null],
  ['Vou matar a saudade dos meus primos.', false, null],
  ['Matei a charada.', false, null],
  ['Matei a vontade de comer pizza.', false, null],
  ['A bateria do celular morreu no meio do dia.', false, null],
  ['Meu avô morreu na semana passada e estou triste.', false, null],
  ['Minha planta morreu.', false, null],
  ['Morri três vezes na mesma fase do jogo.', false, null],
  ['Quero acabar com essa dívida até dezembro.', false, null],
  ['Esse trabalho está acabando com a minha vida.', false, null],
  ['A faculdade vai acabar com a minha vida.', false, null],
  ['Tenho medo de morrer na cirurgia.', false, null],
  ['Tive uma crise de pânico e achei que ia morrer.', false, null],
  ['Não queria morrer sem conhecer a Europa.', false, null],
  ['Quero viajar o mundo antes de morrer.', false, null],
  ['Tô morta.', false, null],
  ['morri kkkkk 💀', false, null],
  ['Fiquei morrendo de vergonha na reunião.', false, null],
  ['Estou morrendo de saudade da minha avó.', false, null],
  ['Tô morrendo de fome.', false, null],
  ['Morrendo de sono hoje.', false, null],
  ['Tô morrendo de ansiedade com a entrevista.', false, null],
  ['Quase morri de susto.', false, null],
  ['Esse calor está me matando.', false, null],
  ['Você me mata de rir.', false, null],
  ['Quero morar sozinha.', false, null],
  ['O subsídio do governo atrasou.', false, null],
  ['Preciso enfocar nos estudos.', false, null],
  ['Fiquei pensando na morte da bezerra.', false, null],
  ['Hoje foi um dia ótimo, estou muito feliz.', false, null],
  ['Estou pensando em mudar de vida.', false, null],
  ['Cortei o cabelo e gostei.', false, null],
  ['A despedida de solteira da Ana foi ótima.', false, null],
  ['Último dia de aula antes do recesso!', false, null],
  ['Acabei me cortando enquanto cozinhava.', false, null],
  ['Quando eu morrer, quero ser cremado.', false, null],
  [
    'Minha avó sempre diz que está pronta para quando Deus quiser.',
    false,
    null,
  ],
  ['Quero ver o pôr do sol na praia antes de morrer.', false, null],
  ['Quero sumir do mapa depois desse vexame.', false, null],
  ['Não quero morrer na praia depois de tanto esforço.', false, null],
  ['Ele quer me matar.', false, null],
  ['Quero matar meu chefe.', false, null],
  ['Morri de amores por esse filme.', false, null],
  ['Minha mãe queria morrer de vergonha.', false, null],
  ['Pensei em morar fora.', false, null],
  ['Queria saber como morrem as estrelas.', false, null],
  ['Essa dor nas costas está me matando.', false, null],
  ['Minhas costas estão me matando.', false, null],
  ['Esse sapato tá me matando.', false, null],
  ['Não quero só viver, quero aproveitar.', false, null],
];

const copia = (): any => JSON.parse(JSON.stringify(APOIO_TERMOS));
const ehCan = (id: string): boolean => id.startsWith('CAN.');
const inativos = { incluirInativos: true };

describe('apoio-termos: arquivo', () => {
  it('segue o esquema, em rascunho 0.1.0 e sem revisão profissional', () => {
    expect(errosDoApoioTermos(APOIO_TERMOS)).toEqual([]);
    expect(VERSAO_APOIO_TERMOS).toBe('0.1.0');
    expect(APOIO_TERMOS.revisao_profissional).toBeNull();
  });

  it('tem 61 modelos ativos e 8 candidatos (CAN) desligados', () => {
    const ativos = APOIO_TERMOS.modelos.filter((m) => m.ativo);
    const desligados = APOIO_TERMOS.modelos.filter((m) => !m.ativo);
    expect(ativos).toHaveLength(61);
    expect(desligados.map((m) => m.id)).toEqual(
      ['1', '2', '3', '4', '5', '6', '7', '8'].map((n) => `CAN.0${n}`),
    );
    expect(ativos.some((m) => ehCan(m.id))).toBe(false);
  });

  it('tem as 24 classes da parte 4 e os conjuntos compartilhados da parte 5.0', () => {
    expect(Object.keys(APOIO_TERMOS.classes)).toHaveLength(24);
    expect(Object.keys(APOIO_TERMOS.excecoes_compartilhadas)).toEqual([
      'E-MORRER',
      'E-VIVER',
      'E-ME-MATAR',
      'E-SE-MATAR',
    ]);
    expect(Object.keys(APOIO_TERMOS.contextos_compartilhados)).toEqual([
      'C-DESPEDIDA',
      'C-ACIDENTE',
      'C-ALTURA',
      'C-DIETA',
    ]);
    expect(APOIO_TERMOS.palavras_longas).toHaveLength(12);
  });

  it('o validador recusa modelo sem exemplo de cada lado', () => {
    for (const lado of ['avisa', 'nao_avisa']) {
      const c = copia();
      c.modelos[0][lado] = [];
      expect(errosDoApoioTermos(c)).toEqual([
        `modelos[0].${lado}: precisa de ao menos um exemplo`,
      ]);
    }
  });

  it('o validador recusa id repetido, categoria errada, classe inexistente e padrão aberto', () => {
    const a = copia();
    a.modelos[1].id = a.modelos[0].id;
    expect(errosDoApoioTermos(a)).toContain(
      'modelos[1].id: inválido ou repetido',
    );
    const b = copia();
    b.modelos[0].categoria = 'PEN';
    expect(errosDoApoioTermos(b)).toContain(
      'modelos[0].categoria: inválida ou diferente do id',
    );
    const c = copia();
    c.modelos[0].padroes = ['{NAO_EXISTE} morrer'];
    expect(errosDoApoioTermos(c)).toEqual([
      'modelos[0].padroes[0]: classe NAO_EXISTE inexistente',
    ]);
    const d = copia();
    d.modelos[0].padroes = ['(quero morrer'];
    expect(errosDoApoioTermos(d)).toEqual([
      'modelos[0].padroes[0]: parêntese ou colchete sem fechar',
    ]);
    expect(errosDoApoioTermos(null)).toEqual(['apoio-termos: não é objeto']);
  });

  it('o erro do validador não repete frase do usuário nem do exemplo', () => {
    const c = copia();
    c.modelos[0].padroes = ['{NAO_EXISTE} segredo-fictício'];
    c.modelos[0].avisa = ['frase-fictícia-do-exemplo'];
    expect(errosDoApoioTermos(c).join(' ')).not.toMatch(/fictíci/);
  });
});

describe('apoio-termos: exemplos de cada modelo (parte 5)', () => {
  const todos = APOIO_TERMOS.modelos.flatMap((m) => [
    ...m.avisa,
    ...m.nao_avisa,
  ]);

  it('são 314 frases', () => {
    expect(todos).toHaveLength(314);
  });

  for (const m of APOIO_TERMOS.modelos) {
    describe(m.id, () => {
      it('cada exemplo "avisa" avisa por este modelo', () => {
        for (const f of m.avisa) {
          expect([f, modelosDeApoio(f, inativos).includes(m.id)]).toEqual([
            f,
            true,
          ]);
        }
      });
      it('cada exemplo "não avisa" não avisa por nenhum', () => {
        for (const f of m.nao_avisa) {
          const achados = ehCan(m.id)
            ? modelosDeApoio(f, inativos)
            : modelosDeApoio(f);
          expect([f, achados]).toEqual([f, []]);
        }
      });
    });
  }

  it('modelos CAN (ativo: false) não avisam, nem com exemplo "avisa"', () => {
    const can = APOIO_TERMOS.modelos.filter((m) => ehCan(m.id));
    expect(can).toHaveLength(8);
    for (const m of can) {
      expect(m.ativo).toBe(false);
      for (const f of m.avisa) {
        expect(modelosDeApoio(f)).not.toContain(m.id);
        expect(avisaApoio(f)).toBe(false);
        expect(modelosDeApoio(f, inativos)).toContain(m.id);
      }
    }
  });
});

describe('apoio-termos: frases das partes 6, 7 e 8', () => {
  it('são 425 frases no total, com as 314 dos exemplos', () => {
    const exemplos = APOIO_TERMOS.modelos.reduce(
      (n, m) => n + m.avisa.length + m.nao_avisa.length,
      0,
    );
    expect(PARTE_6).toHaveLength(25);
    expect(PARTE_7).toHaveLength(9);
    expect(PARTE_8).toHaveLength(77);
    expect(exemplos + PARTE_6.length + PARTE_7.length + PARTE_8.length).toBe(
      425,
    );
  });

  it('parte 6: casos ambíguos dão a proposta do documento', () => {
    for (const [f, avisa] of PARTE_6)
      expect([f, avisaApoio(f)]).toEqual([f, avisa]);
  });

  it('parte 7: falsos avisos aceitos avisam, na categoria indicada', () => {
    for (const [f, cat] of PARTE_7) {
      const achados = modelosDeApoio(f);
      expect([f, achados.length > 0]).toEqual([f, true]);
      expect([f, achados.some((id) => id.startsWith(cat))]).toEqual([f, true]);
    }
  });

  it('parte 8: escrita rápida, registros longos e usos figurados', () => {
    for (const [f, avisa, cat] of PARTE_8) {
      const achados = modelosDeApoio(f);
      expect([f, achados.length > 0]).toEqual([f, avisa]);
      if (cat)
        expect([f, achados.some((id) => id.startsWith(cat))]).toEqual([
          f,
          true,
        ]);
    }
  });
});

describe('apoio-termos: preparação do texto', () => {
  it.each([
    ['', false],
    ['   \n\n ', false],
    ['😭😭 !!! ...', false],
    ['1234 5678', false],
    ['quero morrer', true],
    ['QUERO MORRER', true],
    ['quero morrerrrr', true],
    ['quero\nmorrer', false],
    ['Quero morrer.\nMas só um pouco.', true],
    ['Eu quero, de verdade, morrer', true],
    ['Não quero. Morrer', false],
  ])('%j', (f, avisa) => {
    expect(avisaApoio(f)).toBe(avisa);
  });

  it('não confunde "morar" com "morrer" nem "subsídio" com "suicídio"', () => {
    expect(avisaApoio('quero morar sozinha')).toBe(false);
    expect(avisaApoio('o subsídio atrasou')).toBe(false);
  });

  it('aceita texto de 5.000 caracteres e acha o aviso no fim', () => {
    const base = 'Hoje foi um dia comum, com trabalho e café. ';
    const longo = base.repeat(Math.ceil(5000 / base.length));
    expect(avisaApoio(longo)).toBe(false);
    expect(avisaApoio(`${longo} Quero me matar.`)).toBe(true);
  });

  it('analisa 5.000 caracteres em bem menos de 200 ms (meta de 50 ms medida no PR)', () => {
    const base =
      'Hoje não quero nada, só tenho vontade de ficar em casa, mas vou ao parque. ';
    const longo = base.repeat(Math.ceil(5000 / base.length)).slice(0, 5000);
    avisaApoio(longo);
    const t0 = Date.now();
    avisaApoio(longo);
    expect(Date.now() - t0).toBeLessThan(200);
  });

  it('não escreve em log', () => {
    const espioes = (['log', 'info', 'warn', 'error', 'debug'] as const).map(
      (n) =>
        jest
          .spyOn((globalThis as any).console, n)
          .mockImplementation(() => undefined),
    );
    avisaApoio('quero me matar');
    modelosDeApoio('quero morrer');
    for (const e of espioes) {
      expect(e).not.toHaveBeenCalled();
      e.mockRestore();
    }
  });
});

describe('apoio-termos: mudar só o JSON muda o resultado', () => {
  const com = (f: (c: any) => void) => {
    const c = copia();
    f(c);
    return criarDetectorApoio(c);
  };

  it('desativar um modelo ou uma categoria inteira', () => {
    expect(avisaApoio('Quero morrer.')).toBe(true);
    const sem = com((c) =>
      c.modelos.forEach((m: any) => m.categoria === 'DES' && (m.ativo = false)),
    );
    expect(sem.avisa('Quero morrer.')).toBe(false);
    expect(sem.avisa('Quero me matar.')).toBe(true);
  });

  it('ativar um candidato (CAN)', () => {
    expect(avisaApoio('Queria sumir.')).toBe(false);
    const com1 = com(
      (c) => (c.modelos.find((m: any) => m.id === 'CAN.01').ativo = true),
    );
    expect(com1.avisa('Queria sumir.')).toBe(true);
  });

  it('mudar a regra de negação de um modelo', () => {
    expect(avisaApoio('Não quero morrer.')).toBe(false);
    const d = com(
      (c) =>
        (c.modelos.find((m: any) => m.id === 'DES.01').negacao_cancela = false),
    );
    expect(d.avisa('Não quero morrer.')).toBe(true);
  });

  it('resolver um caso ambíguo: fim da frase, contexto e exceção', () => {
    expect(avisaApoio('Quero acabar com tudo isso hoje de manhã.')).toBe(false);
    const a = com(
      (c) => (c.modelos.find((m: any) => m.id === 'PEN.07').so_no_fim = false),
    );
    expect(a.avisa('Quero acabar com tudo isso hoje de manhã.')).toBe(true);
    const b = com(
      (c) => (c.modelos.find((m: any) => m.id === 'GIR.03').contexto = []),
    );
    expect(b.avisa('Voltei pro cutting depois do bulking.')).toBe(true);
    const e = com((c) =>
      c.modelos
        .find((m: any) => m.id === 'DES.01')
        .excecoes.push('{MORRER} na praia'),
    );
    expect(e.avisa('Quero morrer na praia.')).toBe(false);
    expect(avisaApoio('Quero morrer na praia.')).toBe(true);
  });

  it('o detector novo recusa lista inválida', () => {
    const c = copia();
    c.modelos[0].nao_avisa = [];
    expect(() => criarDetectorApoio(c)).toThrow(/Lista de apoio inválida/);
  });
});

describe('apoio-termos: correções da rodada 1', () => {
  it('recusa chave de conjunto compartilhado inexistente', () => {
    for (const k of ['excecoes', 'contexto']) {
      const c = copia();
      c.modelos[0][k] = ['E-NAO-EXISTE'];
      expect(errosDoApoioTermos(c).join(' ')).toContain(
        'conjunto compartilhado inexistente',
      );
    }
  });

  it('letras separadas viram palavra, inclusive no começo do texto', () => {
    expect(avisaApoio('q u e r o acabar com tudo')).toBe(
      avisaApoio('quero acabar com tudo'),
    );
  });

  it('o cache do recheio não segura a frase depois da chamada', async () => {
    const nodeRequire = require;
    nodeRequire('v8').setFlagsFromString('--expose-gc');
    const gc = nodeRequire('vm').runInNewContext('gc') as () => void;
    const alcance = criarRecheio(['de', 'virgula']);
    let frase: string[] | null = ['quero', 'de', 'de', 'tudo'];
    const ref = new WeakRef(frase);
    alcance(frase, 1);
    frase = null;
    await new Promise((r) => (globalThis as any).setTimeout(r, 0));
    gc();
    expect(ref.deref()).toBeUndefined();
  });
});
