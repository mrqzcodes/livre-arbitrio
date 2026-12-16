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

describe('planejarImportacao grava a marca pelo conjunto de ids (DA-11)', () => {
  const idMarcado = '00000000-0000-7000-8000-0000000000b1';
  const idNaoMarcado = '00000000-0000-7000-8000-0000000000b2';
  const dados: DadosDoDiario = {
    registros: [
      registro(idMarcado, SEM_TERMO, { alerta_apoio: false }),
      registro(idNaoMarcado, COM_TERMO, { alerta_apoio: true }),
    ],
    registro_pilares: [idMarcado, idNaoMarcado].map((id) => ({
      registro_id: id,
      pilar: 'saude',
      parte: 'saude.corpo',
    })),
    registro_emocoes: [idMarcado, idNaoMarcado].map((id) => ({
      registro_id: id,
      emocao: 'calma',
    })),
    analises: [],
    consentimentos: [],
    preferencias: [],
    pedidos_retorno: [],
  };

  it('marca só os ids do conjunto e ignora a marca do arquivo', () => {
    const validacao = validarArquivo({
      ...JSON.parse(
        JSON.stringify(montarArquivo({ ...dados, registros: [] }, 'x')),
      ),
      exportado_em: '2026-11-28T12:00:00Z',
      dados,
    });
    expect(validacao.valido).toBe(true);
    if (!validacao.valido) return;
    const plano = planejarImportacao(
      validacao.arquivo,
      { registros: [], analises: [], escolhas: [], preferencias: [] },
      new Set([idMarcado]),
    );
    expect(plano.registros.map((item) => item.alerta_apoio)).toEqual([
      true,
      false,
    ]);
  });
});
