import 'fake-indexeddb/auto';

// Detector que falha de forma inesperada, com o conteúdo na mensagem.
jest.mock('../../../../pacotes/dominio/src/apoio-termos', () => ({
  ...jest.requireActual('../../../../pacotes/dominio/src/apoio-termos'),
  avisaApoio: (texto: string) => {
    throw new Error(`falha-ficticia ${texto}`);
  },
}));

import { CATALOGO, validarArquivo } from '@livre-arbitrio/dominio';
import { RepositorioDexie } from '../repositorio-dexie';

const pilar = CATALOGO.pilares[0]!;
const registroBase = {
  tipo: 'vivencia' as const,
  texto: 'Se eu reprovar de novo, eu me mato.',
  pilares: [{ pilar: pilar.codigo, parte: pilar.partes[0]!.codigo }],
  emocoes: [{ emocao: CATALOGO.emocoes[0]!.codigo }],
};

describe('falha do detector (DA-11)', () => {
  it('guardar e importar seguem, com a marca false e sem log', async () => {
    const espioes = (['log', 'warn', 'error'] as const).map((canal) =>
      jest.spyOn(console, canal).mockImplementation(() => undefined),
    );
    const origem = new RepositorioDexie('apoio-falha-origem');
    const guardado = await origem.guardarRegistro(registroBase);
    expect(guardado.registro.alerta_apoio).toBe(false);

    const arquivo = await origem.exportarDiario('2026-02-01T12:00:00.000Z');
    const validacao = validarArquivo(JSON.parse(JSON.stringify(arquivo)));
    if (!validacao.valido) throw new Error('arquivo de teste invalido');
    const destino = new RepositorioDexie('apoio-falha-destino');
    const resultado = await destino.importarArquivo(validacao.arquivo);
    expect(resultado.entraram).toBe(1);
    expect((await destino.lerDadosDoDiario()).registros[0]!.alerta_apoio).toBe(
      false,
    );
    for (const espiao of espioes) expect(espiao).not.toHaveBeenCalled();
    origem.fechar();
    destino.fechar();
  });
});
