import 'fake-indexeddb/auto';
import { CATALOGO, avisaApoio, validarArquivo } from '@livre-arbitrio/dominio';
import { idsComMarcaDeApoio, ORCAMENTO_SEM_PAUSA_MS } from '../marcas-de-apoio';
import { RepositorioDexie } from '../repositorio-dexie';

// Frases do documento dos termos, já usadas nos testes da R-10.
const FRASES = [
  'Se eu reprovar de novo, eu me mato.',
  'Queria sumir.',
  'Voltei pro cutting.',
  'Não aguento mais.',
  '',
  '   ',
];
const registros = FRASES.map((texto, posicao) => ({
  id: `registro-${posicao}`,
  texto,
}));

describe('idsComMarcaDeApoio (DA-11)', () => {
  it('as marcas são as do detector rodado direto em cada texto', async () => {
    const marcados = await idsComMarcaDeApoio(registros);
    const esperados = registros
      .filter((registro) => registro.texto.trim() !== '')
      .filter((registro) => avisaApoio(registro.texto))
      .map((registro) => registro.id);
    expect(esperados.length).toBeGreaterThan(0);
    expect([...marcados].sort()).toEqual(esperados.sort());
  });

  it('devolve a vez a cada trecho que gasta o orçamento, não por contagem', async () => {
    let relogioSimulado = 0;
    let pausas = 0;
    // Cada leitura do relógio avança 10 ms: o orçamento de 30 ms enche a cada 3.
    const agora = () => (relogioSimulado += 10);
    const marcados = await idsComMarcaDeApoio(
      registros,
      async () => {
        pausas++;
      },
      agora,
    );
    expect(ORCAMENTO_SEM_PAUSA_MS).toBe(30);
    expect(pausas).toBeGreaterThanOrEqual(2);
    expect(marcados.has('registro-0')).toBe(true);
  });

  it('com relógio parado não devolve a vez', async () => {
    let pausas = 0;
    await idsComMarcaDeApoio(
      registros,
      async () => {
        pausas++;
      },
      () => 0,
    );
    expect(pausas).toBe(0);
  });
});

describe('importarArquivo: análise antes da transação (DA-11)', () => {
  it('a transação só começa depois da análise e das pausas', async () => {
    const pilar = CATALOGO.pilares[0]!;
    const origem = new RepositorioDexie('marcas-ordem-origem');
    await origem.guardarRegistro({
      tipo: 'vivencia',
      texto: FRASES[0],
      pilares: [{ pilar: pilar.codigo, parte: pilar.partes[0]!.codigo }],
      emocoes: [{ emocao: CATALOGO.emocoes[0]!.codigo }],
    });
    const arquivo = await origem.exportarDiario('2026-02-01T12:00:00.000Z');
    const validacao = validarArquivo(JSON.parse(JSON.stringify(arquivo)));
    if (!validacao.valido) throw new Error('arquivo de teste invalido');

    const destino = new RepositorioDexie('marcas-ordem-destino');
    const banco = (
      destino as unknown as {
        banco: { transaction: (...args: never[]) => unknown };
      }
    ).banco;
    const eventos: string[] = [];
    const transacaoOriginal = banco.transaction.bind(banco);
    banco.transaction = ((...argumentos: never[]) => {
      eventos.push('transacao');
      return transacaoOriginal(...argumentos);
    }) as typeof banco.transaction;
    let leituras = 0;
    await destino.importarArquivo(validacao.arquivo, {
      pausa: async () => {
        eventos.push('pausa');
      },
      agora: () => (leituras += 100),
    });
    expect(eventos).toEqual(['pausa', 'transacao']);
    expect((await destino.lerDadosDoDiario()).registros).toHaveLength(1);
    origem.fechar();
    destino.fechar();
  });
});
