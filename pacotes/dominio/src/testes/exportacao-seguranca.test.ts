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

const arquivo = (dados = completo()): ArquivoExportado =>
  montarArquivo(dados, '2026-11-28T12:00:00Z');
const nenhum = {
  registros: [],
  analises: [],
  escolhas: [],
  preferencias: [],
};

type Solto = Record<string, unknown>;
/** Objeto com a chave própria `chave` (via JSON.parse) mais os campos de `objeto`. */
const comChave = (objeto: unknown, chave: string): Solto =>
  JSON.parse(`{"${chave}":{"a":1},${JSON.stringify(objeto).slice(1)}`) as Solto;

type Nivel = [
  string,
  (arquivoOriginal: ArquivoExportado, chave: string) => unknown,
];
const tabela =
  (nome: keyof DadosDoDiario) =>
  (arquivoOriginal: ArquivoExportado, chave: string): unknown => ({
    ...arquivoOriginal,
    dados: {
      ...arquivoOriginal.dados,
      [nome]: [comChave(arquivoOriginal.dados[nome][0], chave)],
    },
  });
const niveis: Nivel[] = [
  ['arquivo', (arquivoOriginal, chave) => comChave(arquivoOriginal, chave)],
  [
    'dados',
    (arquivoOriginal, chave) => ({
      ...arquivoOriginal,
      dados: comChave(arquivoOriginal.dados, chave),
    }),
  ],
  ['dados.registros[0]', tabela('registros')],
  ['dados.registro_pilares[0]', tabela('registro_pilares')],
  ['dados.registro_emocoes[0]', tabela('registro_emocoes')],
  ['dados.analises[0]', tabela('analises')],
];
const casos = niveis.flatMap(([caminho, montar]) =>
  ['__proto__', 'constructor', 'toString'].map(
    (chave) => [caminho, chave, montar] as const,
  ),
);

describe('chaves de protótipo e cópias', () => {
  it.each(casos)('em %s, a chave %s é recusada', (caminho, chave, montar) => {
    expect(validarArquivo(montar(arquivo(), chave))).toEqual({
      valido: false,
      erros: [`${caminho}: campo não permitido`],
    });
  });

  it.each(['__proto__', 'constructor', 'toString'])(
    'em dados.preferencias[0], a chave %s é descartada e o arquivo vale',
    (chave) => {
      const arquivoPronto = arquivo();
      const linha = comChave(arquivoPronto.dados.preferencias[0]!, chave);
      const validacao = validarArquivo({
        ...arquivoPronto,
        dados: { ...arquivoPronto.dados, preferencias: [linha] },
      });
      expect(validacao.valido).toBe(true);
      if (validacao.valido) {
        const preferencia = validacao.arquivo.dados.preferencias[0]!;
        expect(Object.keys(preferencia)).toEqual(['chave', 'valor']);
        expect(Object.getPrototypeOf(preferencia)).toBe(Object.prototype);
      }
      expect(({} as Record<string, unknown>).a).toBeUndefined();
      expect(Object.keys(Object.prototype)).toEqual([]);
    },
  );

  it('valor herdado do protótipo não conta como campo', () => {
    const objetoHerdado = Object.create({ formato: 'livre-arbitrio-diario' });
    expect(validarArquivo(objetoHerdado).valido).toBe(false);
  });

  it('o arquivo validado é cópia', () => {
    const arquivoCopiado = JSON.parse(
      JSON.stringify(arquivo()),
    ) as ArquivoExportado;
    const validacao = validarArquivo(arquivoCopiado);
    expect(validacao.valido).toBe(true);
    if (validacao.valido) {
      expect(validacao.arquivo).toEqual({
        ...arquivoCopiado,
        dados: { ...arquivoCopiado.dados, consentimentos: [] },
      });
      expect(validacao.arquivo).not.toBe(arquivoCopiado);
      expect(validacao.arquivo.dados.registros[0]).not.toBe(
        arquivoCopiado.dados.registros[0],
      );
      expect(validacao.arquivo.dados.preferencias[0]!.valor).not.toBe(
        arquivoCopiado.dados.preferencias[0]!.valor,
      );
    }
  });

  it('limita a quantidade de erros', () => {
    const dados = completo();
    dados.registros = Array.from({ length: 200 }, (_ignorado, posicao) =>
      registro(`x${posicao}`, { tipo: 'invalido' as never }),
    );
    const validacao = validarArquivo(arquivo(dados));
    expect(validacao.valido).toBe(false);
    expect(!validacao.valido && validacao.erros.length).toBe(50);
  });
});

describe('regras extras do plano', () => {
  it('retorno ligado a uma vivência guardada é recusado', () => {
    const dados = completo();
    dados.registros = [registro('r3', { tipo: 'retorno', escolha_id: 'r1' })];
    dados.registro_pilares = [];
    dados.registro_emocoes = [];
    dados.analises = [];
    const plano = planejarImportacao(arquivo(dados), {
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
    const dados = completo();
    dados.registros = [registro('r1', { [campo]: valor })];
    dados.registro_pilares = [];
    dados.registro_emocoes = [];
    expect(planejarImportacao(arquivo(dados), nenhum).contagem).toEqual({
      entraram: 1,
      ja_existiam: 0,
      recusados: 1,
    });
  });

  it('aceita limites e null', () => {
    const dados = completo();
    dados.registros = [
      registro('r1', {
        peso_final: 100,
        nota_emocoes: 0,
        nota_ia: null,
        nivel_ia: 5,
      }),
    ];
    dados.registro_pilares = [];
    dados.registro_emocoes = [];
    expect(planejarImportacao(arquivo(dados), nenhum).contagem.recusados).toBe(
      0,
    );
  });
});
