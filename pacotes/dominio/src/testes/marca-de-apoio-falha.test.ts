import { describe, expect, it, jest } from '@jest/globals';

// Detector que falha de forma inesperada, com o conteúdo na mensagem.
jest.mock('../apoio-termos', () => ({
  ...jest.requireActual<object>('../apoio-termos'),
  avisaApoio: () => {
    throw new Error('falha-fictícia');
  },
}));

import { marcaDeApoio } from '../marca-de-apoio';
import { montarArquivo, planejarImportacao } from '../exportacao';

describe('falha do detector (DA-11)', () => {
  it('a marca fica false', () => {
    expect(marcaDeApoio('Se eu reprovar de novo, eu me mato.')).toBe(false);
  });

  it('a importação segue e o registro entra com a marca false', () => {
    const id = '00000000-0000-7000-8000-0000000000a1';
    const arquivo = montarArquivo(
      {
        registros: [
          {
            id,
            criado_em: '2026-11-20T10:00:00Z',
            dia_local: '2026-11-20',
            tipo: 'vivencia',
            texto: 'Se eu reprovar de novo, eu me mato.',
          },
        ],
        registro_pilares: [
          { registro_id: id, pilar: 'saude', parte: 'saude.corpo' },
        ],
        registro_emocoes: [{ registro_id: id, emocao: 'calma' }],
        analises: [],
        consentimentos: [],
        preferencias: [],
        pedidos_retorno: [],
      },
      '2026-11-28T12:00:00Z',
    );
    const plano = planejarImportacao(arquivo, {
      registros: [],
      analises: [],
      escolhas: [],
      preferencias: [],
    });
    expect(plano.contagem.entraram).toBe(1);
    expect(plano.registros[0]!.alerta_apoio).toBe(false);
  });
});
