import 'fake-indexeddb/auto';
import { CATALOGO, validarArquivo } from '@livre-arbitrio/dominio';
import { RepositorioDexie } from '../repositorio-dexie';
import type { NovoRegistro } from '../repositorio';

const pilar = CATALOGO.pilares[0]!;
const registroParaGuardar: NovoRegistro = {
  tipo: 'vivencia',
  texto: 'texto ficticio',
  pilares: [{ pilar: pilar.codigo, parte: pilar.partes[0]!.codigo }],
  emocoes: [{ emocao: CATALOGO.emocoes[0]!.codigo }],
};
const MENSAGEM = 'importacao falhou: nada foi gravado';

let contador = 0;
const abertos: RepositorioDexie[] = [];
const novo = (): RepositorioDexie => {
  const repositorio = new RepositorioDexie(
    `importacao-cancelada-${contador++}`,
  );
  abertos.push(repositorio);
  return repositorio;
};
afterEach(() => {
  while (abertos.length) abertos.pop()!.fechar();
});

async function arquivoDeTeste() {
  const origem = novo();
  await origem.guardarRegistro(registroParaGuardar);
  const arquivo = await origem.exportarDiario('2026-02-01T12:00:00.000Z');
  const validacao = validarArquivo(JSON.parse(JSON.stringify(arquivo)));
  if (!validacao.valido) throw new Error('arquivo de teste invalido');
  return validacao.arquivo;
}
const registrosGravados = async (repositorio: RepositorioDexie) =>
  (await repositorio.lerDadosDoDiario()).registros.length;
/** Relógio que gasta o orçamento a cada leitura: a análise pausa. */
const relogioQueAvanca = () => {
  let leituras = 0;
  return () => (leituras += 100);
};

describe('importarArquivo com o identificador do diário', () => {
  it('diário apagado entre escolher o arquivo e importar: rejeita e nada é gravado', async () => {
    const arquivo = await arquivoDeTeste();
    const destino = novo();
    const visto = await destino.lerIdentificadorDoDiario();
    await destino.apagarDiario(); // durante a leitura do arquivo ou logo antes da transação
    const erro = await destino
      .importarArquivo(arquivo, visto)
      .catch((falha: Error) => falha);
    expect((erro as Error).message).toBe(MENSAGEM);
    expect(await registrosGravados(destino)).toBe(0);
  });

  it('diário apagado durante a análise: rejeita e nada é gravado', async () => {
    const arquivo = await arquivoDeTeste();
    const destino = novo();
    const visto = await destino.lerIdentificadorDoDiario();
    const erro = await destino
      .importarArquivo(arquivo, visto, {
        pausa: () => destino.apagarDiario(),
        agora: relogioQueAvanca(),
      })
      .catch((falha: Error) => falha);
    expect((erro as Error).message).toBe(MENSAGEM);
    expect(await registrosGravados(destino)).toBe(0);
  });

  it('apagar e importar de novo depois funciona', async () => {
    const arquivo = await arquivoDeTeste();
    const destino = novo();
    const visto = await destino.lerIdentificadorDoDiario();
    await destino.apagarDiario();
    await expect(destino.importarArquivo(arquivo, visto)).rejects.toThrow();
    const novoVisto = await destino.lerIdentificadorDoDiario();
    expect((await destino.importarArquivo(arquivo, novoVisto)).entraram).toBe(
      1,
    );
    expect(await registrosGravados(destino)).toBe(1);
  });

  it('sem apagamento segue igual: diário nunca apagado e já apagado', async () => {
    const arquivo = await arquivoDeTeste();
    const nuncaApagado = novo();
    expect((await nuncaApagado.importarArquivo(arquivo, null)).entraram).toBe(
      1,
    );
    const jaApagado = novo();
    await jaApagado.apagarDiario();
    const visto = await jaApagado.lerIdentificadorDoDiario();
    expect((await jaApagado.importarArquivo(arquivo, visto)).entraram).toBe(1);
    const semConferencia = novo();
    expect((await semConferencia.importarArquivo(arquivo)).entraram).toBe(1);
  });

  it('apagamento no meio da gravação nunca deixa a importação pela metade', async () => {
    const arquivo = await arquivoDeTeste();
    const destino = novo();
    const visto = await destino.lerIdentificadorDoDiario();
    const [importacao] = await Promise.allSettled([
      destino.importarArquivo(arquivo, visto),
      destino.apagarDiario(),
    ]);
    // Uma ordem ou outra: o diário termina vazio, sem linhas soltas.
    const dados = await destino.lerDadosDoDiario();
    expect(dados.registros).toHaveLength(0);
    expect(dados.registro_pilares).toHaveLength(0);
    expect(dados.registro_emocoes).toHaveLength(0);
    expect(['fulfilled', 'rejected']).toContain(importacao.status);
  });
});
