import { describe, expect, it } from '@jest/globals';
import {
  montarArquivo,
  planejarImportacao,
  validarArquivo,
  type DadosDoDiario,
  type IdsGuardados,
  type RegistroExportado,
} from './exportacao';

const reg = (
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
const escolha = (id = 'e1') => reg(id, 'escolha', { prazo_retorno: '7_dias' });
const retorno = (id: string, criado_em: string, escolha_id = 'e1') =>
  reg(id, 'retorno', { criado_em, escolha_id });

const diario = (registros: RegistroExportado[]): DadosDoDiario => ({
  registros,
  registro_pilares: registros.map((r) => ({
    registro_id: r.id,
    pilar: 'saude',
    parte: 'saude.corpo',
  })),
  registro_emocoes: registros.map((r) => ({
    registro_id: r.id,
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
const planejar = (d: DadosDoDiario, g: IdsGuardados = nenhum) => {
  const r = validarArquivo(
    JSON.parse(JSON.stringify(montarArquivo(d, '2026-11-28T12:00:00Z'))),
  );
  if (!r.valido) throw new Error('arquivo inválido');
  return planejarImportacao(r.arquivo, g);
};
const ids = (p: { registros: RegistroExportado[] }) =>
  p.registros.map((r) => r.id);

describe('um retorno por escolha (DA-07)', () => {
  it('escolha do aparelho que já tem retorno: o do arquivo é recusado', () => {
    const p = planejar(diario([retorno('r9', '2026-11-27T10:00:00Z')]), {
      ...nenhum,
      registros: ['e1', 'r1'],
      escolhas: ['e1'],
      retornados: ['e1'],
    });
    expect(p.registros).toEqual([]);
    expect(p.contagem).toEqual({ entraram: 0, ja_existiam: 0, recusados: 1 });
  });

  it('escolha do aparelho sem retorno: o retorno entra', () => {
    const p = planejar(diario([retorno('r9', '2026-11-27T10:00:00Z')]), {
      ...nenhum,
      registros: ['e1'],
      escolhas: ['e1'],
      retornados: [],
    });
    expect(ids(p)).toEqual(['r9']);
  });

  it('dois retornos da mesma escolha no arquivo: entra só o mais antigo', () => {
    const d = diario([
      escolha(),
      retorno('r2', '2026-11-28T10:00:00Z'),
      retorno('r1', '2026-11-27T10:00:00Z'),
    ]);
    const p = planejar(d);
    expect(ids(p)).toEqual(['e1', 'r1']);
    expect(p.contagem).toEqual({ entraram: 2, ja_existiam: 0, recusados: 1 });
    // a ordem no arquivo não muda o vencedor
    d.registros.reverse();
    expect(ids(planejar(d)).sort()).toEqual(['e1', 'r1']);
  });

  it('mesmo criado_em: entra o de menor id', () => {
    const t = '2026-11-27T10:00:00Z';
    const p = planejar(diario([escolha(), retorno('rb', t), retorno('ra', t)]));
    expect(ids(p)).toEqual(['e1', 'ra']);
  });

  it('retorno inválido não tira a vez do outro', () => {
    const ruim = { ...retorno('r1', '2026-11-26T10:00:00Z'), dia_local: 'x' };
    const p = planejar(
      diario([escolha(), ruim, retorno('r2', '2026-11-27T10:00:00Z')]),
    );
    expect(ids(p)).toEqual(['e1', 'r2']);
    expect(p.contagem.recusados).toBe(1);
  });

  it('reimportar: o retorno que já existe com o mesmo id não é recusado', () => {
    const p = planejar(
      diario([escolha(), retorno('r1', '2026-11-27T10:00:00Z')]),
      {
        ...nenhum,
        registros: ['e1', 'r1'],
        escolhas: ['e1'],
        retornados: ['e1'],
      },
    );
    expect(p.contagem).toEqual({ entraram: 0, ja_existiam: 2, recusados: 0 });
  });

  it('pedido apagado no arquivo não impede o retorno de entrar', () => {
    const d = diario([escolha(), retorno('r1', '2026-11-27T10:00:00Z')]);
    d.pedidos_retorno = [
      { escolha_id: 'e1', agora_nao: false, pedido_apagado: true },
    ];
    const p = planejar(d);
    expect(ids(p)).toEqual(['e1', 'r1']);
    expect(p.pedidos_retorno).toHaveLength(1);
  });
});

describe('alerta_apoio fora do arquivo (DA-07)', () => {
  it('exportar não leva o campo, mesmo verdadeiro', () => {
    const d = diario([reg('v1', 'vivencia', { alerta_apoio: true })]);
    const a = montarArquivo(d, '2026-11-28T12:00:00Z');
    expect('alerta_apoio' in a.dados.registros[0]!).toBe(false);
    expect(JSON.stringify(a)).not.toContain('alerta_apoio');
    expect(d.registros[0]!.alerta_apoio).toBe(true);
  });

  it('arquivo com o campo verdadeiro é válido e a marca não é gravada', () => {
    const d = diario([reg('v1', 'vivencia', { alerta_apoio: true })]);
    const r = validarArquivo({
      ...JSON.parse(JSON.stringify(montarArquivo(diario([]), 'x'))),
      exportado_em: '2026-11-28T12:00:00Z',
      dados: JSON.parse(JSON.stringify(d)),
    });
    expect(r.valido).toBe(true);
    if (!r.valido) return;
    const p = planejarImportacao(r.arquivo, nenhum);
    expect(p.registros[0]!.alerta_apoio).toBe(false);
  });
});
