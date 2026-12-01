import 'fake-indexeddb/auto';
import { CATALOGO } from '../../../../pacotes/dominio/src/catalogo';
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
afterEach(() => repo.fechar());

describe('uuidV7', () => {
  it('tem versao 7, variante 10 e prefixo do tempo', () => {
    const id = uuidV7(0x018f_1234_5678);
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(id.startsWith('018f1234-5678')).toBe(true);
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

  it('escolha grava data_retorno do dominio (fim de mes)', async () => {
    const prazo = CATALOGO.prazos.find((p) => p.unidade === 'mes')!;
    const r = await repo.guardarRegistro({
      ...base,
      tipo: 'escolha',
      prazo_retorno: prazo.codigo,
    });
    expect(r.registro.prazo_retorno).toBe(prazo.codigo);
    expect(r.registro.data_retorno).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // 31/01 + 1 mes cai no ultimo dia de fevereiro
    if (prazo.quantidade === 1)
      expect(r.registro.data_retorno).toBe('2026-02-28');
  });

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
  ])('rejeita %s e nao grava nada', async (_nome, troca) => {
    await expect(repo.guardarRegistro({ ...base, ...troca })).rejects.toThrow();
    expect(await repo.listarRegistros()).toEqual([]);
  });

  it('erro nao traz o texto do registro', async () => {
    const segredo = 'segredo-ficticio';
    const erro = await repo
      .guardarRegistro({ ...base, texto: segredo, pilares: [] })
      .catch((e: Error) => e);
    expect((erro as Error).message).not.toContain(segredo);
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
    } as never);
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
    const nomes = Object.getOwnPropertyNames(RepositorioDexie.prototype);
    expect(
      nomes.filter((n) => /editar|atualizar|alterar|update/i.test(n)),
    ).toEqual([]);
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

  it('consentimento guarda a resposta mais recente por tipo', async () => {
    const c = {
      tipo: 'ia',
      versao_texto: '1',
      aceito: true,
      data: 'd1',
    } as const;
    await repo.registrarConsentimento(c);
    await repo.registrarConsentimento({ ...c, aceito: false, data: 'd2' });
    expect(await repo.lerConsentimento('ia')).toEqual({
      ...c,
      aceito: false,
      data: 'd2',
    });
    expect(await repo.lerConsentimento('notificacoes')).toBeUndefined();
  });

  it('preferencia grava, sobrescreve e le valor estruturado', async () => {
    expect(await repo.lerPreferencia('k')).toBeUndefined();
    await repo.gravarPreferencia('k', ['a']);
    await repo.gravarPreferencia('k', ['a', 'b']);
    expect(await repo.lerPreferencia('k')).toEqual(['a', 'b']);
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
