import 'fake-indexeddb/auto';
import { CATALOGO } from '@livre-arbitrio/dominio';
import Dexie from 'dexie';
import { RepositorioDexie } from '../repositorio-dexie';
import type { NovoRegistro, RegistroCompleto } from '../repositorio';

const [primeiroPilar, segundoPilar] = CATALOGO.pilares;
const primeiraParte = primeiroPilar!.partes[0]!.codigo;
const segundaParte = segundoPilar!.partes[0]!.codigo;
const [primeiraEmocao, segundaEmocao] = CATALOGO.emocoes;

const registroBase: NovoRegistro = {
  tipo: 'vivencia',
  texto: 'texto ficticio',
  pilares: [
    { pilar: segundoPilar!.codigo, parte: segundaParte },
    { pilar: primeiroPilar!.codigo, parte: primeiraParte },
  ],
  emocoes: [
    { emocao: segundaEmocao!.codigo },
    { emocao: primeiraEmocao!.codigo },
  ],
};

let relogio = new Date(2026, 0, 10, 12, 0);
let repositorio: RepositorioDexie;
let contador = 0;
let nomeDoBanco = '';

beforeEach(() => {
  relogio = new Date(2026, 0, 10, 12, 0);
  nomeDoBanco = `listar-${contador++}`;
  repositorio = new RepositorioDexie(nomeDoBanco, () => relogio);
});
afterEach(() => {
  jest.restoreAllMocks();
  repositorio.fechar();
});

/** Conta as buscas feitas ao banco (armazém e índice) durante `leitura`. */
async function contarBuscas(leitura: () => Promise<unknown>): Promise<number> {
  let buscas = 0;
  const metodos = [
    'get',
    'getAll',
    'getKey',
    'getAllKeys',
    'count',
    'openCursor',
    'openKeyCursor',
  ] as const;
  for (const prototipo of [IDBObjectStore.prototype, IDBIndex.prototype]) {
    for (const metodo of metodos) {
      const original = (
        prototipo as unknown as Record<
          string,
          (...argumentos: unknown[]) => unknown
        >
      )[metodo]!;
      jest
        .spyOn(prototipo as never, metodo as never)
        .mockImplementation(function (this: unknown, ...argumentos: unknown[]) {
          buscas += 1;
          return original.apply(this, argumentos);
        } as never);
    }
  }
  await leitura();
  jest.restoreAllMocks();
  return buscas;
}

async function guardarVarios(quantidade: number): Promise<void> {
  for (let posicao = 0; posicao < quantidade; posicao++) {
    relogio = new Date(2026, 0, 10, 12, 0, posicao);
    await repositorio.guardarRegistro(registroBase);
  }
}

describe('listarRegistros', () => {
  it('a quantidade de buscas nao depende da quantidade de registros', async () => {
    await guardarVarios(5);
    const buscasComCinco = await contarBuscas(() =>
      repositorio.listarRegistros(),
    );
    await guardarVarios(45);
    const buscasComCinquenta = await contarBuscas(() =>
      repositorio.listarRegistros(),
    );
    expect(buscasComCinco).toBeGreaterThan(0);
    expect(buscasComCinquenta).toBe(buscasComCinco);
  });

  it('ordena por criado_em do mais novo ao mais antigo, com pilares e emocoes na ordem do catalogo', async () => {
    await guardarVarios(3);
    const lista = await repositorio.listarRegistros();
    const instantes = lista.map(({ registro }) => registro.criado_em);
    expect(instantes).toEqual([...instantes].sort().reverse());
    for (const completo of lista) {
      expect(completo.pilares.map(({ pilar }) => pilar)).toEqual([
        primeiroPilar!.codigo,
        segundoPilar!.codigo,
      ]);
      expect(completo.emocoes.map(({ emocao }) => emocao)).toEqual([
        primeiraEmocao!.codigo,
        segundaEmocao!.codigo,
      ]);
    }
  });

  it('empate em criado_em mantem a mesma ordem da busca por indice', async () => {
    const primeiro = await repositorio.guardarRegistro(registroBase);
    const segundo = await repositorio.guardarRegistro(registroBase);
    const ids = (await repositorio.listarRegistros()).map(
      ({ registro }) => registro.id,
    );
    expect(ids).toEqual(
      [segundo.registro.id, primeiro.registro.id].sort().reverse(),
    );
  });

  it('registro sem pilar ou sem emocao continua na lista', async () => {
    const guardado = await repositorio.guardarRegistro(registroBase);
    const banco = (
      repositorio as unknown as {
        banco: {
          registro_pilar: { clear(): Promise<void> };
          registro_emocao: { clear(): Promise<void> };
        };
      }
    ).banco;
    await banco.registro_pilar.clear();
    await banco.registro_emocao.clear();
    const lista = await repositorio.listarRegistros();
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({
      registro: { id: guardado.registro.id },
      pilares: [],
      emocoes: [],
    });
  });

  it('erro de leitura chega a quem chama sem conteudo de registro', async () => {
    await repositorio.guardarRegistro({
      ...registroBase,
      texto: 'segredo-ficticio',
    });
    const registrar = jest.spyOn(console, 'error').mockImplementation(() => {});
    repositorio.fechar();
    const erro = await repositorio.listarRegistros().then(
      () => undefined,
      (falha: unknown) => falha,
    );
    expect(erro).toBeDefined();
    expect(String(erro)).not.toContain('segredo-ficticio');
    expect(JSON.stringify(registrar.mock.calls)).not.toContain(
      'segredo-ficticio',
    );
  });
});

describe('observarRegistros', () => {
  const esperarLista = (recebidas: RegistroCompleto[][], tamanho: number) =>
    new Promise<void>((resolver, rejeitar) => {
      const inicio = Date.now();
      const conferir = () => {
        if (recebidas[recebidas.length - 1]?.length === tamanho) resolver();
        else if (Date.now() - inicio > 3000) rejeitar(new Error('sem aviso'));
        else setTimeout(conferir, 10);
      };
      conferir();
    });

  it('avisa quando um registro e guardado e quando e apagado', async () => {
    const recebidas: RegistroCompleto[][] = [];
    const cancelar = repositorio.observarRegistros((lista) =>
      recebidas.push(lista),
    );
    await esperarLista(recebidas, 0);
    const guardado = await repositorio.guardarRegistro(registroBase);
    await esperarLista(recebidas, 1);
    await repositorio.apagarRegistro(guardado.registro.id);
    await esperarLista(recebidas, 0);
    cancelar();
  });

  it('avisa quando o diario e importado', async () => {
    await guardarVarios(2);
    const arquivo = await repositorio.exportarDiario(relogio.toISOString());
    await repositorio.apagarDiario();
    const recebidas: RegistroCompleto[][] = [];
    const cancelar = repositorio.observarRegistros((lista) =>
      recebidas.push(lista),
    );
    await esperarLista(recebidas, 0);
    await repositorio.importarArquivo(arquivo);
    await esperarLista(recebidas, 2);
    cancelar();
  });

  it('tres observadores abertos juntos leem o diario uma vez so, com os mesmos valores', async () => {
    await guardarVarios(3);
    const leitura = jest.spyOn(repositorio, 'listarRegistros');
    const recebidas: RegistroCompleto[][][] = [[], [], []];
    const cancelar = recebidas.map((lista) =>
      repositorio.observarRegistros((registros) => lista.push(registros)),
    );
    await Promise.all(recebidas.map((lista) => esperarLista(lista, 3)));
    expect(leitura).toHaveBeenCalledTimes(1);
    expect(recebidas[1]![0]).toEqual(recebidas[0]![0]);
    expect(recebidas[2]![0]).toEqual(recebidas[0]![0]);
    // Quem chega depois recebe o último valor sem nova leitura.
    const tardios: RegistroCompleto[][] = [];
    const cancelarTardio = repositorio.observarRegistros((registros) =>
      tardios.push(registros),
    );
    await esperarLista(tardios, 3);
    expect(leitura).toHaveBeenCalledTimes(1);
    cancelarTardio();
    cancelar.forEach((cancelarUm) => cancelarUm());
  });

  it('apagar o diario chega a todos e, sem observadores, nada fica em memoria', async () => {
    await guardarVarios(2);
    const leitura = jest.spyOn(repositorio, 'listarRegistros');
    const primeira: RegistroCompleto[][] = [];
    const segunda: RegistroCompleto[][] = [];
    const cancelarPrimeira = repositorio.observarRegistros((lista) =>
      primeira.push(lista),
    );
    const cancelarSegunda = repositorio.observarRegistros((lista) =>
      segunda.push(lista),
    );
    await esperarLista(primeira, 2);
    await repositorio.apagarDiario();
    await esperarLista(primeira, 0);
    await esperarLista(segunda, 0);
    cancelarPrimeira();
    cancelarSegunda();
    // Nova inscricao depois de todos sairem: le de novo, nao reusa a copia.
    const chamadasAntes = leitura.mock.calls.length;
    const depois: RegistroCompleto[][] = [];
    const cancelarDepois = repositorio.observarRegistros((lista) =>
      depois.push(lista),
    );
    await esperarLista(depois, 0);
    expect(leitura.mock.calls.length).toBe(chamadasAntes + 1);
    cancelarDepois();
  });

  const inscreverGuardandoEntregas = (
    observador: RepositorioDexie,
    entregas: RegistroCompleto[][],
  ) => observador.observarRegistros((lista) => entregas.push(lista));
  const tamanhosDistintos = (entregas: RegistroCompleto[][]) =>
    new Set(entregas.map((lista) => lista.length));
  const esperar = (milissegundos: number) =>
    new Promise((resolver) => setTimeout(resolver, milissegundos));

  it.each([
    ['na mesma instancia', false],
    ['em outra instancia sobre o mesmo banco', true],
  ])(
    'quem se inscreve depois de apagar o diario recebe so a lista vazia, %s',
    async (_nome, outraInstancia) => {
      await guardarVarios(2);
      const antigos: RegistroCompleto[][] = [];
      const cancelarAntigo = inscreverGuardandoEntregas(repositorio, antigos);
      await esperarLista(antigos, 2);
      const escritor = outraInstancia
        ? new RepositorioDexie(nomeDoBanco, () => relogio)
        : repositorio;
      await escritor.apagarDiario();
      const novos: RegistroCompleto[][] = [];
      const cancelarNovo = inscreverGuardandoEntregas(repositorio, novos);
      await esperarLista(novos, 0);
      await esperar(50);
      // Entrega repetida do mesmo valor é aceita; leitura anterior à gravação, não.
      expect(tamanhosDistintos(novos)).toEqual(new Set([0]));
      cancelarAntigo();
      cancelarNovo();
      if (outraInstancia) escritor.fechar();
    },
  );

  it('quem se inscreve depois de guardar recebe o registro novo, nunca a copia anterior', async () => {
    await guardarVarios(1);
    const antigos: RegistroCompleto[][] = [];
    const cancelarAntigo = inscreverGuardandoEntregas(repositorio, antigos);
    await esperarLista(antigos, 1);
    await guardarVarios(1);
    await repositorio.guardarRegistro(registroBase);
    const novos: RegistroCompleto[][] = [];
    const cancelarNovo = inscreverGuardandoEntregas(repositorio, novos);
    await esperarLista(novos, 3);
    await esperar(50);
    // Entrega repetida do mesmo valor é aceita; leitura anterior à gravação, não.
    expect(tamanhosDistintos(novos)).toEqual(new Set([3]));
    cancelarAntigo();
    cancelarNovo();
  });

  it('quem se inscreve depois de importar recebe o diario importado, nunca a copia anterior', async () => {
    await guardarVarios(2);
    const arquivo = await repositorio.exportarDiario(relogio.toISOString());
    await repositorio.apagarDiario();
    const antigos: RegistroCompleto[][] = [];
    const cancelarAntigo = inscreverGuardandoEntregas(repositorio, antigos);
    await esperarLista(antigos, 0);
    await repositorio.importarArquivo(arquivo);
    const novos: RegistroCompleto[][] = [];
    const cancelarNovo = inscreverGuardandoEntregas(repositorio, novos);
    await esperarLista(novos, 2);
    await esperar(50);
    // Entrega repetida do mesmo valor é aceita; leitura anterior à gravação, não.
    expect(tamanhosDistintos(novos)).toEqual(new Set([2]));
    cancelarAntigo();
    cancelarNovo();
  });

  it('observador cancelado durante a notificacao nao recebe a leitura', async () => {
    await guardarVarios(1);
    const recebidasPelaSegunda: RegistroCompleto[][] = [];
    let cancelarSegunda: () => void = () => {};
    const cancelarPrimeira = repositorio.observarRegistros(() =>
      cancelarSegunda(),
    );
    cancelarSegunda = repositorio.observarRegistros((lista) =>
      recebidasPelaSegunda.push(lista),
    );
    await esperar(200);
    expect(recebidasPelaSegunda).toEqual([]);
    cancelarPrimeira();
  });

  it('falha chega aos dois observadores e a assinatura seguinte le de novo', async () => {
    const leitura = jest
      .spyOn(repositorio, 'listarRegistros')
      .mockImplementationOnce(() => Promise.reject(new Error('falha')));
    const falhas: unknown[] = [];
    repositorio.observarRegistros(jest.fn(), (erro) => falhas.push(erro));
    repositorio.observarRegistros(jest.fn(), (erro) => falhas.push(erro));
    await esperar(100);
    expect(falhas).toHaveLength(2);
    const chamadasAntes = leitura.mock.calls.length;
    const depois: RegistroCompleto[][] = [];
    const cancelar = inscreverGuardandoEntregas(repositorio, depois);
    await esperarLista(depois, 0);
    expect(leitura.mock.calls.length).toBeGreaterThan(chamadasAntes);
    cancelar();
  });

  it.each([
    [
      'preferencia',
      async () => {},
      () => repositorio.gravarPreferencia('boas_vindas_vista', true),
    ],
    [
      'pedido de retorno',
      async () =>
        (
          await repositorio.guardarRegistro({
            ...registroBase,
            tipo: 'escolha',
            prazo_retorno: CATALOGO.prazos[0]!.codigo,
          })
        ).registro.id,
      (escolhaId: string) => repositorio.marcarAgoraNao(escolhaId),
    ],
  ])(
    'gravar %s nao deixa quem se inscreve depois sem a lista',
    async (_nome, preparar, gravar) => {
      const escolhaId = (await preparar()) as string;
      const antigos: RegistroCompleto[][] = [];
      const cancelarAntigo = inscreverGuardandoEntregas(repositorio, antigos);
      await esperarLista(antigos, escolhaId ? 1 : 0);
      await gravar(escolhaId);
      await esperar(50);
      const novos: RegistroCompleto[][] = [];
      const cancelarNovo = inscreverGuardandoEntregas(repositorio, novos);
      await esperarLista(novos, escolhaId ? 1 : 0);
      cancelarAntigo();
      cancelarNovo();
    },
  );

  it('o ouvinte de storagemutated sai na falha, no ultimo cancelamento e em fechar()', async () => {
    const sair = jest.spyOn(Dexie.on.storagemutated, 'unsubscribe');
    // O próprio liveQuery também sai do evento; conta só o ouvinte do repositório.
    const saidas = () =>
      sair.mock.calls.filter(([ouvinte]) =>
        String(ouvinte).includes('ultimaLeitura'),
      ).length;
    const cancelar = repositorio.observarRegistros(jest.fn());
    cancelar();
    expect(saidas()).toBe(1);

    jest
      .spyOn(repositorio, 'listarRegistros')
      .mockImplementationOnce(() => Promise.reject(new Error('falha')));
    repositorio.observarRegistros(jest.fn(), jest.fn());
    await esperar(100);
    expect(saidas()).toBe(2);

    repositorio.observarRegistros(jest.fn());
    repositorio.fechar();
    expect(saidas()).toBe(3);
  });
});
