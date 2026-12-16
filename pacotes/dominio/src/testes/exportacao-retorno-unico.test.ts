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
const escolha = (id = '00000000-0000-7000-8000-0000000000e1') =>
  registro(id, 'escolha', { prazo_retorno: '7_dias' });
const retorno = (
  id: string,
  criado_em: string,
  escolha_id = '00000000-0000-7000-8000-0000000000e1',
) => registro(id, 'retorno', { criado_em, escolha_id });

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
  return planejarImportacao(validacao.arquivo, idsGuardados, new Set<string>());
};
const idsDosRegistros = (plano: { registros: RegistroExportado[] }) =>
  plano.registros.map((item) => item.id);

describe('um retorno por escolha (DA-07)', () => {
  it('escolha do aparelho que já tem retorno: o do arquivo é recusado', () => {
    const plano = planejar(
      diario([
        retorno('00000000-0000-7000-8000-000000000009', '2026-11-27T10:00:00Z'),
      ]),
      {
        ...nenhum,
        registros: [
          '00000000-0000-7000-8000-0000000000e1',
          '00000000-0000-7000-8000-000000000001',
        ],
        escolhas: ['00000000-0000-7000-8000-0000000000e1'],
        retornados: ['00000000-0000-7000-8000-0000000000e1'],
      },
    );
    expect(plano.registros).toEqual([]);
    expect(plano.contagem).toEqual({
      entraram: 0,
      ja_existiam: 0,
      recusados: 1,
    });
  });

  it('escolha do aparelho sem retorno: o retorno entra', () => {
    const plano = planejar(
      diario([
        retorno('00000000-0000-7000-8000-000000000009', '2026-11-27T10:00:00Z'),
      ]),
      {
        ...nenhum,
        registros: ['00000000-0000-7000-8000-0000000000e1'],
        escolhas: ['00000000-0000-7000-8000-0000000000e1'],
        retornados: [],
      },
    );
    expect(idsDosRegistros(plano)).toEqual([
      '00000000-0000-7000-8000-000000000009',
    ]);
  });

  it('dois retornos da mesma escolha no arquivo: entra só o mais antigo', () => {
    const dados = diario([
      escolha(),
      retorno('00000000-0000-7000-8000-000000000002', '2026-11-28T10:00:00Z'),
      retorno('00000000-0000-7000-8000-000000000001', '2026-11-27T10:00:00Z'),
    ]);
    const plano = planejar(dados);
    expect(idsDosRegistros(plano)).toEqual([
      '00000000-0000-7000-8000-0000000000e1',
      '00000000-0000-7000-8000-000000000001',
    ]);
    expect(plano.contagem).toEqual({
      entraram: 2,
      ja_existiam: 0,
      recusados: 1,
    });
    // a ordem no arquivo não muda o vencedor
    dados.registros.reverse();
    expect(idsDosRegistros(planejar(dados)).sort()).toEqual([
      '00000000-0000-7000-8000-000000000001',
      '00000000-0000-7000-8000-0000000000e1',
    ]);
  });

  it('mesmo criado_em: entra o de menor id', () => {
    const instante = '2026-11-27T10:00:00Z';
    const plano = planejar(
      diario([
        escolha(),
        retorno('00000000-0000-7000-8000-0000000000b2', instante),
        retorno('00000000-0000-7000-8000-0000000000b1', instante),
      ]),
    );
    expect(idsDosRegistros(plano)).toEqual([
      '00000000-0000-7000-8000-0000000000e1',
      '00000000-0000-7000-8000-0000000000b1',
    ]);
  });

  it('retorno inválido não tira a vez do outro', () => {
    const ruim = {
      ...retorno(
        '00000000-0000-7000-8000-000000000001',
        '2026-11-26T10:00:00Z',
      ),
      dia_local: 'x',
    };
    const plano = planejar(
      diario([
        escolha(),
        ruim,
        retorno('00000000-0000-7000-8000-000000000002', '2026-11-27T10:00:00Z'),
      ]),
    );
    expect(idsDosRegistros(plano)).toEqual([
      '00000000-0000-7000-8000-0000000000e1',
      '00000000-0000-7000-8000-000000000002',
    ]);
    expect(plano.contagem.recusados).toBe(1);
  });

  it('reimportar: o retorno que já existe com o mesmo id não é recusado', () => {
    const plano = planejar(
      diario([
        escolha(),
        retorno('00000000-0000-7000-8000-000000000001', '2026-11-27T10:00:00Z'),
      ]),
      {
        ...nenhum,
        registros: [
          '00000000-0000-7000-8000-0000000000e1',
          '00000000-0000-7000-8000-000000000001',
        ],
        escolhas: ['00000000-0000-7000-8000-0000000000e1'],
        retornados: ['00000000-0000-7000-8000-0000000000e1'],
      },
    );
    expect(plano.contagem).toEqual({
      entraram: 0,
      ja_existiam: 2,
      recusados: 0,
    });
  });

  it('pedido apagado no arquivo não impede o retorno de entrar', () => {
    const dados = diario([
      escolha(),
      retorno('00000000-0000-7000-8000-000000000001', '2026-11-27T10:00:00Z'),
    ]);
    dados.pedidos_retorno = [
      {
        escolha_id: '00000000-0000-7000-8000-0000000000e1',
        agora_nao: false,
        pedido_apagado: true,
      },
    ];
    const plano = planejar(dados);
    expect(idsDosRegistros(plano)).toEqual([
      '00000000-0000-7000-8000-0000000000e1',
      '00000000-0000-7000-8000-000000000001',
    ]);
    expect(plano.pedidos_retorno).toHaveLength(1);
  });
});

describe('alerta_apoio fora do arquivo (DA-07)', () => {
  it('exportar não leva o campo, mesmo verdadeiro', () => {
    const dados = diario([
      registro('00000000-0000-7000-8000-0000000000c1', 'vivencia', {
        alerta_apoio: true,
      }),
    ]);
    const arquivo = montarArquivo(dados, '2026-11-28T12:00:00Z');
    expect('alerta_apoio' in arquivo.dados.registros[0]!).toBe(false);
    expect(JSON.stringify(arquivo)).not.toContain('alerta_apoio');
    expect(dados.registros[0]!.alerta_apoio).toBe(true);
  });

  it('arquivo com o campo verdadeiro é válido e a marca não é gravada', () => {
    const dados = diario([
      registro('00000000-0000-7000-8000-0000000000c1', 'vivencia', {
        alerta_apoio: true,
      }),
    ]);
    const validacao = validarArquivo({
      ...JSON.parse(JSON.stringify(montarArquivo(diario([]), 'x'))),
      exportado_em: '2026-11-28T12:00:00Z',
      dados: JSON.parse(JSON.stringify(dados)),
    });
    expect(validacao.valido).toBe(true);
    if (!validacao.valido) return;
    const plano = planejarImportacao(
      validacao.arquivo,
      nenhum,
      new Set<string>(),
    );
    expect(plano.registros[0]!.alerta_apoio).toBe(false);
  });
});
