import 'fake-indexeddb/auto';
import {
  CATALOGO,
  bateriaPrincipal,
  validarArquivo,
  type ArquivoExportado,
} from '@livre-arbitrio/dominio';
import type { NovoRegistro } from '../repositorio';
import { RepositorioDexie } from '../repositorio-dexie';

// Frases do documento dos termos, já usadas nos testes da R-10.
const COM_TERMO = 'Se eu reprovar de novo, eu me mato.';
const SEM_TERMO = 'Queria sumir.';

const pilar = CATALOGO.pilares[0]!;
const base: NovoRegistro = {
  tipo: 'vivencia',
  texto: SEM_TERMO,
  pilares: [{ pilar: pilar.codigo, parte: pilar.partes[0]!.codigo }],
  emocoes: [
    {
      emocao: CATALOGO.emocoes.find((emocao) => emocao.grupo === 'pesada')!
        .codigo,
      intensidade: 'alta',
    },
  ],
};
const prazo = CATALOGO.prazos[0]!.codigo;

let contador = 0;
let milissegundos = Date.UTC(2026, 0, 10, 15);
const abertos: RepositorioDexie[] = [];
const abrirRepositorioNovo = (): RepositorioDexie => {
  const repositorio = new RepositorioDexie(
    `apoio-${contador++}`,
    () => new Date((milissegundos += 1000)),
  );
  abertos.push(repositorio);
  return repositorio;
};
const pelaRede = (arquivo: ArquivoExportado): ArquivoExportado => {
  const validacao = validarArquivo(JSON.parse(JSON.stringify(arquivo)));
  if (!validacao.valido) throw new Error('arquivo de teste invalido');
  return validacao.arquivo;
};
afterEach(() => {
  while (abertos.length) abertos.pop()!.fechar();
});

describe('guardar grava a marca de apoio (DA-11)', () => {
  it('termo da lista marca; sem termo não marca', async () => {
    const repositorio = abrirRepositorioNovo();
    const registroComTermo = await repositorio.guardarRegistro({
      ...base,
      texto: COM_TERMO,
    });
    const registroSemTermo = await repositorio.guardarRegistro(base);
    expect(registroComTermo.registro.alerta_apoio).toBe(true);
    expect(registroSemTermo.registro.alerta_apoio).toBe(false);
    expect(
      (await repositorio.buscarRegistro(registroComTermo.registro.id))?.registro
        .alerta_apoio,
    ).toBe(true);
  });

  it.each([[''], ['   '], ['\n \t']])(
    'texto vazio ou só com espaços (%p) fica sem a marca',
    async (texto) => {
      const guardado = await abrirRepositorioNovo().guardarRegistro({
        ...base,
        texto,
      });
      expect(guardado.registro.alerta_apoio).toBe(false);
    },
  );

  it('sem texto fica sem a marca', async () => {
    const semTexto: NovoRegistro = { ...base };
    delete semTexto.texto;
    const guardado = await abrirRepositorioNovo().guardarRegistro(semTexto);
    expect(guardado.registro.alerta_apoio).toBe(false);
  });

  it('marca escolha, vivência, retorno e continuação com termo', async () => {
    const repositorio = abrirRepositorioNovo();
    const escolha = await repositorio.guardarRegistro({
      ...base,
      tipo: 'escolha',
      prazo_retorno: prazo,
      texto: COM_TERMO,
    });
    const retorno = await repositorio.guardarRegistro({
      ...base,
      tipo: 'retorno',
      escolha_id: escolha.registro.id,
      texto: COM_TERMO,
    });
    const vivencia = await repositorio.guardarRegistro({
      ...base,
      texto: COM_TERMO,
    });
    const continuacao = await repositorio.guardarRegistro({
      ...base,
      continuacao_de: vivencia.registro.id,
      texto: COM_TERMO,
    });
    for (const guardado of [escolha, retorno, vivencia, continuacao])
      expect(guardado.registro.alerta_apoio).toBe(true);
  });

  it('a marca não muda o peso nem a bateria', async () => {
    const repositorio = abrirRepositorioNovo();
    const registroComTermo = (
      await repositorio.guardarRegistro({ ...base, texto: COM_TERMO })
    ).registro;
    const registroSemTermo = (await repositorio.guardarRegistro(base)).registro;
    expect(registroComTermo.peso_final).toBe(registroSemTermo.peso_final);
    expect(registroComTermo.nota_emocoes).toBe(registroSemTermo.nota_emocoes);
    expect(registroComTermo.peso_final).not.toBeNull();
    const bateria = (registro: typeof registroComTermo) =>
      bateriaPrincipal(
        [
          {
            dia_local: registro.dia_local,
            peso_final: registro.peso_final!,
            pilares: [],
          },
        ],
        registro.dia_local,
      );
    expect(bateria(registroComTermo)).toEqual(bateria(registroSemTermo));
  });
});

describe('importar analisa o texto de novo (DA-11)', () => {
  it('marca com termo; sem termo ou sem texto não; o arquivo não leva a marca', async () => {
    const origem = abrirRepositorioNovo();
    await origem.guardarRegistro({ ...base, texto: COM_TERMO });
    await origem.guardarRegistro(base);
    await origem.guardarRegistro({ ...base, texto: '  ' });
    const arquivo = await origem.exportarDiario('2026-02-01T12:00:00.000Z');
    expect(JSON.stringify(arquivo)).not.toContain('alerta_apoio');

    const destino = abrirRepositorioNovo();
    await destino.importarArquivo(pelaRede(arquivo));
    const marcas = new Map(
      (await destino.lerDadosDoDiario()).registros.map((registro) => [
        registro.texto,
        registro.alerta_apoio,
      ]),
    );
    expect(marcas.get(COM_TERMO)).toBe(true);
    expect(marcas.get(SEM_TERMO)).toBe(false);
    expect(marcas.get('  ')).toBe(false);
  });
});
