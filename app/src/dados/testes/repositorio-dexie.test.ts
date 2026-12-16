import 'fake-indexeddb/auto';
import Dexie, { type Table } from 'dexie';
import { CATALOGO, dataDoRetorno } from '@livre-arbitrio/dominio';
import { diaLocalDe } from '../dia-local';
import { RepositorioDexie } from '../repositorio-dexie';
import type { NovoRegistro } from '../repositorio';
import { uuidV7 } from '../uuid-v7';

const pilar = CATALOGO.pilares[0]!;
const parte = pilar.partes[0]!.codigo;
const leve = CATALOGO.emocoes.find((emocao) => emocao.grupo === 'leve')!.codigo;
const pesada = CATALOGO.emocoes.find(
  (emocao) => emocao.grupo === 'pesada',
)!.codigo;

const base: NovoRegistro = {
  tipo: 'vivencia',
  texto: 'texto ficticio',
  pilares: [{ pilar: pilar.codigo, parte }],
  emocoes: [{ emocao: leve, intensidade: 'alta' }, { emocao: pesada }],
};

let relogio = new Date(2026, 0, 31, 23, 30);
let repositorio: RepositorioDexie;
let contador = 0;
let nome = '';

beforeEach(() => {
  nome = `teste-${contador++}`; // o Dexie guarda o indexedDB da importacao: um banco por teste
  relogio = new Date(2026, 0, 31, 23, 30);
  repositorio = new RepositorioDexie(nome, () => relogio);
});
afterEach(() => {
  jest.restoreAllMocks(); // spy restaurado mesmo se uma asserção falhar
  repositorio.fechar();
});

describe('uuidV7', () => {
  it('tem versao 7, variante 10 e prefixo do tempo', () => {
    const id = uuidV7(0x018f_1234_5678);
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(id.startsWith('018f1234-5678')).toBe(true);
  });
  it.each([0x00, 0xff])('versao 7 e variante 10 com aleatorio %i', (byte) => {
    const id = uuidV7(0, (quantidade) => new Uint8Array(quantidade).fill(byte));
    expect(id[14]).toBe('7');
    expect('89ab').toContain(id[19]!);
  });
  it('ordena pelo tempo e nao repete', () => {
    const primeiroId = uuidV7(1000);
    const segundoId = uuidV7(2000);
    expect(primeiroId < segundoId).toBe(true);
    expect(uuidV7(1000)).not.toBe(primeiroId);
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
    const data = new Date(2026, 0, 31, 23, 30);
    expect(data.getUTCDate()).toBe(1);
    expect(diaLocalDe(data)).toBe('2026-01-31');
  });
});

describe('guardarRegistro', () => {
  it('grava registro, pilares e emocoes por codigo', async () => {
    const guardado = await repositorio.guardarRegistro(base);
    expect(guardado.registro.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(guardado.registro.dia_local).toBe('2026-01-31');
    expect(guardado.registro.status_ia).toBe('pendente');
    expect(guardado.registro.peso_final).toBe(guardado.registro.nota_emocoes);
    expect(guardado.registro.data_retorno).toBeNull();
    const lido = await repositorio.buscarRegistro(guardado.registro.id);
    expect(lido).toEqual(guardado);
    expect(lido?.pilares).toEqual([
      { registro_id: guardado.registro.id, pilar: pilar.codigo, parte },
    ]);
    expect(lido?.emocoes).toHaveLength(2);
    expect(
      lido?.emocoes.find((emocao) => emocao.emocao === pesada),
    ).not.toHaveProperty('intensidade');
  });

  it('dia_local fica gravado mesmo se o relogio mudar depois', async () => {
    const guardado = await repositorio.guardarRegistro(base);
    relogio = new Date(2026, 5, 1, 8);
    expect(
      (await repositorio.buscarRegistro(guardado.registro.id))?.registro
        .dia_local,
    ).toBe('2026-01-31');
  });

  it('sem texto vira sem_texto', async () => {
    const guardado = await repositorio.guardarRegistro({
      ...base,
      texto: undefined,
    });
    expect(guardado.registro.texto).toBe('');
    expect(guardado.registro.status_ia).toBe('sem_texto');
  });

  it('valores exatos de data_retorno a partir de 31/01/2026', () => {
    expect(
      Object.fromEntries(
        CATALOGO.prazos.map((prazo) => [
          prazo.codigo,
          dataDoRetorno('2026-01-31', prazo.codigo),
        ]),
      ),
    ).toEqual({
      '7_dias': '2026-02-07',
      '30_dias': '2026-03-02',
      '3_meses': '2026-04-30',
    });
  });

  it.each(CATALOGO.prazos.map((prazo) => [prazo.codigo, prazo.codigo]))(
    'escolha com prazo %s grava o data_retorno do dominio',
    async (codigo) => {
      const guardado = await repositorio.guardarRegistro({
        ...base,
        tipo: 'escolha',
        prazo_retorno: codigo,
      });
      expect(guardado.registro.prazo_retorno).toBe(codigo);
      expect(guardado.registro.data_retorno).toBe(
        dataDoRetorno('2026-01-31', codigo),
      );
    },
  );

  it('retorno liga a escolha', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro({
      ...base,
      tipo: 'escolha',
      prazo_retorno: CATALOGO.prazos[0]!.codigo,
    });
    const retornoGuardado = await repositorio.guardarRegistro({
      ...base,
      tipo: 'retorno',
      escolha_id: escolhaGuardada.registro.id,
    });
    expect(retornoGuardado.registro.escolha_id).toBe(
      escolhaGuardada.registro.id,
    );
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
    await expect(
      repositorio.guardarRegistro({ ...base, ...troca }),
    ).rejects.toThrow();
    expect(await repositorio.listarRegistros()).toEqual([]);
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
      const erro = await repositorio
        .guardarRegistro({ ...base, texto: segredo, ...troca })
        .catch((falha: unknown) => falha);
      expect(erro).toBeInstanceOf(Error);
      for (const proibido of proibidos)
        expect((erro as Error).message).not.toContain(proibido);
    }
  });

  it('ignora campo extra em pilar vindo em runtime', async () => {
    const guardado = await repositorio.guardarRegistro({
      ...base,
      // runtime pode trazer campo que o tipo nao permite
      pilares: [{ pilar: pilar.codigo, parte, registro_id: 'outro' } as never],
    });
    expect(guardado.pilares).toEqual([
      { registro_id: guardado.registro.id, pilar: pilar.codigo, parte },
    ]);
    expect(await repositorio.buscarRegistro(guardado.registro.id)).toEqual(
      guardado,
    );
  });

  it('e atomico: falha em registro_emocao desfaz registro e pilares', async () => {
    const segredo = 'segredo-ficticio';
    const banco = (repositorio as unknown as { banco: Record<string, Table> })
      .banco;
    const espiaoDoAdd = jest.spyOn(banco.registro!, 'add');
    jest
      .spyOn(banco.registro_emocao!, 'bulkAdd')
      .mockRejectedValue(new Error('falha simulada'));
    const erro = await repositorio
      .guardarRegistro({ ...base, texto: segredo })
      .catch((falha: unknown) => falha);
    expect(espiaoDoAdd).toHaveBeenCalledTimes(1);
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
      repositorio.guardarRegistro({ ...base, texto: 'a'.repeat(5000) }),
    ).resolves.toBeTruthy();
    await expect(
      repositorio.guardarRegistro({ ...base, texto: 'a'.repeat(5001) }),
    ).rejects.toThrow();
  });

  it('conta emoji como um caractere e texto so de espacos vira sem_texto', async () => {
    const guardado = await repositorio.guardarRegistro({
      ...base,
      texto: '😀'.repeat(5000),
    });
    expect(guardado.registro.status_ia).toBe('pendente');
    await expect(
      repositorio.guardarRegistro({ ...base, texto: '😀'.repeat(5001) }),
    ).rejects.toThrow();
    const guardadoSemTexto = await repositorio.guardarRegistro({
      ...base,
      texto: '   \n ',
    });
    expect(guardadoSemTexto.registro.status_ia).toBe('sem_texto');
  });
});

describe('listarRegistros', () => {
  it('do mais novo para o mais antigo', async () => {
    const primeiro = await repositorio.guardarRegistro(base);
    relogio = new Date(2026, 1, 2);
    const segundo = await repositorio.guardarRegistro(base);
    const ids = (await repositorio.listarRegistros()).map(
      (item) => item.registro.id,
    );
    expect(ids).toEqual([segundo.registro.id, primeiro.registro.id]);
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
    const guardado = await repositorio.guardarRegistro({
      ...base,
      pilares: partesFora,
      emocoes: emocoesFora,
    });
    const buscado = await repositorio.buscarRegistro(guardado.registro.id);
    const [listado] = await repositorio.listarRegistros();
    for (const leitura of [guardado, buscado!, listado!]) {
      expect(leitura.pilares.map((pilarLido) => pilarLido.parte)).toEqual([
        parte,
        segundo.partes[0]!.codigo,
        segundo.partes[2]!.codigo,
        ultimo.partes[0]!.codigo,
      ]);
      expect(leitura.emocoes.map((emocao) => emocao.emocao)).toEqual([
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
    const guardado = await repositorio.guardarRegistro(base);
    const atualizou = await repositorio.preencherCalculados(
      guardado.registro.id,
      {
        nivel_ia: 4,
        nota_ia: 75,
        peso_final: 70,
        descricao_ia: 'descricao ficticia',
        status_ia: 'ok',
        alerta_apoio: true,
        versao_prompt: 'v1',
      },
    );
    expect(atualizou).toBe(true);
    const lido = await repositorio.buscarRegistro(guardado.registro.id);
    expect(lido?.registro).toEqual({
      ...guardado.registro,
      nivel_ia: 4,
      nota_ia: 75,
      peso_final: 70,
      descricao_ia: 'descricao ficticia',
      status_ia: 'ok',
      alerta_apoio: true,
      versao_prompt: 'v1',
    });
    expect(lido?.pilares).toEqual(guardado.pilares);
    expect(lido?.emocoes).toEqual(guardado.emocoes);
  });

  it('ignora texto e outros campos mesmo vindos em runtime', async () => {
    const guardado = await repositorio.guardarRegistro(base);
    await repositorio.preencherCalculados(guardado.registro.id, {
      texto: 'outro',
      id: 'outro',
      dia_local: '2000-01-01',
    } as never); // campos fora do tipo, para provar a defesa em runtime
    expect(
      (await repositorio.buscarRegistro(guardado.registro.id))?.registro,
    ).toEqual(guardado.registro);
  });

  it('devolve false para id inexistente', async () => {
    expect(await repositorio.preencherCalculados('nao-existe', {})).toBe(false);
  });
});

describe('interface sem edicao', () => {
  it('nao expoe operacao de editar texto, pilares ou emocoes', () => {
    const nomes = Object.getOwnPropertyNames(RepositorioDexie.prototype)
      .filter((nomeDoMetodo) => nomeDoMetodo !== 'constructor')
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
        'lerIdentificadorDoDiario',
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
    const analise = await repositorio.guardarAnalise({
      tipo: 'dia',
      periodo_inicio: '2026-01-31',
      periodo_fim: '2026-01-31',
      texto: 'analise ficticia',
      registros_considerados: ['x'],
    });
    expect(analise.id).toBeTruthy();
    expect(await repositorio.listarAnalises()).toEqual([analise]);
  });

  it('consentimento so acrescenta: aceitar e recusar mantem as duas linhas', async () => {
    const consentimento = {
      tipo: 'ia',
      versao_texto: '1',
      aceito: true,
      data: 'd1',
    } as const;
    await repositorio.registrarConsentimento(consentimento);
    await repositorio.registrarConsentimento({
      ...consentimento,
      aceito: false,
      data: 'd2',
    });
    const vigente = await repositorio.lerConsentimento('ia');
    expect(vigente).toMatchObject({ aceito: false, data: 'd2' });
    const banco = (repositorio as unknown as { banco: Record<string, Table> })
      .banco;
    const linhas = await banco.consentimento!.toArray();
    expect(linhas).toHaveLength(2);
    expect(linhas.map((linha) => linha.aceito).sort()).toEqual([false, true]);
    expect(linhas.find((linha) => linha.aceito)).toMatchObject({ data: 'd1' });
    expect(new Set(linhas.map((linha) => linha.id)).size).toBe(2);
  });

  it('a mais recente vence mesmo no mesmo milissegundo', async () => {
    const consentimento = { tipo: 'ia', versao_texto: '1', data: 'd' } as const;
    for (let posicao = 0; posicao < 20; posicao++) {
      await repositorio.registrarConsentimento({
        ...consentimento,
        aceito: posicao % 2 === 0,
      });
    }
    // relogio fixo: todas no mesmo ms; a ultima (i = 19) recusa
    expect((await repositorio.lerConsentimento('ia'))?.aceito).toBe(false);
  });

  it('leitura por tipo nao mistura tipos', async () => {
    expect(await repositorio.lerConsentimento('ia')).toBeUndefined();
    await repositorio.registrarConsentimento({
      tipo: 'ia',
      versao_texto: '1',
      aceito: true,
      data: 'd1',
    });
    expect(await repositorio.lerConsentimento('notificacoes')).toBeUndefined();
    await repositorio.registrarConsentimento({
      tipo: 'notificacoes',
      versao_texto: '1',
      aceito: false,
      data: 'd2',
    });
    expect((await repositorio.lerConsentimento('ia'))?.aceito).toBe(true);
    expect((await repositorio.lerConsentimento('notificacoes'))?.aceito).toBe(
      false,
    );
  });

  it('preferencia grava, sobrescreve e le valor estruturado', async () => {
    expect(
      await repositorio.lerPreferencia('pilares_visiveis'),
    ).toBeUndefined();
    await repositorio.gravarPreferencia('pilares_visiveis', ['saude']);
    await repositorio.gravarPreferencia('pilares_visiveis', ['saude', 'fe']);
    expect(await repositorio.lerPreferencia('pilares_visiveis')).toEqual([
      'saude',
      'fe',
    ]);
    await repositorio.gravarPreferencia('armazenamento_persistente', false);
    expect(await repositorio.lerPreferencia('armazenamento_persistente')).toBe(
      false,
    );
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
      async (_nome, chave, valor, motivo) => {
        const erro = await repositorio
          .gravarPreferencia(chave as never, valor)
          .then(
            () => undefined,
            (falha: Error) => falha,
          );
        expect(erro?.message).toContain(motivo);
        expect(erro?.message).not.toContain(segredo);
        expect(erro?.message).not.toContain(chave);
        expect(
          await repositorio.lerPreferencia(chave as never),
        ).toBeUndefined();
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
    const bancoDoRepositorio = (
      repositorio as unknown as { banco: Record<string, Table> }
    ).banco;
    return [
      await bancoDoRepositorio.registro!.where('id').equals(id).count(),
      await bancoDoRepositorio
        .registro_pilar!.where('registro_id')
        .equals(id)
        .count(),
      await bancoDoRepositorio
        .registro_emocao!.where('registro_id')
        .equals(id)
        .count(),
    ];
  };

  it('vivencia: apaga so ela, com pilares e emocoes', async () => {
    const vivenciaGuardada = await repositorio.guardarRegistro(base);
    const outra = await repositorio.guardarRegistro(base);
    expect(
      await repositorio.apagarRegistro(vivenciaGuardada.registro.id),
    ).toEqual([vivenciaGuardada.registro.id]);
    expect(await linhas(vivenciaGuardada.registro.id)).toEqual([0, 0, 0]);
    expect(await repositorio.buscarRegistro(outra.registro.id)).toEqual(outra);
  });

  it('escolha: apaga tambem o retorno ligado, nao o de outra escolha', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    const outraEscolhaGuardada = await repositorio.guardarRegistro(escolha);
    const retornoGuardado = await repositorio.guardarRegistro({
      ...base,
      tipo: 'retorno',
      escolha_id: escolhaGuardada.registro.id,
    });
    const outroRetornoGuardado = await repositorio.guardarRegistro({
      ...base,
      tipo: 'retorno',
      escolha_id: outraEscolhaGuardada.registro.id,
    });
    const ids = await repositorio.apagarRegistro(escolhaGuardada.registro.id);
    expect(ids.sort()).toEqual(
      [escolhaGuardada.registro.id, retornoGuardado.registro.id].sort(),
    );
    expect(await linhas(escolhaGuardada.registro.id)).toEqual([0, 0, 0]);
    expect(await linhas(retornoGuardado.registro.id)).toEqual([0, 0, 0]);
    expect(
      await repositorio.buscarRegistro(outraEscolhaGuardada.registro.id),
    ).toEqual(outraEscolhaGuardada);
    expect(
      await repositorio.buscarRegistro(outroRetornoGuardado.registro.id),
    ).toEqual(outroRetornoGuardado);
  });

  it('escolha sem retorno: apaga so a escolha', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    expect(
      await repositorio.apagarRegistro(escolhaGuardada.registro.id),
    ).toEqual([escolhaGuardada.registro.id]);
    expect(await linhas(escolhaGuardada.registro.id)).toEqual([0, 0, 0]);
  });

  it('retorno: apaga so ele e a escolha fica', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    const retornoGuardado = await repositorio.guardarRegistro({
      ...base,
      tipo: 'retorno',
      escolha_id: escolhaGuardada.registro.id,
    });
    expect(
      await repositorio.apagarRegistro(retornoGuardado.registro.id),
    ).toEqual([retornoGuardado.registro.id]);
    expect(await linhas(retornoGuardado.registro.id)).toEqual([0, 0, 0]);
    expect(
      await repositorio.buscarRegistro(escolhaGuardada.registro.id),
    ).toEqual(escolhaGuardada);
  });

  it('nao mexe nas analises', async () => {
    const vivenciaGuardada = await repositorio.guardarRegistro(base);
    await repositorio.guardarAnalise({
      tipo: 'resumo',
      periodo_inicio: '2026-01-25',
      periodo_fim: '2026-01-31',
      texto: 'analise ficticia',
      registros_considerados: [vivenciaGuardada.registro.id],
    });
    await repositorio.apagarRegistro(vivenciaGuardada.registro.id);
    expect(await repositorio.listarAnalises()).toHaveLength(1);
  });

  it('e atomico: falha no fim desfaz tudo, escolha e retorno', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    const retornoGuardado = await repositorio.guardarRegistro({
      ...base,
      tipo: 'retorno',
      escolha_id: escolhaGuardada.registro.id,
    });
    const bancoDoRepositorio = (
      repositorio as unknown as { banco: Record<string, Table> }
    ).banco;
    // pilares e emocoes ja apagados quando o registro falha
    jest
      .spyOn(bancoDoRepositorio.registro!, 'bulkDelete')
      .mockRejectedValue(new Error('falha simulada'));
    await expect(
      repositorio.apagarRegistro(escolhaGuardada.registro.id),
    ).rejects.toThrow('falha simulada');
    expect(
      await repositorio.buscarRegistro(escolhaGuardada.registro.id),
    ).toEqual(escolhaGuardada);
    expect(
      await repositorio.buscarRegistro(retornoGuardado.registro.id),
    ).toEqual(retornoGuardado);
    expect(await linhas(escolhaGuardada.registro.id)).toEqual([1, 1, 2]);
    expect(await linhas(retornoGuardado.registro.id)).toEqual([1, 1, 2]);
  });

  it('id inexistente: lista vazia, sem erro', async () => {
    await repositorio.guardarRegistro(base);
    expect(await repositorio.apagarRegistro('nao-existe')).toEqual([]);
    expect(await repositorio.listarRegistros()).toHaveLength(1);
  });
});

describe('apagarDiario', () => {
  const tabelas = (): Record<string, Table> =>
    (repositorio as unknown as { banco: Record<string, Table> }).banco;
  const apagaveis = [
    'registro',
    'registro_pilar',
    'registro_emocao',
    'analise',
    'consentimento',
  ];

  async function popular() {
    await repositorio.guardarRegistro(base);
    const escolhaGuardada = await repositorio.guardarRegistro({
      ...base,
      tipo: 'escolha',
      prazo_retorno: CATALOGO.prazos[0]!.codigo,
    });
    await repositorio.guardarRegistro({
      ...base,
      tipo: 'retorno',
      escolha_id: escolhaGuardada.registro.id,
    });
    await repositorio.guardarAnalise({
      tipo: 'dia',
      periodo_inicio: '2026-01-31',
      periodo_fim: '2026-01-31',
      texto: 'analise ficticia',
      registros_considerados: [escolhaGuardada.registro.id],
    });
    await repositorio.registrarConsentimento({
      tipo: 'ia',
      versao_texto: '1',
      aceito: true,
      data: '2026-01-31T10:00:00.000Z',
    });
    await repositorio.gravarPreferencia('armazenamento_persistente', true);
    await repositorio.gravarPreferencia('pilares_visiveis', [
      CATALOGO.pilares[0]!.codigo,
    ]);
  }

  it('esvazia diario, analises e consentimentos; preferencias ficam', async () => {
    await popular();
    for (const tabela of apagaveis)
      expect(await tabelas()[tabela]!.count()).toBeGreaterThan(0);
    await repositorio.apagarDiario();
    for (const tabela of apagaveis)
      expect(await tabelas()[tabela]!.count()).toBe(0);
    expect(await repositorio.listarRegistros()).toEqual([]);
    expect(await repositorio.listarAnalises()).toEqual([]);
    expect(await repositorio.lerConsentimento('ia')).toBeUndefined();
    expect(await repositorio.lerPreferencia('armazenamento_persistente')).toBe(
      true,
    );
    expect(
      await repositorio.lerPreferencia('pilares_visiveis'),
    ).toBeUndefined();
    // armazenamento_persistente e o identificador novo do diário.
    expect(await tabelas().preferencia!.count()).toBe(2);
  });

  it('banco vazio: sem erro', async () => {
    await expect(repositorio.apagarDiario()).resolves.toBeUndefined();
  });

  it('depois de apagar, grava registro novo', async () => {
    await popular();
    await repositorio.apagarDiario();
    const guardado = await repositorio.guardarRegistro(base);
    expect(await repositorio.listarRegistros()).toEqual([guardado]);
  });

  it('e atomico: falha no meio nao apaga nada', async () => {
    await popular();
    const antes: Record<string, number> = {};
    for (const tabela of [...apagaveis, 'preferencia'])
      antes[tabela] = await tabelas()[tabela]!.count();
    jest
      .spyOn(tabelas().consentimento!, 'clear')
      .mockRejectedValue(new Error('falha simulada'));
    await expect(repositorio.apagarDiario()).rejects.toThrow('falha simulada');
    for (const tabela of Object.keys(antes))
      expect(await tabelas()[tabela]!.count()).toBe(antes[tabela]);
    expect(await repositorio.lerPreferencia('pilares_visiveis')).toEqual([
      CATALOGO.pilares[0]!.codigo,
    ]);
  });

  it('falha ao apagar a preferência desfaz o resto', async () => {
    await popular();
    jest
      .spyOn(tabelas().preferencia!, 'bulkDelete')
      .mockRejectedValue(new Error('falha simulada'));
    await expect(repositorio.apagarDiario()).rejects.toThrow('falha simulada');
    expect(await tabelas().registro!.count()).toBeGreaterThan(0);
    expect(await repositorio.lerPreferencia('pilares_visiveis')).toBeDefined();
  });
});

describe('marcas do pedido de retorno (DA-06)', () => {
  const escolha: NovoRegistro = {
    ...base,
    tipo: 'escolha',
    prazo_retorno: CATALOGO.prazos[0]!.codigo,
  };
  const tabelas = (): Record<string, Table> =>
    (repositorio as unknown as { banco: Record<string, Table> }).banco;
  const retornoDe = (id: string): NovoRegistro => ({
    ...base,
    tipo: 'retorno',
    escolha_id: id,
  });

  it('marca "Agora não" e lê a marca', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.marcarAgoraNao(escolhaGuardada.registro.id);
    expect(await repositorio.listarMarcas()).toEqual([
      {
        escolha_id: escolhaGuardada.registro.id,
        agora_nao: true,
        pedido_apagado: false,
      },
    ]);
    expect(
      await repositorio.buscarRegistro(escolhaGuardada.registro.id),
    ).toEqual(escolhaGuardada);
  });

  it('apaga o pedido e guarda as duas marcas juntas', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.marcarAgoraNao(escolhaGuardada.registro.id);
    await repositorio.apagarPedidoDeRetorno(escolhaGuardada.registro.id);
    expect(await repositorio.listarMarcas()).toEqual([
      {
        escolha_id: escolhaGuardada.registro.id,
        agora_nao: true,
        pedido_apagado: true,
      },
    ]);
    expect(
      await repositorio.buscarRegistro(escolhaGuardada.registro.id),
    ).toEqual(escolhaGuardada);
  });

  it.each(['marcarAgoraNao', 'apagarPedidoDeRetorno'] as const)(
    '%s recusa id de vivência, de retorno e inexistente, só com o motivo',
    async (operacao) => {
      const vivenciaGuardada = await repositorio.guardarRegistro(base);
      const escolhaGuardada = await repositorio.guardarRegistro(escolha);
      const retornoGuardado = await repositorio.guardarRegistro(
        retornoDe(escolhaGuardada.registro.id),
      );
      for (const id of [
        vivenciaGuardada.registro.id,
        retornoGuardado.registro.id,
        'nao-existe',
      ])
        await expect(repositorio[operacao](id)).rejects.toThrow(
          'escolha_id: não é de escolha',
        );
      expect(await repositorio.listarMarcas()).toEqual([]);
    },
  );

  it('retorno antes do prazo vale', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    expect(
      escolhaGuardada.registro.data_retorno! >
        escolhaGuardada.registro.dia_local,
    ).toBe(true);
    const retornoGuardado = await repositorio.guardarRegistro(
      retornoDe(escolhaGuardada.registro.id),
    );
    expect(retornoGuardado.registro.escolha_id).toBe(
      escolhaGuardada.registro.id,
    );
  });

  it('retorno depois do prazo vale, mesmo com "Agora não"', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.marcarAgoraNao(escolhaGuardada.registro.id);
    relogio = new Date(2027, 5, 1);
    await expect(
      repositorio.guardarRegistro(retornoDe(escolhaGuardada.registro.id)),
    ).resolves.toBeDefined();
  });

  it('segundo retorno é recusado', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.guardarRegistro(retornoDe(escolhaGuardada.registro.id));
    await expect(
      repositorio.guardarRegistro(retornoDe(escolhaGuardada.registro.id)),
    ).rejects.toThrow('escolha não aceita retorno');
    expect(await tabelas().registro!.count()).toBe(2);
  });

  it('retorno depois do pedido apagado é recusado', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.apagarPedidoDeRetorno(escolhaGuardada.registro.id);
    await expect(
      repositorio.guardarRegistro(retornoDe(escolhaGuardada.registro.id)),
    ).rejects.toThrow('escolha não aceita retorno');
  });

  it('retorno de vivência ou de id inexistente é recusado', async () => {
    const vivenciaGuardada = await repositorio.guardarRegistro(base);
    for (const id of [vivenciaGuardada.registro.id, 'nao-existe'])
      await expect(repositorio.guardarRegistro(retornoDe(id))).rejects.toThrow(
        'escolha_id: não é de escolha',
      );
  });

  it('apagar a escolha apaga a linha dela em pedido_retorno e só a dela', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    const outraEscolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.marcarAgoraNao(escolhaGuardada.registro.id);
    await repositorio.apagarPedidoDeRetorno(outraEscolhaGuardada.registro.id);
    await repositorio.apagarRegistro(escolhaGuardada.registro.id);
    expect(await repositorio.listarMarcas()).toEqual([
      {
        escolha_id: outraEscolhaGuardada.registro.id,
        agora_nao: false,
        pedido_apagado: true,
      },
    ]);
  });

  it('apagar o retorno tira o "Agora não" da escolha e ela volta a pedir', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.marcarAgoraNao(escolhaGuardada.registro.id);
    const retornoGuardado = await repositorio.guardarRegistro(
      retornoDe(escolhaGuardada.registro.id),
    );
    await repositorio.apagarRegistro(retornoGuardado.registro.id);
    expect(await repositorio.listarMarcas()).toEqual([]);
    await expect(
      repositorio.guardarRegistro(retornoDe(escolhaGuardada.registro.id)),
    ).resolves.toBeDefined();
  });

  it('apagar outro registro não mexe nas marcas', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.marcarAgoraNao(escolhaGuardada.registro.id);
    await repositorio.apagarPedidoDeRetorno(escolhaGuardada.registro.id);
    const vivenciaGuardada = await repositorio.guardarRegistro({
      ...base,
      tipo: 'vivencia',
    });
    await repositorio.apagarRegistro(vivenciaGuardada.registro.id);
    expect(await repositorio.listarMarcas()).toEqual([
      {
        escolha_id: escolhaGuardada.registro.id,
        agora_nao: true,
        pedido_apagado: true,
      },
    ]);
  });

  it('apagar um registro não apaga a continuação dele', async () => {
    const registroOriginal = await repositorio.guardarRegistro(base);
    const continuacao = await repositorio.guardarRegistro({
      ...base,
      continuacao_de: registroOriginal.registro.id,
    });
    await repositorio.apagarRegistro(registroOriginal.registro.id);
    expect(await repositorio.buscarRegistro(continuacao.registro.id)).toEqual(
      continuacao,
    );
    expect(continuacao.registro.continuacao_de).toBe(
      registroOriginal.registro.id,
    );
  });

  it('apagarDiario apaga as marcas e boas_vindas_vista; outras preferências ficam', async () => {
    const escolhaGuardada = await repositorio.guardarRegistro(escolha);
    await repositorio.marcarAgoraNao(escolhaGuardada.registro.id);
    await repositorio.gravarPreferencia('boas_vindas_vista', true);
    await repositorio.gravarPreferencia('armazenamento_persistente', true);
    await repositorio.apagarDiario();
    expect(await repositorio.listarMarcas()).toEqual([]);
    expect(
      await repositorio.lerPreferencia('boas_vindas_vista'),
    ).toBeUndefined();
    expect(await repositorio.lerPreferencia('armazenamento_persistente')).toBe(
      true,
    );
  });

  it('boas_vindas_vista só aceita booleano', async () => {
    await expect(
      repositorio.gravarPreferencia('boas_vindas_vista', 'sim'),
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
    const guardado = await repositorio.guardarRegistro(base);
    repositorio.fechar();
    repositorio = new RepositorioDexie(nome, () => relogio);
    expect(await repositorio.buscarRegistro(guardado.registro.id)).toEqual(
      guardado,
    );
  });
});
