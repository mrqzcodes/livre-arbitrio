import { describe, expect, it } from '@jest/globals';
import {
  montarArquivo,
  planejarImportacao,
  validarArquivo,
  type DadosDoDiario,
  type RegistroExportado,
} from '../exportacao';
import { marcaDeApoio } from '../marca-de-apoio';

// Frases do documento dos termos, já usadas nos testes da R-10.
const COM_TERMO = 'Se eu reprovar de novo, eu me mato.';
const SEM_TERMO = 'Queria sumir.';

const registro = (
  id: string,
  texto: string | undefined,
  extra: Partial<RegistroExportado> = {},
): RegistroExportado => ({
  id,
  criado_em: '2026-11-20T10:00:00Z',
  dia_local: '2026-11-20',
  tipo: 'vivencia',
  texto,
  ...extra,
});

const planejarMarcas = (registros: RegistroExportado[]) => {
  const dados: DadosDoDiario = {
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
  };
  const validacao = validarArquivo(
    JSON.parse(JSON.stringify(montarArquivo(dados, '2026-11-28T12:00:00Z'))),
  );
  if (!validacao.valido) throw new Error('arquivo inválido');
  return planejarImportacao(validacao.arquivo, {
    registros: [],
    analises: [],
    escolhas: [],
    preferencias: [],
  }).registros.map((item) => item.alerta_apoio);
};

describe('marcaDeApoio (DA-11)', () => {
  it('marca com termo da lista e não marca sem', () => {
    expect(marcaDeApoio(COM_TERMO)).toBe(true);
    expect(marcaDeApoio(SEM_TERMO)).toBe(false);
  });

  it.each([[''], ['   '], ['\n\t '], [undefined], [null]])(
    'texto vazio ou só com espaços (%p) não marca',
    (texto) => {
      expect(marcaDeApoio(texto)).toBe(false);
    },
  );
});

describe('importar analisa o texto de novo (DA-11)', () => {
  it('marca com termo e deixa sem a marca o resto', () => {
    expect(
      planejarMarcas([
        registro('00000000-0000-7000-8000-0000000000a1', COM_TERMO),
        registro('00000000-0000-7000-8000-0000000000a2', SEM_TERMO),
        registro('00000000-0000-7000-8000-0000000000a3', ''),
        registro('00000000-0000-7000-8000-0000000000a4', '   '),
        registro('00000000-0000-7000-8000-0000000000a5', undefined),
      ]),
    ).toEqual([true, false, false, false, false]);
  });

  it('marca escolha e retorno com termo', () => {
    const idEscolha = '00000000-0000-7000-8000-0000000000e1';
    expect(
      planejarMarcas([
        registro(idEscolha, COM_TERMO, {
          tipo: 'escolha',
          prazo_retorno: '7_dias',
        }),
        registro('00000000-0000-7000-8000-0000000000e2', COM_TERMO, {
          tipo: 'retorno',
          escolha_id: idEscolha,
        }),
      ]),
    ).toEqual([true, true]);
  });

  it('a marca que vem no arquivo é ignorada, nos dois sentidos', () => {
    const dados = {
      registros: [
        registro('00000000-0000-7000-8000-0000000000b1', SEM_TERMO, {
          alerta_apoio: true,
        }),
        registro('00000000-0000-7000-8000-0000000000b2', COM_TERMO, {
          alerta_apoio: false,
        }),
      ],
      registro_pilares: [
        {
          registro_id: '00000000-0000-7000-8000-0000000000b1',
          pilar: 'saude',
          parte: 'saude.corpo',
        },
        {
          registro_id: '00000000-0000-7000-8000-0000000000b2',
          pilar: 'saude',
          parte: 'saude.corpo',
        },
      ],
      registro_emocoes: [
        {
          registro_id: '00000000-0000-7000-8000-0000000000b1',
          emocao: 'calma',
        },
        {
          registro_id: '00000000-0000-7000-8000-0000000000b2',
          emocao: 'calma',
        },
      ],
      analises: [],
      consentimentos: [],
      preferencias: [],
      pedidos_retorno: [],
    };
    const validacao = validarArquivo({
      ...JSON.parse(
        JSON.stringify(montarArquivo({ ...dados, registros: [] }, 'x')),
      ),
      exportado_em: '2026-11-28T12:00:00Z',
      dados,
    });
    expect(validacao.valido).toBe(true);
    if (!validacao.valido) return;
    const plano = planejarImportacao(validacao.arquivo, {
      registros: [],
      analises: [],
      escolhas: [],
      preferencias: [],
    });
    expect(plano.registros.map((item) => item.alerta_apoio)).toEqual([
      false,
      true,
    ]);
  });
});
