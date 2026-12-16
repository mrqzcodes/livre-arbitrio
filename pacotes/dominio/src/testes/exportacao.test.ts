import { describe, expect, it, jest } from '@jest/globals';
import { VERSAO_CATALOGO } from '../catalogo';
import {
  montarArquivo,
  planejarImportacao,
  validarArquivo,
  type ArquivoExportado,
  type DadosDoDiario,
  type RegistroExportado,
} from '../exportacao';

const diario = (): DadosDoDiario => ({
  registros: [
    {
      id: '00000000-0000-7000-8000-000000000001',
      criado_em: '2026-11-20T10:00:00Z',
      dia_local: '2026-11-20',
      tipo: 'escolha',
      texto: 'texto fictício um',
      prazo_retorno: '7_dias',
    },
    {
      id: '00000000-0000-7000-8000-000000000002',
      criado_em: '2026-11-21T10:00:00Z',
      dia_local: '2026-11-21',
      tipo: 'vivencia',
      texto: 'texto fictício dois',
    },
    {
      id: '00000000-0000-7000-8000-000000000003',
      criado_em: '2026-11-27T10:00:00Z',
      dia_local: '2026-11-27',
      tipo: 'retorno',
      escolha_id: '00000000-0000-7000-8000-000000000001',
    },
  ],
  registro_pilares: [
    {
      registro_id: '00000000-0000-7000-8000-000000000001',
      pilar: 'relacionamento',
      parte: 'relacionamento.amoroso',
    },
    {
      registro_id: '00000000-0000-7000-8000-000000000002',
      pilar: 'relacionamento',
      parte: 'relacionamento.familia',
    },
  ],
  registro_emocoes: [
    {
      registro_id: '00000000-0000-7000-8000-000000000001',
      emocao: 'alegria',
      intensidade: 'alta',
    },
    { registro_id: '00000000-0000-7000-8000-000000000002', emocao: 'calma' },
  ],
  analises: [
    {
      id: '00000000-0000-7000-8000-0000000000a1',
      tipo: 'dia',
      periodo_inicio: '2026-11-20',
      periodo_fim: '2026-11-20',
      texto: 'análise fictícia',
      registros_considerados: [
        '00000000-0000-7000-8000-000000000001',
        '00000000-0000-7000-8000-0000000000ff',
      ],
      criado_em: '2026-11-20T23:00:00Z',
    },
  ],
  consentimentos: [
    {
      tipo: 'ia',
      versao_texto: '1',
      aceito: true,
      data: '2026-11-20T09:00:00Z',
    },
  ],
  preferencias: [{ chave: 'pilares_visiveis', valor: ['relacionamento'] }],
  pedidos_retorno: [],
});

const registroNaPosicao = (
  dados: DadosDoDiario,
  posicao: number,
): RegistroExportado => {
  const registro = dados.registros[posicao];
  if (!registro) throw new Error('sem registro');
  return registro;
};

const arquivo = (dados = diario()): ArquivoExportado =>
  montarArquivo(dados, '2026-11-28T12:00:00Z');
const valido = (valor: unknown): ArquivoExportado => {
  const validacao = validarArquivo(valor);
  if (!validacao.valido) throw new Error('esperado válido');
  return validacao.arquivo;
};
const nenhum = {
  registros: [],
  analises: [],
  escolhas: [],
  preferencias: [],
};

describe('montarArquivo', () => {
  it('traz identificação, versões, data e dados', () => {
    const arquivoMontado = arquivo();
    expect(arquivoMontado).toMatchObject({
      formato: 'livre-arbitrio-diario',
      versao_formato: 2,
      versao_catalogo: VERSAO_CATALOGO,
      exportado_em: '2026-11-28T12:00:00Z',
    });
    expect(arquivoMontado.dados).toEqual(diario());
  });
});

describe('validarArquivo', () => {
  it('aceita o arquivo montado, inclusive depois de JSON', () => {
    expect(validarArquivo(arquivo()).valido).toBe(true);
    expect(validarArquivo(JSON.parse(JSON.stringify(arquivo()))).valido).toBe(
      true,
    );
  });

  describe('consentimentos (decisão do #19)', () => {
    const mudar = (alterar: (dados: Record<string, unknown>) => void) => {
      const arquivoBruto = JSON.parse(JSON.stringify(arquivo()));
      alterar(arquivoBruto.dados);
      return validarArquivo(arquivoBruto);
    };
    it.each([
      [
        'linha malformada',
        (dados: Record<string, unknown>) =>
          (dados.consentimentos = [{ aceito: 'sim', x: 1 }]),
      ],
      [
        'não é lista',
        (dados: Record<string, unknown>) => (dados.consentimentos = 'x'),
      ],
      [
        'null',
        (dados: Record<string, unknown>) => (dados.consentimentos = null),
      ],
      [
        'chave ausente',
        (dados: Record<string, unknown>) => delete dados.consentimentos,
      ],
    ])('%s não invalida o arquivo', (_nome, alteracao) => {
      expect(mudar(alteracao).valido).toBe(true);
    });

    it('a cópia validada traz consentimentos vazio', () => {
      const validacao = mudar(() => undefined);
      expect(
        validacao.valido && validacao.arquivo.dados.consentimentos,
      ).toEqual([]);
      const validacaoComConsentimento = mudar(
        (dados) => (dados.consentimentos = [{ aceito: 'sim' }]),
      );
      expect(
        validacaoComConsentimento.valido &&
          validacaoComConsentimento.arquivo.dados.consentimentos,
      ).toEqual([]);
    });
  });

  it('aceita diário vazio', () => {
    const vazio: DadosDoDiario = {
      registros: [],
      registro_pilares: [],
      registro_emocoes: [],
      analises: [],
      consentimentos: [],
      preferencias: [],
      pedidos_retorno: [],
    };
    expect(validarArquivo(arquivo(vazio)).valido).toBe(true);
  });

  const erros = (valor: unknown): string[] => {
    const validacao = validarArquivo(valor);
    return validacao.valido ? [] : validacao.erros;
  };
  const mexer = (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- mexe no JSON à mão
    alterar: (arquivoAlterado: Record<string, any>) => void,
  ): unknown => {
    const arquivoCopiado = JSON.parse(JSON.stringify(arquivo()));
    alterar(arquivoCopiado);
    return arquivoCopiado;
  };

  it.each([
    ['null', null, /^arquivo: não é objeto$/],
    ['lista', [], /^arquivo: não é objeto$/],
    ['texto', 'x', /^arquivo: não é objeto$/],
  ])('recusa %s', (_nome, valor, padrao) => {
    expect(erros(valor)).toEqual([expect.stringMatching(padrao)]);
  });

  it('recusa formato e versão do formato desconhecidos', () => {
    expect(
      erros(mexer((arquivoAlterado) => (arquivoAlterado.formato = 'outro'))),
    ).toEqual(['formato: inválido']);
    expect(
      erros(mexer((arquivoAlterado) => (arquivoAlterado.versao_formato = 3))),
    ).toEqual(['versao_formato: versão desconhecida']);
    expect(
      erros(mexer((arquivoAlterado) => (arquivoAlterado.versao_formato = '1'))),
    ).toEqual(['versao_formato: versão desconhecida']);
  });

  it('recusa campos extras sem citar o nome', () => {
    expect(
      erros(mexer((arquivoAlterado) => (arquivoAlterado.segredo = 1))),
    ).toEqual(['arquivo: campo não permitido']);
    expect(
      erros(
        mexer((arquivoAlterado) => (arquivoAlterado.dados.extra = [])),
      ).join(),
    ).toMatch(/^dados: campo não permitido$/);
    expect(
      erros(
        mexer(
          (arquivoAlterado) => (arquivoAlterado.dados.registros[1].extra = 1),
        ),
      ),
    ).toEqual(['dados.registros[1]: campo não permitido']);
  });

  it('recusa tipos errados e traz só o caminho', () => {
    expect(
      erros(
        mexer(
          (arquivoAlterado) => (arquivoAlterado.dados.registros[0].texto = 5),
        ),
      ),
    ).toEqual(['dados.registros[0].texto: inválido']);
    expect(
      erros(
        mexer(
          (arquivoAlterado) =>
            (arquivoAlterado.dados.registros[0].tipo = 'opiniao'),
        ),
      ),
    ).toEqual(['dados.registros[0].tipo: inválido']);
    expect(
      erros(
        mexer(
          (arquivoAlterado) => (arquivoAlterado.dados.registros[0].id = ''),
        ),
      ),
    ).toContain('dados.registros[0].id: inválido');
    expect(
      erros(mexer((arquivoAlterado) => (arquivoAlterado.dados.analises = {}))),
    ).toEqual(['dados.analises: esperado lista']);
    expect(
      erros(
        mexer((arquivoAlterado) => (arquivoAlterado.dados.registros[0] = 7)),
      ),
    ).toContain('dados.registros[0]: não é objeto');
    expect(
      erros(mexer((arquivoAlterado) => (arquivoAlterado.dados = null))),
    ).toEqual(['dados: não é objeto']);
  });

  it('não vaza valores nas mensagens', () => {
    const mensagens = erros(
      mexer((arquivoAlterado) => {
        arquivoAlterado.dados.registros[0].texto = 123456;
        arquivoAlterado.dados.registros[0].id = 'segredo-id';
        arquivoAlterado.dados.registros[1].id = 'segredo-id';
      }),
    );
    expect(mensagens.length).toBeGreaterThan(0);
    expect(mensagens.join('|')).not.toMatch(/segredo|123456|fictício/);
  });

  it('recusa id repetido, retorno sem escolha e linhas órfãs', () => {
    expect(
      erros(
        mexer(
          (arquivoAlterado) =>
            (arquivoAlterado.dados.registros[1].id =
              '00000000-0000-7000-8000-000000000001'),
        ),
      ),
    ).toContain('dados.registros: id repetido');
    expect(
      erros(
        mexer(
          (arquivoAlterado) =>
            delete arquivoAlterado.dados.registros[2].escolha_id,
        ),
      ),
    ).toContain('dados.registros: retorno sem escolha_id');
    expect(
      erros(
        mexer(
          (arquivoAlterado) =>
            (arquivoAlterado.dados.registro_emocoes[0].registro_id =
              '00000000-0000-7000-8000-0000000000ff'),
        ),
      ),
    ).toEqual(['dados: pilar ou emoção sem registro no arquivo']);
  });
});

describe('planejarImportacao', () => {
  it('exportar e importar no mesmo aparelho não muda nada', () => {
    const dados = diario();
    const plano = planejarImportacao(
      valido(JSON.parse(JSON.stringify(arquivo(dados)))),
      {
        registros: dados.registros.map((registro) => registro.id),
        analises: dados.analises.map((analise) => analise.id),
        escolhas: ['00000000-0000-7000-8000-000000000001'],
        preferencias: ['pilares_visiveis'],
      },
      new Set<string>(),
    );
    expect(plano.contagem).toEqual({
      entraram: 0,
      ja_existiam: 4,
      recusados: 0,
    });
    expect(plano.preferencias).toEqual([]);
    expect(plano.registros).toEqual([]);
    expect(plano.registro_pilares).toEqual([]);
    expect(plano.registro_emocoes).toEqual([]);
    expect(plano.analises).toEqual([]);
  });

  it('item novo entra com pilares e emoções; análise entra por id', () => {
    const dados = diario();
    dados.registros[1] = {
      ...registroNaPosicao(dados, 1),
      texto: 'ação 😀 coração',
    };
    const plano = planejarImportacao(
      valido(JSON.parse(JSON.stringify(arquivo(dados)))),
      nenhum,
      new Set<string>(),
    );
    expect(plano.contagem).toEqual({
      entraram: 4,
      ja_existiam: 0,
      recusados: 0,
    });
    expect(plano.registros).toEqual(
      dados.registros.map((registroDoDiario) => ({
        ...registroDoDiario,
        alerta_apoio: false,
      })),
    );
    expect(plano.registro_pilares).toEqual(dados.registro_pilares);
    expect(plano.registro_emocoes).toEqual(dados.registro_emocoes);
    expect(plano.analises).toEqual(dados.analises);
  });

  it('arquivo alterado à mão não muda registro existente', () => {
    const dados = diario();
    dados.registros[1] = {
      ...registroNaPosicao(dados, 1),
      texto: 'texto trocado',
    };
    dados.registro_pilares = [
      {
        registro_id: '00000000-0000-7000-8000-000000000002',
        pilar: 'saude',
        parte: 'saude.corpo',
      },
    ];
    dados.registro_emocoes = [
      { registro_id: '00000000-0000-7000-8000-000000000002', emocao: 'amor' },
    ];
    const plano = planejarImportacao(
      arquivo(dados),
      {
        registros: ['00000000-0000-7000-8000-000000000002'],
        analises: ['00000000-0000-7000-8000-0000000000a1'],
        escolhas: [],
        preferencias: [],
      },
      new Set<string>(),
    );
    expect(plano.contagem).toEqual({
      entraram: 2,
      ja_existiam: 2,
      recusados: 0,
    });
    expect(plano.registros.map((registro) => registro.id)).toEqual([
      '00000000-0000-7000-8000-000000000001',
      '00000000-0000-7000-8000-000000000003',
    ]);
    expect(plano.registro_pilares).toEqual([]);
    expect(plano.registro_emocoes).toEqual([]);
  });

  it('recusa emoção, pilar, parte e intensidade fora do catálogo; filhos não entram', () => {
    for (const mexer of [
      (dados: DadosDoDiario) =>
        (dados.registro_emocoes[1] = {
          registro_id: '00000000-0000-7000-8000-000000000002',
          emocao: 'inexistente',
        }),
      (dados: DadosDoDiario) =>
        (dados.registro_emocoes[1] = {
          registro_id: '00000000-0000-7000-8000-000000000002',
          emocao: 'calma',
          intensidade: 'enorme',
        }),
      (dados: DadosDoDiario) =>
        (dados.registro_pilares[1] = {
          registro_id: '00000000-0000-7000-8000-000000000002',
          pilar: 'x',
          parte: 'x.y',
        }),
      (dados: DadosDoDiario) =>
        (dados.registro_pilares[1] = {
          registro_id: '00000000-0000-7000-8000-000000000002',
          pilar: 'relacionamento',
          parte: 'saude.corpo',
        }),
    ]) {
      const dados = diario();
      mexer(dados);
      const plano = planejarImportacao(
        arquivo(dados),
        nenhum,
        new Set<string>(),
      );
      expect(plano.contagem).toEqual({
        entraram: 3,
        ja_existiam: 0,
        recusados: 1,
      });
      expect(plano.registros.map((registro) => registro.id)).toEqual([
        '00000000-0000-7000-8000-000000000001',
        '00000000-0000-7000-8000-000000000003',
      ]);
      expect(
        plano.registro_pilares.every(
          (pilar) =>
            pilar.registro_id !== '00000000-0000-7000-8000-000000000002',
        ),
      ).toBe(true);
      expect(
        plano.registro_emocoes.every(
          (emocao) =>
            emocao.registro_id !== '00000000-0000-7000-8000-000000000002',
        ),
      ).toBe(true);
    }
  });

  it.each(['2026-02-30', '2026-13-01', '20-11-2026', ''])(
    'recusa dia_local inválido %p',
    (dia) => {
      const dados = diario();
      dados.registros[1] = { ...registroNaPosicao(dados, 1), dia_local: dia };
      expect(
        planejarImportacao(arquivo(dados), nenhum, new Set<string>()).contagem,
      ).toEqual({
        entraram: 3,
        ja_existiam: 0,
        recusados: 1,
      });
    },
  );

  it.each([
    ['prazo fora do catálogo', { prazo_retorno: 'abc' }],
    ['escolha sem prazo', { prazo_retorno: null }],
    ['data_retorno inválida', { data_retorno: '2026-02-30' }],
  ])(
    'recusa só a escolha com %s e o retorno ligado a ela',
    (_nome, mudanca) => {
      const dados = diario();
      dados.registros[0] = { ...registroNaPosicao(dados, 0), ...mudanca };
      const plano = planejarImportacao(
        arquivo(dados),
        nenhum,
        new Set<string>(),
      );
      expect(plano.contagem).toEqual({
        entraram: 2,
        ja_existiam: 0,
        recusados: 2,
      });
      expect(plano.registros.map((registro) => registro.id)).toEqual([
        '00000000-0000-7000-8000-000000000002',
      ]);
    },
  );

  it('aceita data_retorno válida diferente do cálculo', () => {
    const dados = diario();
    dados.registros[0] = {
      ...registroNaPosicao(dados, 0),
      data_retorno: '2030-01-01',
    };
    expect(
      planejarImportacao(arquivo(dados), nenhum, new Set<string>()).contagem
        .recusados,
    ).toBe(0);
  });

  it('recusa só o registro com pilar e parte repetidos', () => {
    const dados = diario();
    dados.registro_pilares.push({ ...dados.registro_pilares[1]! });
    const plano = planejarImportacao(arquivo(dados), nenhum, new Set<string>());
    expect(plano.contagem.recusados).toBe(1);
    expect(plano.registros.map((registro) => registro.id)).toEqual([
      '00000000-0000-7000-8000-000000000001',
      '00000000-0000-7000-8000-000000000003',
    ]);
  });

  it('recusa só o registro com emoção repetida', () => {
    const dados = diario();
    dados.registro_emocoes.push({ ...dados.registro_emocoes[0]! });
    const plano = planejarImportacao(arquivo(dados), nenhum, new Set<string>());
    expect(plano.contagem.recusados).toBe(2); // r1 e o retorno r3
    expect(plano.registros.map((registro) => registro.id)).toEqual([
      '00000000-0000-7000-8000-000000000002',
    ]);
  });

  it.each(['ontem', '2026-02-30T10:00:00Z', '2026-11-20', ''])(
    'recusa só o registro com criado_em inválido %p',
    (criado) => {
      const dados = diario();
      dados.registros[1] = {
        ...registroNaPosicao(dados, 1),
        criado_em: criado,
      };
      const plano = planejarImportacao(
        arquivo(dados),
        nenhum,
        new Set<string>(),
      );
      expect(plano.contagem.recusados).toBe(1);
      expect(plano.registros.map((registro) => registro.id)).toEqual([
        '00000000-0000-7000-8000-000000000001',
        '00000000-0000-7000-8000-000000000003',
      ]);
    },
  );

  it('aceita 29/02 de ano bissexto', () => {
    const dados = diario();
    dados.registros[1] = {
      ...registroNaPosicao(dados, 1),
      dia_local: '2028-02-29',
    };
    expect(
      planejarImportacao(arquivo(dados), nenhum, new Set<string>()).contagem
        .recusados,
    ).toBe(0);
  });

  it('retorno aponta para escolha que não existe no arquivo nem no aparelho: recusado', () => {
    const dados = diario();
    dados.registros = [registroNaPosicao(dados, 2)];
    dados.registro_pilares = [];
    dados.registro_emocoes = [];
    expect(
      planejarImportacao(arquivo(dados), nenhum, new Set<string>()).contagem,
    ).toEqual({
      entraram: 1,
      ja_existiam: 0,
      recusados: 1,
    });
  });

  it('retorno cuja escolha já está no aparelho entra', () => {
    const dados = diario();
    dados.registros = [registroNaPosicao(dados, 2)];
    dados.registro_pilares = [];
    dados.registro_emocoes = [];
    dados.analises = [];
    const plano = planejarImportacao(
      arquivo(dados),
      {
        registros: ['00000000-0000-7000-8000-000000000001'],
        analises: [],
        escolhas: ['00000000-0000-7000-8000-000000000001'],
        preferencias: [],
      },
      new Set<string>(),
    );
    expect(plano.contagem).toEqual({
      entraram: 1,
      ja_existiam: 0,
      recusados: 0,
    });
  });

  it('retorno cuja escolha do arquivo foi recusada também é recusado', () => {
    const dados = diario();
    dados.registros[0] = { ...registroNaPosicao(dados, 0), dia_local: 'ruim' };
    const plano = planejarImportacao(arquivo(dados), nenhum, new Set<string>());
    expect(plano.contagem).toEqual({
      entraram: 2,
      ja_existiam: 0,
      recusados: 2,
    });
    expect(plano.registros.map((registro) => registro.id)).toEqual([
      '00000000-0000-7000-8000-000000000002',
    ]);
  });

  it('retorno cujo escolha_id aponta para vivência do arquivo é recusado', () => {
    const dados = diario();
    dados.registros[2] = {
      ...registroNaPosicao(dados, 2),
      escolha_id: '00000000-0000-7000-8000-000000000002',
    };
    expect(
      planejarImportacao(arquivo(dados), nenhum, new Set<string>()).contagem
        .recusados,
    ).toBe(1);
  });

  it('versão de catálogo diferente: aceita se os códigos existem', () => {
    const arquivoMontado = arquivo();
    arquivoMontado.versao_catalogo = VERSAO_CATALOGO + 5;
    expect(
      planejarImportacao(valido(arquivoMontado), nenhum, new Set<string>())
        .contagem.entraram,
    ).toBe(4);
  });

  // Regra do Eli (#19): consentimentos nunca são importados.
  it('consentimento aceito no arquivo não aparece no plano nem nas contagens', () => {
    const plano = planejarImportacao(arquivo(), nenhum, new Set<string>());
    expect(Object.keys(plano).sort()).toEqual([
      'analises',
      'contagem',
      'pedidos_retorno',
      'preferencias',
      'registro_emocoes',
      'registro_pilares',
      'registros',
    ]);
    expect(plano.contagem).toEqual({
      entraram: 4,
      ja_existiam: 0,
      recusados: 0,
    });
  });

  it('preferência nova entra, sem entrar nas contagens', () => {
    const plano = planejarImportacao(arquivo(), nenhum, new Set<string>());
    expect(plano.preferencias).toEqual(diario().preferencias);
    expect(plano.contagem.entraram).toBe(4);
  });

  it('preferência com chave já existente fica com o valor do aparelho', () => {
    const plano = planejarImportacao(
      arquivo(),
      {
        ...nenhum,
        preferencias: ['pilares_visiveis'],
      },
      new Set<string>(),
    );
    expect(plano.preferencias).toEqual([]);
    expect(plano.contagem).toEqual({
      entraram: 4,
      ja_existiam: 0,
      recusados: 0,
    });
  });

  it('chave repetida no arquivo e já existente no aparelho: nada entra', () => {
    const dados = diario();
    dados.preferencias = [
      { chave: 'armazenamento_persistente', valor: true },
      { chave: 'armazenamento_persistente', valor: false },
    ];
    const plano = planejarImportacao(
      arquivo(dados),
      {
        ...nenhum,
        preferencias: ['armazenamento_persistente'],
      },
      new Set<string>(),
    );
    expect(plano.preferencias).toEqual([]);
  });

  it('chave de preferência repetida no arquivo entra uma vez só', () => {
    const dados = diario();
    dados.preferencias = [
      { chave: 'armazenamento_persistente', valor: true },
      { chave: 'armazenamento_persistente', valor: false },
    ];
    expect(
      planejarImportacao(arquivo(dados), nenhum, new Set<string>())
        .preferencias,
    ).toEqual([{ chave: 'armazenamento_persistente', valor: true }]);
  });

  describe('preferência fora da lista (DA-04)', () => {
    const casos: [string, unknown, unknown][] = [
      ['chave desconhecida', 'k', true],
      ['chave de protótipo', 'toString', true],
      ['chave __proto__', '__proto__', true],
      ['chave constructor', 'constructor', true],
      [
        'lista com propriedade própria',
        'pilares_visiveis',
        Object.assign(['saude'], { x: 'texto fictício' }),
      ],
      ['lista esparsa', 'pilares_visiveis', new Array(1)],
      ['tipo errado', 'armazenamento_persistente', 'sim'],
      ['texto livre em chave válida', 'pilares_visiveis', 'texto fictício'],
      ['pilar fora do catálogo', 'pilares_visiveis', ['inexistente']],
      ['pilar repetido', 'pilares_visiveis', ['saude', 'saude']],
    ];
    it.each(casos)(
      '%s: arquivo válido, preferência ignorada',
      (_nome, chave, valor) => {
        const dados = diario();
        dados.preferencias = [{ chave, valor } as never];
        const validacao = validarArquivo(arquivo(dados));
        expect(validacao.valido).toBe(true);
        if (validacao.valido)
          expect(validacao.arquivo.dados.preferencias).toEqual([]);
      },
    );

    it.each(casos)(
      '%s: fora do plano e das contagens',
      (_nome, chave, valor) => {
        const dados = diario();
        dados.preferencias = [{ chave, valor } as never];
        const plano = planejarImportacao(
          arquivo(dados),
          nenhum,
          new Set<string>(),
        );
        expect(plano.preferencias).toEqual([]);
        expect(plano.contagem.entraram).toBe(4);
      },
    );

    it('linha malformada é ignorada; campo extra é descartado e a linha entra', () => {
      const dados = diario();
      dados.preferencias = [
        { valor: true } as never,
        'x' as never,
        { chave: 'armazenamento_persistente' } as never,
        {
          chave: 'armazenamento_persistente',
          valor: true,
          extra: 'x',
        } as never,
      ];
      const validacao = validarArquivo(arquivo(dados));
      expect(validacao.valido).toBe(true);
      if (validacao.valido)
        expect(validacao.arquivo.dados.preferencias).toEqual([
          { chave: 'armazenamento_persistente', valor: true },
        ]);
    });

    it('tabela que não é lista invalida o arquivo', () => {
      const arquivoMontado = arquivo();
      const validacao = validarArquivo({
        ...arquivoMontado,
        dados: { ...arquivoMontado.dados, preferencias: 'x' },
      });
      expect(validacao.valido).toBe(false);
    });

    it('pilares_visiveis válido entra', () => {
      const dados = diario();
      dados.preferencias = [
        { chave: 'pilares_visiveis', valor: ['saude', 'fe'] },
      ];
      expect(
        planejarImportacao(arquivo(dados), nenhum, new Set<string>())
          .preferencias,
      ).toEqual(dados.preferencias);
    });
  });

  describe('limite de texto', () => {
    const comTexto = (texto: string) => {
      const dados = diario();
      dados.registros = [{ ...registroNaPosicao(dados, 1), texto }];
      dados.registro_pilares = [];
      dados.registro_emocoes = [];
      dados.analises = [];
      return planejarImportacao(arquivo(dados), nenhum, new Set<string>());
    };
    const familia = '👨‍👩‍👧‍👦'; // 1 grafema, 7 code points

    it('5000 grafemas: aceito, sem cortar', () => {
      const texto = 'a'.repeat(5000);
      const plano = comTexto(texto);
      expect(plano.contagem).toEqual({
        entraram: 1,
        ja_existiam: 0,
        recusados: 0,
      });
      expect(plano.registros[0]?.texto).toBe(texto);
    });

    it('5001 grafemas: recusado', () => {
      const plano = comTexto('a'.repeat(5001));
      expect(plano.contagem).toEqual({
        entraram: 0,
        ja_existiam: 0,
        recusados: 1,
      });
      expect(plano.registros).toEqual([]);
    });

    it('grafema combinado (e + U+0301) conta como 1', () => {
      const grafemaCombinado = 'é';
      expect(comTexto(grafemaCombinado.repeat(5000)).contagem.recusados).toBe(
        0,
      );
      expect(comTexto(grafemaCombinado.repeat(5001)).contagem.recusados).toBe(
        1,
      );
    });

    it('emoji de vários code points conta como 1 grafema no limite', () => {
      expect(comTexto(familia.repeat(5000)).contagem.recusados).toBe(0);
      expect(comTexto(familia.repeat(5001)).contagem.recusados).toBe(1);
      expect(comTexto('a'.repeat(4999) + familia).contagem.recusados).toBe(0);
    });
  });
});

describe('validarArquivo: limite de erros durante a validação', () => {
  it('a lista de erros nunca passa de 50, nem antes do retorno', () => {
    const arquivo = montarArquivo(diario(), '2026-11-22T10:00:00Z');
    const registrosVazios = Array.from({ length: 500 }, () => ({}));
    const arquivoInvalido = {
      ...arquivo,
      dados: { ...arquivo.dados, registros: registrosVazios },
    };
    const pushOriginal = Array.prototype.push;
    let maiorTamanhoDaListaDeTextos = 0;
    const espiao = jest
      .spyOn(Array.prototype, 'push')
      .mockImplementation(function (this: unknown[], ...itens: unknown[]) {
        const tamanho = pushOriginal.apply(this, itens);
        if (typeof itens[0] === 'string')
          maiorTamanhoDaListaDeTextos = Math.max(
            maiorTamanhoDaListaDeTextos,
            tamanho,
          );
        return tamanho;
      });
    const resultado = validarArquivo(arquivoInvalido);
    espiao.mockRestore();
    expect(resultado.valido).toBe(false);
    expect(maiorTamanhoDaListaDeTextos).toBe(50);
    if (!resultado.valido) {
      expect(resultado.erros).toHaveLength(50);
      expect(resultado.erros[0]).toBe('dados.registros[0].id: inválido');
    }
  });
});

describe('validarArquivo: para de ler com a lista de erros cheia', () => {
  it('não lê as linhas depois da lista cheia, em nenhuma tabela', () => {
    const leituras: string[] = [];
    const linhaQueAcusaLeitura = (tabela: string) =>
      new Proxy(
        {},
        {
          get: (_alvo, chave) =>
            void leituras.push(`${tabela}:${String(chave)}`),
          ownKeys: () => {
            leituras.push(`${tabela}:chaves`);
            return [];
          },
        },
      );
    const arquivo = montarArquivo(diario(), '2026-11-22T10:00:00Z');
    const registros = [
      ...Array.from({ length: 60 }, () => ({})),
      linhaQueAcusaLeitura('registros'),
    ];
    const resultado = validarArquivo({
      ...arquivo,
      dados: {
        ...arquivo.dados,
        registros,
        registro_pilares: [linhaQueAcusaLeitura('pilares')],
        analises: [linhaQueAcusaLeitura('analises')],
      },
    });
    expect(resultado.valido).toBe(false);
    expect(leituras).toEqual([]);
    if (!resultado.valido) {
      expect(resultado.erros).toHaveLength(50);
      expect(resultado.erros[0]).toBe('dados.registros[0].id: inválido');
      expect(resultado.erros[49]).toBe(
        'dados.registros[12].criado_em: inválido',
      );
    }
  });
  it('arquivo com poucos erros é percorrido por inteiro', () => {
    const arquivo = montarArquivo(diario(), '2026-11-22T10:00:00Z');
    const resultado = validarArquivo({
      ...arquivo,
      dados: {
        ...arquivo.dados,
        registros: [{}, ...arquivo.dados.registros],
        analises: [{}],
      },
    });
    expect(resultado.valido).toBe(false);
    if (!resultado.valido) {
      expect(resultado.erros).toContain('dados.analises[0].id: inválido');
      expect(resultado.erros.length).toBeLessThan(50);
    }
  });
});
