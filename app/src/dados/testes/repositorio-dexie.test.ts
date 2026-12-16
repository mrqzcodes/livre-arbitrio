import 'fake-indexeddb/auto';
import Dexie, { type Table } from 'dexie';
import { CATALOGO, dataDoRetorno } from '@livre-arbitrio/dominio';
import { diaLocalDe } from '../dia-local';
import { RepositorioDexie } from '../repositorio-dexie';
import type { NovoRegistro } from '../repositorio';
import { uuidV7 } from '../uuid-v7';

const pilar = CATALOGO.pilares[0]!;
const parte = pilar.partes[0]!.codigo;
const leve = CATALOGO.emocoes.find((e) => e.grupo === 'leve')!.codigo;
const pesada = CATALOGO.emocoes.find((e) => e.grupo === 'pesada')!.codigo;

const base: NovoRegistro = {
  tipo: 'vivencia',
  texto: 'texto ficticio',
  pilares: [{ pilar: pilar.codigo, parte }],
  emocoes: [{ emocao: leve, intensidade: 'alta' }, { emocao: pesada }],
};

let relogio = new Date(2026, 0, 31, 23, 30);
let repo: RepositorioDexie;
let n = 0;
let nome = '';

beforeEach(() => {
  nome = `teste-${n++}`; // o Dexie guarda o indexedDB da importacao: um banco por teste
  relogio = new Date(2026, 0, 31, 23, 30);
  repo = new RepositorioDexie(nome, () => relogio);
});
afterEach(() => {
  jest.restoreAllMocks(); // spy restaurado mesmo se uma asserção falhar
  repo.fechar();
});

describe('uuidV7', () => {
  it('tem versao 7, variante 10 e prefixo do tempo', () => {
    const id = uuidV7(0x018f_1234_5678);
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(id.startsWith('018f1234-5678')).toBe(true);
  });
  it.each([0x00, 0xff])('versao 7 e variante 10 com aleatorio %i', (v) => {
    const id = uuidV7(0, (n) => new Uint8Array(n).fill(v));
    expect(id[14]).toBe('7');
    expect('89ab').toContain(id[19]!);
  });
  it('ordena pelo tempo e nao repete', () => {
    const a = uuidV7(1000);
    const b = uuidV7(2000);
    expect(a < b).toBe(true);
    expect(uuidV7(1000)).not.toBe(a);
  });
});

describe('diaLocalDe', () => {
  it('usa o dia do aparelho, nao o UTC', () => {
    expect(diaLocalDe(new Date(2026, 0, 31, 23, 59))).toBe('2026-01-31');
    expect(diaLocalDe(new Date(2026, 1, 1, 0, 0))).toBe('2026-02-01');
    expect(diaLocalDe(new Date(2028, 1, 29, 12))).toBe('2028-02-29');
  });
  it('23:30 local ja e o dia seguinte em UTC e fica no dia local', () => {
    expect(process.env.TZ).toBe('America/Sao_Paulo');
    const d = new Date(2026, 0, 31, 23, 30);
    expect(d.getUTCDate()).toBe(1);
    expect(diaLocalDe(d)).toBe('2026-01-31');
  });
});

describe('guardarRegistro', () => {
  it('grava registro, pilares e emocoes por codigo', async () => {
    const r = await repo.guardarRegistro(base);
    expect(r.registro.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(r.registro.dia_local).toBe('2026-01-31');
    expect(r.registro.status_ia).toBe('pendente');
    expect(r.registro.peso_final).toBe(r.registro.nota_emocoes);
    expect(r.registro.data_retorno).toBeNull();
    const lido = await repo.buscarRegistro(r.registro.id);
    expect(lido).toEqual(r);
    expect(lido?.pilares).toEqual([
      { registro_id: r.registro.id, pilar: pilar.codigo, parte },
    ]);
    expect(lido?.emocoes).toHaveLength(2);
    expect(lido?.emocoes.find((e) => e.emocao === pesada)).not.toHaveProperty(
      'intensidade',
    );
  });

  it('dia_local fica gravado mesmo se o relogio mudar depois', async () => {
    const r = await repo.guardarRegistro(base);
    relogio = new Date(2026, 5, 1, 8);
    expect((await repo.buscarRegistro(r.registro.id))?.registro.dia_local).toBe(
      '2026-01-31',
    );
  });

  it('sem texto vira sem_texto', async () => {
    const r = await repo.guardarRegistro({ ...base, texto: undefined });
    expect(r.registro.texto).toBe('');
    expect(r.registro.status_ia).toBe('sem_texto');
  });

  it('valores exatos de data_retorno a partir de 31/01/2026', () => {
    expect(
      Object.fromEntries(
        CATALOGO.prazos.map((p) => [
          p.codigo,
          dataDoRetorno('2026-01-31', p.codigo),
        ]),
      ),
    ).toEqual({
      '7_dias': '2026-02-07',
      '30_dias': '2026-03-02',
      '3_meses': '2026-04-30',
    });
  });

  it.each(CATALOGO.prazos.map((p) => [p.codigo, p.codigo]))(
    'escolha com prazo %s grava o data_retorno do dominio',
    async (codigo) => {
      const r = await repo.guardarRegistro({
        ...base,
        tipo: 'escolha',
        prazo_retorno: codigo,
      });
      expect(r.registro.prazo_retorno).toBe(codigo);
      expect(r.registro.data_retorno).toBe(dataDoRetorno('2026-01-31', codigo));
    },
  );

  it('retorno liga a escolha', async () => {
    const e = await repo.guardarRegistro({
      ...base,
      tipo: 'escolha',
      prazo_retorno: CATALOGO.prazos[0]!.codigo,
    });
    const r = await repo.guardarRegistro({
      ...base,
      tipo: 'retorno',
      escolha_id: e.registro.id,
    });
    expect(r.registro.escolha_id).toBe(e.registro.id);
  });

  it.each([
    ['sem pilar', { pilares: [] }],
    ['sem emocao', { emocoes: [] }],
    ['pilar fora do catalogo', { pilares: [{ pilar: 'x', parte: 'x.y' }] }],
    [
      'parte de outro pilar',
      { pilares: [{ pilar: pilar.codigo, parte: 'x.y' }] },
    ],
    ['emocao fora do catalogo', { emocoes: [{ emocao: 'x' }] }],
    ['intensidade invalida', { emocoes: [{ emocao: leve, intensidade: 'x' }] }],
    ['escolha sem prazo', { tipo: 'escolha' as const }],
    ['retorno sem escolha_id', { tipo: 'retorno' as const }],
    ['texto acima do limite', { texto: 'a'.repeat(5001) }],
    [
      'pilar duplicado',
      {
        pilares: [
          { pilar: pilar.codigo, parte },
          { pilar: pilar.codigo, parte },
        ],
      },
    ],
    ['emocao duplicada', { emocoes: [{ emocao: leve }, { emocao: leve }] }],
  ])('rejeita %s e nao grava nada', async (_nome, troca) => {
    await expect(repo.guardarRegistro({ ...base, ...troca })).rejects.toThrow();
    expect(await repo.listarRegistros()).toEqual([]);
  });

  it('erro nao traz texto, pilar, parte ou emocao', async () => {
    const segredo = 'segredo-ficticio';
    const proibidos = [
      segredo,
      pilar.codigo,
      parte,
      leve,
      pesada,
      'codigo-inexistente',
      'intensidade-inexistente',
    ];
    const entradas: Partial<NovoRegistro>[] = [
      { pilares: [] },
      { pilares: [{ pilar: 'codigo-inexistente', parte: 'x.y' }] },
      { pilares: [{ pilar: pilar.codigo, parte: 'codigo-inexistente' }] },
      {
        pilares: [
          { pilar: pilar.codigo, parte },
          { pilar: pilar.codigo, parte },
        ],
      },
      { emocoes: [{ emocao: 'codigo-inexistente' }] },
      { emocoes: [{ emocao: leve, intensidade: 'intensidade-inexistente' }] },
      { emocoes: [{ emocao: leve }, { emocao: leve }] },
      { emocoes: [] },
    ];
    for (const troca of entradas) {
      const erro = await repo
        .guardarRegistro({ ...base, texto: segredo, ...troca })
        .catch((e: unknown) => e);
      expect(erro).toBeInstanceOf(Error);
      for (const p of proibidos)
        expect((erro as Error).message).not.toContain(p);
    }
  });

  it('ignora campo extra em pilar vindo em runtime', async () => {
    const r = await repo.guardarRegistro({
      ...base,
      // runtime pode trazer campo que o tipo nao permite
      pilares: [{ pilar: pilar.codigo, parte, registro_id: 'outro' } as never],
    });
    expect(r.pilares).toEqual([
      { registro_id: r.registro.id, pilar: pilar.codigo, parte },
    ]);
    expect(await repo.buscarRegistro(r.registro.id)).toEqual(r);
  });

  it('e atomico: falha em registro_emocao desfaz registro e pilares', async () => {
    const segredo = 'segredo-ficticio';
    const banco = (repo as unknown as { banco: Record<string, Table> }).banco;
    const add = jest.spyOn(banco.registro!, 'add');
    jest
      .spyOn(banco.registro_emocao!, 'bulkAdd')
      .mockRejectedValue(new Error('falha simulada'));
    const erro = await repo
      .guardarRegistro({ ...base, texto: segredo })
      .catch((e: unknown) => e);
    expect(add).toHaveBeenCalledTimes(1);
    expect(erro).toBeInstanceOf(Error);
    expect(String((erro as Error).message)).not.toMatch(
      new RegExp([segredo, pilar.codigo, parte, leve, pesada].join('|')),
    );
    expect(await banco.registro!.count()).toBe(0);
    expect(await banco.registro_pilar!.count()).toBe(0);
    expect(await banco.registro_emocao!.count()).toBe(0);
  });

  it('aceita texto de 5000 e recusa 5001 caracteres', async () => {
    await expect(
      repo.guardarRegistro({ ...base, texto: 'a'.repeat(5000) }),
    ).resolves.toBeTruthy();
    await expect(
      repo.guardarRegistro({ ...base, texto: 'a'.repeat(5001) }),
    ).rejects.toThrow();
  });

  it('conta emoji como um caractere e texto so de espacos vira sem_texto', async () => {
    const r = await repo.guardarRegistro({ ...base, texto: '😀'.repeat(5000) });
    expect(r.registro.status_ia).toBe('pendente');
    await expect(
      repo.guardarRegistro({ ...base, texto: '😀'.repeat(5001) }),
    ).rejects.toThrow();
    const v = await repo.guardarRegistro({ ...base, texto: '   \n ' });
    expect(v.registro.status_ia).toBe('sem_texto');
  });
});

describe('listarRegistros', () => {
  it('do mais novo para o mais antigo', async () => {
    const a = await repo.guardarRegistro(base);
    relogio = new Date(2026, 1, 2);
    const b = await repo.guardarRegistro(base);
    const ids = (await repo.listarRegistros()).map((x) => x.registro.id);
    expect(ids).toEqual([b.registro.id, a.registro.id]);
  });
});

describe('ordem do catalogo', () => {
  const ultimo = CATALOGO.pilares.at(-1)!;
  const segundo = CATALOGO.pilares[1]!;
  const partesFora = [
    { pilar: ultimo.codigo, parte: ultimo.partes[0]!.codigo },
    { pilar: segundo.codigo, parte: segundo.partes[2]!.codigo },
    { pilar: segundo.codigo, parte: segundo.partes[0]!.codigo },
    { pilar: pilar.codigo, parte },
  ];
  const emocoesFora = ['neutro', 'raiva', 'calma', 'alegria'].map((emocao) => ({
    emocao,
  }));

  it('guardar, buscar e listar devolvem na ordem do catalogo', async () => {
    const r = await repo.guardarRegistro({
      ...base,
      pilares: partesFora,
      emocoes: emocoesFora,
    });
    const buscado = await repo.buscarRegistro(r.registro.id);
    const [listado] = await repo.listarRegistros();
    for (const c of [r, buscado!, listado!]) {
      expect(c.pilares.map((p) => p.parte)).toEqual([
        parte,
        segundo.partes[0]!.codigo,
        segundo.partes[2]!.codigo,
        ultimo.partes[0]!.codigo,
      ]);
      expect(c.emocoes.map((e) => e.emocao)).toEqual([
        'alegria',
        'calma',
        'raiva',
        'neutro',
      ]);
    }
  });
});

describe('preencherCalculados', () => {
  it('preenche so os campos calculados e preserva o resto', async () => {
    const r = await repo.guardarRegistro(base);
    const ok = await repo.preencherCalculados(r.registro.id, {
      nivel_ia: 4,
      nota_ia: 75,
      peso_final: 70,
      descricao_ia: 'descricao ficticia',
      status_ia: 'ok',
      alerta_apoio: true,
      versao_prompt: 'v1',
    });
    expect(ok).toBe(true);
    const lido = await repo.buscarRegistro(r.registro.id);
    expect(lido?.registro).toEqual({
      ...r.registro,
      nivel_ia: 4,
      nota_ia: 75,
      peso_final: 70,
      descricao_ia: 'descricao ficticia',
      status_ia: 'ok',
      alerta_apoio: true,
      versao_prompt: 'v1',
    });
    expect(lido?.pilares).toEqual(r.pilares);
    expect(lido?.emocoes).toEqual(r.emocoes);
  });

  it('ignora texto e outros campos mesmo vindos em runtime', async () => {
    const r = await repo.guardarRegistro(base);
    await repo.preencherCalculados(r.registro.id, {
      texto: 'outro',
      id: 'outro',
      dia_local: '2000-01-01',
    } as never); // campos fora do tipo, para provar a defesa em runtime
    expect((await repo.buscarRegistro(r.registro.id))?.registro).toEqual(
      r.registro,
    );
  });

  it('devolve false para id inexistente', async () => {
    expect(await repo.preencherCalculados('nao-existe', {})).toBe(false);
  });
});

describe('interface sem edicao', () => {
  it('nao expoe operacao de editar texto, pilares ou emocoes', () => {
    const nomes = Object.getOwnPropertyNames(RepositorioDexie.prototype)
      .filter((n) => n !== 'constructor')
      .sort();
    expect(nomes).toEqual(
      [
        'apagarDiario',
        'apagarPedidoDeRetorno',
        'apagarRegistro',
        'buscarRegistro',
        'completar',
        'conferirEscolha',
        'exportarDiario',
        'fechar',
        'gravarMarca',
        'gravarPreferencia',
        'guardarAnalise',
        'guardarRegistro',
        'importarArquivo',
        'lerConsentimento',
        'lerDadosDoDiario',
        'lerPreferencia',
        'listarAnalises',
        'listarMarcas',
        'listarRegistros',
        'marcarAgoraNao',
        'mudarMarca',
        'observarRegistros',
        'preencherCalculados',
        'registrarConsentimento',
        'vigente',
      ].sort(),
    );
  });
});

describe('analise, consentimento e preferencia', () => {
  it('guarda e lista analises', async () => {
    const a = await repo.guardarAnalise({
      tipo: 'dia',
      periodo_inicio: '2026-01-31',
      periodo_fim: '2026-01-31',
      texto: 'analise ficticia',
      registros_considerados: ['x'],
    });
    expect(a.id).toBeTruthy();
    expect(await repo.listarAnalises()).toEqual([a]);
  });

  it('consentimento so acrescenta: aceitar e recusar mantem as duas linhas', async () => {
    const c = {
      tipo: 'ia',
      versao_texto: '1',
      aceito: true,
      data: 'd1',
    } as const;
    await repo.registrarConsentimento(c);
    await repo.registrarConsentimento({ ...c, aceito: false, data: 'd2' });
    const vigente = await repo.lerConsentimento('ia');
    expect(vigente).toMatchObject({ aceito: false, data: 'd2' });
    const banco = (repo as unknown as { banco: Record<string, Table> }).banco;
    const linhas = await banco.consentimento!.toArray();
    expect(linhas).toHaveLength(2);
    expect(linhas.map((l) => l.aceito).sort()).toEqual([false, true]);
    expect(linhas.find((l) => l.aceito)).toMatchObject({ data: 'd1' });
    expect(new Set(linhas.map((l) => l.id)).size).toBe(2);
  });

  it('a mais recente vence mesmo no mesmo milissegundo', async () => {
    const c = { tipo: 'ia', versao_texto: '1', data: 'd' } as const;
    for (let i = 0; i < 20; i++) {
      await repo.registrarConsentimento({ ...c, aceito: i % 2 === 0 });
    }
    // relogio fixo: todas no mesmo ms; a ultima (i = 19) recusa
    expect((await repo.lerConsentimento('ia'))?.aceito).toBe(false);
  });

  it('leitura por tipo nao mistura tipos', async () => {
    expect(await repo.lerConsentimento('ia')).toBeUndefined();
    await repo.registrarConsentimento({
      tipo: 'ia',
      versao_texto: '1',
      aceito: true,
      data: 'd1',
    });
    expect(await repo.lerConsentimento('notificacoes')).toBeUndefined();
    await repo.registrarConsentimento({
      tipo: 'notificacoes',
      versao_texto: '1',
      aceito: false,
      data: 'd2',
    });
    expect((await repo.lerConsentimento('ia'))?.aceito).toBe(true);
    expect((await repo.lerConsentimento('notificacoes'))?.aceito).toBe(false);
  });

  it('preferencia grava, sobrescreve e le valor estruturado', async () => {
    expect(await repo.lerPreferencia('pilares_visiveis')).toBeUndefined();
    await repo.gravarPreferencia('pilares_visiveis', ['saude']);
    await repo.gravarPreferencia('pilares_visiveis', ['saude', 'fe']);
    expect(await repo.lerPreferencia('pilares_visiveis')).toEqual([
      'saude',
      'fe',
    ]);
    await repo.gravarPreferencia('armazenamento_persistente', false);
    expect(await repo.lerPreferencia('armazenamento_persistente')).toBe(false);
  });

  describe('preferencia fora da lista', () => {
    const segredo = 'texto ficticio de registro';
    const casos: [string, string, unknown, string][] = [
      ['chave desconhecida', 'k', true, 'chave fora da lista'],
      ['chave de prototipo', 'toString', true, 'chave fora da lista'],
      ['chave __proto__', '__proto__', true, 'chave fora da lista'],
      ['chave constructor', 'constructor', true, 'chave fora da lista'],
      [
        'lista com propriedade propria',
        'pilares_visiveis',
        Object.assign(['saude'], { x: segredo }),
        'valor fora do tipo',
      ],
      ['lista esparsa', 'pilares_visiveis', new Array(1), 'valor fora do tipo'],
      ['tipo errado', 'armazenamento_persistente', 'sim', 'valor fora do tipo'],
      ['texto livre', 'pilares_visiveis', segredo, 'valor fora do tipo'],
      [
        'pilar fora do catalogo',
        'pilares_visiveis',
        [segredo],
        'valor fora do tipo',
      ],
      [
        'pilar repetido',
        'pilares_visiveis',
        ['saude', 'saude'],
        'valor fora do tipo',
      ],
    ];
    it.each(casos)(
      '%s: recusa sem gravar e sem o valor no erro',
      async (_n, chave, valor, motivo) => {
        const erro = await repo.gravarPreferencia(chave as never, valor).then(
          () => undefined,
          (e: Error) => e,
        );
        expect(erro?.message).toContain(motivo);
        expect(erro?.message).not.toContain(segredo);
        expect(erro?.message).not.toContain(chave);
        expect(await repo.lerPreferencia(chave as never)).toBeUndefined();
      },
    );
  });
});

describe('apagarRegistro', () => {
  const escolha: NovoRegistro = {
    ...base,
    tipo: 'escolha',
    prazo_retorno: CATALOGO.prazos[0]!.codigo,
  };
  const linhas = async (id: string) => {
    const b = (repo as unknown as { banco: Record<string, Table> }).banco;
    return [
      await b.registro!.where('id').equals(id).count(),
      await b.registro_pilar!.where('registro_id').equals(id).count(),
      await b.registro_emocao!.where('registro_id').equals(id).count(),
    ];
  };

  it('vivencia: apaga so ela, com pilares e emocoes', async () => {
    const v = await repo.guardarRegistro(base);
    const outra = await repo.guardarRegistro(base);
    expect(await repo.apagarRegistro(v.registro.id)).toEqual([v.registro.id]);
    expect(await linhas(v.registro.id)).toEqual([0, 0, 0]);
    expect(await repo.buscarRegistro(outra.registro.id)).toEqual(outra);
  });

  it('escolha: apaga tambem o retorno ligado, nao o de outra escolha', async () => {
    const e = await repo.guardarRegistro(escolha);
    const e2 = await repo.guardarRegistro(escolha);
    const r = await repo.guardarRegistro({
      ...base,
      tipo: 'retorno',
      escolha_id: e.registro.id,
    });
    const r2 = await repo.guardarRegistro({
      ...base,
      tipo: 'retorno',
      escolha_id: e2.registro.id,
    });
    const ids = await repo.apagarRegistro(e.registro.id);
    expect(ids.sort()).toEqual([e.registro.id, r.registro.id].sort());
    expect(await linhas(e.registro.id)).toEqual([0, 0, 0]);
    expect(await linhas(r.registro.id)).toEqual([0, 0, 0]);
    expect(await repo.buscarRegistro(e2.registro.id)).toEqual(e2);
    expect(await repo.buscarRegistro(r2.registro.id)).toEqual(r2);
  });

  it('escolha sem retorno: apaga so a escolha', async () => {
    const e = await repo.guardarRegistro(escolha);
    expect(await repo.apagarRegistro(e.registro.id)).toEqual([e.registro.id]);
    expect(await linhas(e.registro.id)).toEqual([0, 0, 0]);
  });

  it('retorno: apaga so ele e a escolha fica', async () => {
    const e = await repo.guardarRegistro(escolha);
    const r = await repo.guardarRegistro({
      ...base,
      tipo: 'retorno',
      escolha_id: e.registro.id,
    });
    expect(await repo.apagarRegistro(r.registro.id)).toEqual([r.registro.id]);
    expect(await linhas(r.registro.id)).toEqual([0, 0, 0]);
    expect(await repo.buscarRegistro(e.registro.id)).toEqual(e);
  });

  it('nao mexe nas analises', async () => {
    const v = await repo.guardarRegistro(base);
    await repo.guardarAnalise({
      tipo: 'resumo',
      periodo_inicio: '2026-01-25',
      periodo_fim: '2026-01-31',
      texto: 'analise ficticia',
      registros_considerados: [v.registro.id],
    });
    await repo.apagarRegistro(v.registro.id);
    expect(await repo.listarAnalises()).toHaveLength(1);
  });

  it('e atomico: falha no fim desfaz tudo, escolha e retorno', async () => {
    const e = await repo.guardarRegistro(escolha);
    const r = await repo.guardarRegistro({
      ...base,
      tipo: 'retorno',
      escolha_id: e.registro.id,
    });
    const b = (repo as unknown as { banco: Record<string, Table> }).banco;
    // pilares e emocoes ja apagados quando o registro falha
    jest
      .spyOn(b.registro!, 'bulkDelete')
      .mockRejectedValue(new Error('falha simulada'));
    await expect(repo.apagarRegistro(e.registro.id)).rejects.toThrow(
      'falha simulada',
    );
    expect(await repo.buscarRegistro(e.registro.id)).toEqual(e);
    expect(await repo.buscarRegistro(r.registro.id)).toEqual(r);
    expect(await linhas(e.registro.id)).toEqual([1, 1, 2]);
    expect(await linhas(r.registro.id)).toEqual([1, 1, 2]);
  });

  it('id inexistente: lista vazia, sem erro', async () => {
    await repo.guardarRegistro(base);
    expect(await repo.apagarRegistro('nao-existe')).toEqual([]);
    expect(await repo.listarRegistros()).toHaveLength(1);
  });
});

describe('apagarDiario', () => {
  const tabelas = (): Record<string, Table> =>
    (repo as unknown as { banco: Record<string, Table> }).banco;
  const apagaveis = [
    'registro',
    'registro_pilar',
    'registro_emocao',
    'analise',
    'consentimento',
  ];

  async function popular() {
    await repo.guardarRegistro(base);
    const e = await repo.guardarRegistro({
      ...base,
      tipo: 'escolha',
      prazo_retorno: CATALOGO.prazos[0]!.codigo,
    });
    await repo.guardarRegistro({
      ...base,
      tipo: 'retorno',
      escolha_id: e.registro.id,
    });
    await repo.guardarAnalise({
      tipo: 'dia',
      periodo_inicio: '2026-01-31',
      periodo_fim: '2026-01-31',
      texto: 'analise ficticia',
      registros_considerados: [e.registro.id],
    });
    await repo.registrarConsentimento({
      tipo: 'ia',
      versao_texto: '1',
      aceito: true,
      data: '2026-01-31T10:00:00.000Z',
    });
    await repo.gravarPreferencia('armazenamento_persistente', true);
    await repo.gravarPreferencia('pilares_visiveis', [
      CATALOGO.pilares[0]!.codigo,
    ]);
  }

  it('esvazia diario, analises e consentimentos; preferencias ficam', async () => {
    await popular();
    for (const t of apagaveis)
      expect(await tabelas()[t]!.count()).toBeGreaterThan(0);
    await repo.apagarDiario();
    for (const t of apagaveis) expect(await tabelas()[t]!.count()).toBe(0);
    expect(await repo.listarRegistros()).toEqual([]);
    expect(await repo.listarAnalises()).toEqual([]);
    expect(await repo.lerConsentimento('ia')).toBeUndefined();
    expect(await repo.lerPreferencia('armazenamento_persistente')).toBe(true);
    expect(await repo.lerPreferencia('pilares_visiveis')).toBeUndefined();
    expect(await tabelas().preferencia!.count()).toBe(1);
  });

  it('banco vazio: sem erro', async () => {
    await expect(repo.apagarDiario()).resolves.toBeUndefined();
  });

  it('depois de apagar, grava registro novo', async () => {
    await popular();
    await repo.apagarDiario();
    const r = await repo.guardarRegistro(base);
    expect(await repo.listarRegistros()).toEqual([r]);
  });

  it('e atomico: falha no meio nao apaga nada', async () => {
    await popular();
    const antes: Record<string, number> = {};
    for (const t of [...apagaveis, 'preferencia'])
      antes[t] = await tabelas()[t]!.count();
    jest
      .spyOn(tabelas().consentimento!, 'clear')
      .mockRejectedValue(new Error('falha simulada'));
    await expect(repo.apagarDiario()).rejects.toThrow('falha simulada');
    for (const t of Object.keys(antes))
      expect(await tabelas()[t]!.count()).toBe(antes[t]);
    expect(await repo.lerPreferencia('pilares_visiveis')).toEqual([
      CATALOGO.pilares[0]!.codigo,
    ]);
  });

  it('falha ao apagar a preferência desfaz o resto', async () => {
    await popular();
    jest
      .spyOn(tabelas().preferencia!, 'bulkDelete')
      .mockRejectedValue(new Error('falha simulada'));
    await expect(repo.apagarDiario()).rejects.toThrow('falha simulada');
    expect(await tabelas().registro!.count()).toBeGreaterThan(0);
    expect(await repo.lerPreferencia('pilares_visiveis')).toBeDefined();
  });
});

describe('marcas do pedido de retorno (DA-06)', () => {
  const escolha: NovoRegistro = {
    ...base,
    tipo: 'escolha',
    prazo_retorno: CATALOGO.prazos[0]!.codigo,
  };
  const tabelas = (): Record<string, Table> =>
    (repo as unknown as { banco: Record<string, Table> }).banco;
  const retornoDe = (id: string): NovoRegistro => ({
    ...base,
    tipo: 'retorno',
    escolha_id: id,
  });

  it('marca "Agora não" e lê a marca', async () => {
    const e = await repo.guardarRegistro(escolha);
    await repo.marcarAgoraNao(e.registro.id);
    expect(await repo.listarMarcas()).toEqual([
      { escolha_id: e.registro.id, agora_nao: true, pedido_apagado: false },
    ]);
    expect(await repo.buscarRegistro(e.registro.id)).toEqual(e);
  });

  it('apaga o pedido e guarda as duas marcas juntas', async () => {
    const e = await repo.guardarRegistro(escolha);
    await repo.marcarAgoraNao(e.registro.id);
    await repo.apagarPedidoDeRetorno(e.registro.id);
    expect(await repo.listarMarcas()).toEqual([
      { escolha_id: e.registro.id, agora_nao: true, pedido_apagado: true },
    ]);
    expect(await repo.buscarRegistro(e.registro.id)).toEqual(e);
  });

  it.each(['marcarAgoraNao', 'apagarPedidoDeRetorno'] as const)(
    '%s recusa id de vivência, de retorno e inexistente, só com o motivo',
    async (op) => {
      const v = await repo.guardarRegistro(base);
      const e = await repo.guardarRegistro(escolha);
      const r = await repo.guardarRegistro(retornoDe(e.registro.id));
      for (const id of [v.registro.id, r.registro.id, 'nao-existe'])
        await expect(repo[op](id)).rejects.toThrow(
          'escolha_id: não é de escolha',
        );
      expect(await repo.listarMarcas()).toEqual([]);
    },
  );

  it('retorno antes do prazo vale', async () => {
    const e = await repo.guardarRegistro(escolha);
    expect(e.registro.data_retorno! > e.registro.dia_local).toBe(true);
    const r = await repo.guardarRegistro(retornoDe(e.registro.id));
    expect(r.registro.escolha_id).toBe(e.registro.id);
  });

  it('retorno depois do prazo vale, mesmo com "Agora não"', async () => {
    const e = await repo.guardarRegistro(escolha);
    await repo.marcarAgoraNao(e.registro.id);
    relogio = new Date(2027, 5, 1);
    await expect(
      repo.guardarRegistro(retornoDe(e.registro.id)),
    ).resolves.toBeDefined();
  });

  it('segundo retorno é recusado', async () => {
    const e = await repo.guardarRegistro(escolha);
    await repo.guardarRegistro(retornoDe(e.registro.id));
    await expect(
      repo.guardarRegistro(retornoDe(e.registro.id)),
    ).rejects.toThrow('escolha não aceita retorno');
    expect(await tabelas().registro!.count()).toBe(2);
  });

  it('retorno depois do pedido apagado é recusado', async () => {
    const e = await repo.guardarRegistro(escolha);
    await repo.apagarPedidoDeRetorno(e.registro.id);
    await expect(
      repo.guardarRegistro(retornoDe(e.registro.id)),
    ).rejects.toThrow('escolha não aceita retorno');
  });

  it('retorno de vivência ou de id inexistente é recusado', async () => {
    const v = await repo.guardarRegistro(base);
    for (const id of [v.registro.id, 'nao-existe'])
      await expect(repo.guardarRegistro(retornoDe(id))).rejects.toThrow(
        'escolha_id: não é de escolha',
      );
  });

  it('apagar a escolha apaga a linha dela em pedido_retorno e só a dela', async () => {
    const e = await repo.guardarRegistro(escolha);
    const e2 = await repo.guardarRegistro(escolha);
    await repo.marcarAgoraNao(e.registro.id);
    await repo.apagarPedidoDeRetorno(e2.registro.id);
    await repo.apagarRegistro(e.registro.id);
    expect(await repo.listarMarcas()).toEqual([
      { escolha_id: e2.registro.id, agora_nao: false, pedido_apagado: true },
    ]);
  });

  it('apagar o retorno tira o "Agora não" da escolha e ela volta a pedir', async () => {
    const e = await repo.guardarRegistro(escolha);
    await repo.marcarAgoraNao(e.registro.id);
    const r = await repo.guardarRegistro(retornoDe(e.registro.id));
    await repo.apagarRegistro(r.registro.id);
    expect(await repo.listarMarcas()).toEqual([]);
    await expect(
      repo.guardarRegistro(retornoDe(e.registro.id)),
    ).resolves.toBeDefined();
  });

  it('apagar outro registro não mexe nas marcas', async () => {
    const e = await repo.guardarRegistro(escolha);
    await repo.marcarAgoraNao(e.registro.id);
    await repo.apagarPedidoDeRetorno(e.registro.id);
    const r = await repo.guardarRegistro({
      ...base,
      tipo: 'vivencia',
    });
    await repo.apagarRegistro(r.registro.id);
    expect(await repo.listarMarcas()).toEqual([
      { escolha_id: e.registro.id, agora_nao: true, pedido_apagado: true },
    ]);
  });

  it('apagar um registro não apaga a continuação dele', async () => {
    const a = await repo.guardarRegistro(base);
    const c = await repo.guardarRegistro({
      ...base,
      continuacao_de: a.registro.id,
    });
    await repo.apagarRegistro(a.registro.id);
    expect(await repo.buscarRegistro(c.registro.id)).toEqual(c);
    expect(c.registro.continuacao_de).toBe(a.registro.id);
  });

  it('apagarDiario apaga as marcas e boas_vindas_vista; outras preferências ficam', async () => {
    const e = await repo.guardarRegistro(escolha);
    await repo.marcarAgoraNao(e.registro.id);
    await repo.gravarPreferencia('boas_vindas_vista', true);
    await repo.gravarPreferencia('armazenamento_persistente', true);
    await repo.apagarDiario();
    expect(await repo.listarMarcas()).toEqual([]);
    expect(await repo.lerPreferencia('boas_vindas_vista')).toBeUndefined();
    expect(await repo.lerPreferencia('armazenamento_persistente')).toBe(true);
  });

  it('boas_vindas_vista só aceita booleano', async () => {
    await expect(
      repo.gravarPreferencia('boas_vindas_vista', 'sim'),
    ).rejects.toThrow('preferência: valor fora do tipo');
  });

  it('migração da versão 1 para a 2 preserva os dados', async () => {
    const antigo = new Dexie(nome);
    antigo.version(1).stores({
      registro: 'id, criado_em, dia_local, tipo, escolha_id',
      registro_pilar: '[registro_id+pilar+parte], registro_id, pilar',
      registro_emocao: '[registro_id+emocao], registro_id',
      analise: 'id, tipo, criado_em',
      consentimento: 'id, tipo',
      preferencia: 'chave',
    });
    await antigo.open();
    await antigo
      .table('registro')
      .add({ id: 'r-antigo', texto: 'texto ficticio' });
    await antigo
      .table('preferencia')
      .add({ chave: 'pilares_visiveis', valor: [] });
    antigo.close();
    const novo = new RepositorioDexie(nome, () => relogio);
    try {
      expect(await novo.lerPreferencia('pilares_visiveis')).toEqual([]);
      expect((await novo.buscarRegistro('r-antigo'))?.registro.texto).toBe(
        'texto ficticio',
      );
      expect(await novo.listarMarcas()).toEqual([]);
    } finally {
      novo.fechar();
    }
  });
});

describe('persistencia', () => {
  it('os dados continuam ao reabrir o banco', async () => {
    const r = await repo.guardarRegistro(base);
    repo.fechar();
    repo = new RepositorioDexie(nome, () => relogio);
    expect(await repo.buscarRegistro(r.registro.id)).toEqual(r);
  });
});
