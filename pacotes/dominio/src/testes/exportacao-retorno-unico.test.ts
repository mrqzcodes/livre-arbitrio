import { describe, expect, it } from '@jest/globals';
import {
  montarArquivo,
  planejarImportacao,
  validarArquivo,
  type DadosDoDiario,
  type IdsGuardados,
  type RegistroExportado,
} from '../exportacao';

const registro = (
  id: string,
  tipo: 'vivencia' | 'escolha' | 'retorno',
  extra: Partial<RegistroExportado> = {},
): RegistroExportado => ({
  id,
  criado_em: '2026-11-20T10:00:00Z',
  dia_local: '2026-11-20',
  tipo,
  texto: 'texto fictício',
  ...extra,
});
const escolha = (id = 'e1') =>
  registro(id, 'escolha', { prazo_retorno: '7_dias' });
const retorno = (id: string, criado_em: string, escolha_id = 'e1') =>
  registro(id, 'retorno', { criado_em, escolha_id });

const diario = (registros: RegistroExportado[]): DadosDoDiario => ({
  registros,
  registro_pilares: registros.map((item) => ({
    registro_id: item.id,
    pilar: 'saude',
    parte: 'saude.corpo',
  })),
  registro_emocoes: registros.map((item) => ({
    registro_id: item.id,
    emocao: 'calma',
  })),
  analises: [],
  consentimentos: [],
  preferencias: [],
  pedidos_retorno: [],
});

const nenhum: IdsGuardados = {
  registros: [],
  analises: [],
  escolhas: [],
  preferencias: [],
};
const planejar = (
  dados: DadosDoDiario,
  idsGuardados: IdsGuardados = nenhum,
) => {
  const validacao = validarArquivo(
    JSON.parse(JSON.stringify(montarArquivo(dados, '2026-11-28T12:00:00Z'))),
  );
  if (!validacao.valido) throw new Error('arquivo inválido');
  return planejarImportacao(validacao.arquivo, idsGuardados);
};
const idsDosRegistros = (plano: { registros: RegistroExportado[] }) =>
  plano.registros.map((item) => item.id);

describe('um retorno por escolha (DA-07)', () => {
  it('escolha do aparelho que já tem retorno: o do arquivo é recusado', () => {
    const plano = planejar(diario([retorno('r9', '2026-11-27T10:00:00Z')]), {
      ...nenhum,
      registros: ['e1', 'r1'],
      escolhas: ['e1'],
      retornados: ['e1'],
    });
    expect(plano.registros).toEqual([]);
    expect(plano.contagem).toEqual({
      entraram: 0,
      ja_existiam: 0,
      recusados: 1,
    });
  });

  it('escolha do aparelho sem retorno: o retorno entra', () => {
    const plano = planejar(diario([retorno('r9', '2026-11-27T10:00:00Z')]), {
      ...nenhum,
      registros: ['e1'],
      escolhas: ['e1'],
      retornados: [],
    });
    expect(idsDosRegistros(plano)).toEqual(['r9']);
  });

  it('dois retornos da mesma escolha no arquivo: entra só o mais antigo', () => {
    const dados = diario([
      escolha(),
      retorno('r2', '2026-11-28T10:00:00Z'),
      retorno('r1', '2026-11-27T10:00:00Z'),
    ]);
    const plano = planejar(dados);
    expect(idsDosRegistros(plano)).toEqual(['e1', 'r1']);
    expect(plano.contagem).toEqual({
      entraram: 2,
      ja_existiam: 0,
      recusados: 1,
    });
    // a ordem no arquivo não muda o vencedor
    dados.registros.reverse();
    expect(idsDosRegistros(planejar(dados)).sort()).toEqual(['e1', 'r1']);
  });

  it('mesmo criado_em: entra o de menor id', () => {
    const instante = '2026-11-27T10:00:00Z';
    const plano = planejar(
      diario([escolha(), retorno('rb', instante), retorno('ra', instante)]),
    );
    expect(idsDosRegistros(plano)).toEqual(['e1', 'ra']);
  });

  it('retorno inválido não tira a vez do outro', () => {
    const ruim = { ...retorno('r1', '2026-11-26T10:00:00Z'), dia_local: 'x' };
    const plano = planejar(
      diario([escolha(), ruim, retorno('r2', '2026-11-27T10:00:00Z')]),
    );
    expect(idsDosRegistros(plano)).toEqual(['e1', 'r2']);
    expect(plano.contagem.recusados).toBe(1);
  });

  it('reimportar: o retorno que já existe com o mesmo id não é recusado', () => {
    const plano = planejar(
      diario([escolha(), retorno('r1', '2026-11-27T10:00:00Z')]),
      {
        ...nenhum,
        registros: ['e1', 'r1'],
        escolhas: ['e1'],
        retornados: ['e1'],
      },
    );
    expect(plano.contagem).toEqual({
      entraram: 0,
      ja_existiam: 2,
      recusados: 0,
    });
  });

  it('pedido apagado no arquivo não impede o retorno de entrar', () => {
    const dados = diario([escolha(), retorno('r1', '2026-11-27T10:00:00Z')]);
    dados.pedidos_retorno = [
      { escolha_id: 'e1', agora_nao: false, pedido_apagado: true },
    ];
    const plano = planejar(dados);
    expect(idsDosRegistros(plano)).toEqual(['e1', 'r1']);
    expect(plano.pedidos_retorno).toHaveLength(1);
  });
});

describe('alerta_apoio fora do arquivo (DA-07)', () => {
  it('exportar não leva o campo, mesmo verdadeiro', () => {
    const dados = diario([registro('v1', 'vivencia', { alerta_apoio: true })]);
    const arquivo = montarArquivo(dados, '2026-11-28T12:00:00Z');
    expect('alerta_apoio' in arquivo.dados.registros[0]!).toBe(false);
    expect(JSON.stringify(arquivo)).not.toContain('alerta_apoio');
    expect(dados.registros[0]!.alerta_apoio).toBe(true);
  });

  it('arquivo com o campo verdadeiro é válido e a marca não é gravada', () => {
    const dados = diario([registro('v1', 'vivencia', { alerta_apoio: true })]);
    const validacao = validarArquivo({
      ...JSON.parse(JSON.stringify(montarArquivo(diario([]), 'x'))),
      exportado_em: '2026-11-28T12:00:00Z',
      dados: JSON.parse(JSON.stringify(dados)),
    });
    expect(validacao.valido).toBe(true);
    if (!validacao.valido) return;
    const plano = planejarImportacao(validacao.arquivo, nenhum);
    expect(plano.registros[0]!.alerta_apoio).toBe(false);
  });
});
