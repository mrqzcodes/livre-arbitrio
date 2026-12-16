import { describe, expect, it } from '@jest/globals';
import {
  montarArquivo,
  planejarImportacao,
  validarArquivo,
  type ArquivoExportado,
  type DadosDoDiario,
  type RegistroExportado,
} from '../exportacao';

const registro = (id: string, extra: Partial<RegistroExportado> = {}) => ({
  id,
  criado_em: '2026-11-20T10:00:00Z',
  dia_local: '2026-11-20',
  tipo: 'vivencia' as const,
  texto: 'texto fictício',
  ...extra,
});

const completo = (): DadosDoDiario => ({
  registros: [registro('r1'), registro('r2', { tipo: 'escolha' })],
  registro_pilares: [
    { registro_id: 'r1', pilar: 'saude', parte: 'saude.corpo' },
  ],
  registro_emocoes: [{ registro_id: 'r1', emocao: 'calma' }],
  analises: [
    {
      id: 'a1',
      tipo: 'dia',
      periodo_inicio: '2026-11-20',
      periodo_fim: '2026-11-20',
      texto: 'análise fictícia',
      registros_considerados: ['r1'],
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
  preferencias: [{ chave: 'pilares_visiveis', valor: ['saude'] }],
  pedidos_retorno: [],
});

const arquivo = (d = completo()): ArquivoExportado =>
  montarArquivo(d, '2026-11-28T12:00:00Z');
const nenhum = {
  registros: [],
  analises: [],
  escolhas: [],
  preferencias: [],
};

type Solto = Record<string, unknown>;
/** Objeto com a chave própria `k` (via JSON.parse) mais os campos de `o`. */
const comChave = (o: unknown, k: string): Solto =>
  JSON.parse(`{"${k}":{"a":1},${JSON.stringify(o).slice(1)}`) as Solto;

type Nivel = [string, (a: ArquivoExportado, k: string) => unknown];
const tabela =
  (nome: keyof DadosDoDiario) =>
  (a: ArquivoExportado, k: string): unknown => ({
    ...a,
    dados: { ...a.dados, [nome]: [comChave(a.dados[nome][0], k)] },
  });
const niveis: Nivel[] = [
  ['arquivo', (a, k) => comChave(a, k)],
  ['dados', (a, k) => ({ ...a, dados: comChave(a.dados, k) })],
  ['dados.registros[0]', tabela('registros')],
  ['dados.registro_pilares[0]', tabela('registro_pilares')],
  ['dados.registro_emocoes[0]', tabela('registro_emocoes')],
  ['dados.analises[0]', tabela('analises')],
];
const casos = niveis.flatMap(([caminho, montar]) =>
  ['__proto__', 'constructor', 'toString'].map(
    (k) => [caminho, k, montar] as const,
  ),
);

describe('chaves de protótipo e cópias', () => {
  it.each(casos)('em %s, a chave %s é recusada', (caminho, k, montar) => {
    expect(validarArquivo(montar(arquivo(), k))).toEqual({
      valido: false,
      erros: [`${caminho}: campo não permitido`],
    });
  });

  it.each(['__proto__', 'constructor', 'toString'])(
    'em dados.preferencias[0], a chave %s é descartada e o arquivo vale',
    (k) => {
      const a = arquivo();
      const linha = comChave(a.dados.preferencias[0]!, k);
      const r = validarArquivo({
        ...a,
        dados: { ...a.dados, preferencias: [linha] },
      });
      expect(r.valido).toBe(true);
      if (r.valido) {
        const p = r.arquivo.dados.preferencias[0]!;
        expect(Object.keys(p)).toEqual(['chave', 'valor']);
        expect(Object.getPrototypeOf(p)).toBe(Object.prototype);
      }
      expect(({} as Record<string, unknown>).a).toBeUndefined();
      expect(Object.keys(Object.prototype)).toEqual([]);
    },
  );

  it('valor herdado do protótipo não conta como campo', () => {
    const sem = Object.create({ formato: 'livre-arbitrio-diario' });
    expect(validarArquivo(sem).valido).toBe(false);
  });

  it('o arquivo validado é cópia', () => {
    const a = JSON.parse(JSON.stringify(arquivo())) as ArquivoExportado;
    const r = validarArquivo(a);
    expect(r.valido).toBe(true);
    if (r.valido) {
      expect(r.arquivo).toEqual({
        ...a,
        dados: { ...a.dados, consentimentos: [] },
      });
      expect(r.arquivo).not.toBe(a);
      expect(r.arquivo.dados.registros[0]).not.toBe(a.dados.registros[0]);
      expect(r.arquivo.dados.preferencias[0]!.valor).not.toBe(
        a.dados.preferencias[0]!.valor,
      );
    }
  });

  it('limita a quantidade de erros', () => {
    const d = completo();
    d.registros = Array.from({ length: 200 }, (_, i) =>
      registro(`x${i}`, { tipo: 'invalido' as never }),
    );
    const r = validarArquivo(arquivo(d));
    expect(r.valido).toBe(false);
    expect(!r.valido && r.erros.length).toBe(50);
  });
});

describe('regras extras do plano', () => {
  it('retorno ligado a uma vivência guardada é recusado', () => {
    const d = completo();
    d.registros = [registro('r3', { tipo: 'retorno', escolha_id: 'r1' })];
    d.registro_pilares = [];
    d.registro_emocoes = [];
    d.analises = [];
    const plano = planejarImportacao(arquivo(d), {
      registros: ['r1'],
      analises: [],
      escolhas: [],
      preferencias: [],
    });
    expect(plano.contagem).toEqual({
      entraram: 0,
      ja_existiam: 0,
      recusados: 1,
    });
  });

  it.each([
    ['peso_final', 101],
    ['peso_final', -1],
    ['nota_emocoes', 101],
    ['nota_ia', 101],
    ['nivel_ia', 0],
    ['nivel_ia', 6],
    ['nivel_ia', 2.5],
  ])('recusa %s = %p', (campo, valor) => {
    const d = completo();
    d.registros = [registro('r1', { [campo]: valor })];
    d.registro_pilares = [];
    d.registro_emocoes = [];
    expect(planejarImportacao(arquivo(d), nenhum).contagem).toEqual({
      entraram: 1,
      ja_existiam: 0,
      recusados: 1,
    });
  });

  it('aceita limites e null', () => {
    const d = completo();
    d.registros = [
      registro('r1', {
        peso_final: 100,
        nota_emocoes: 0,
        nota_ia: null,
        nivel_ia: 5,
      }),
    ];
    d.registro_pilares = [];
    d.registro_emocoes = [];
    expect(planejarImportacao(arquivo(d), nenhum).contagem.recusados).toBe(0);
  });
});
