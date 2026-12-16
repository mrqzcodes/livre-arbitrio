import 'fake-indexeddb/auto';
import { criarAvisoEntreAbas } from '../aviso-entre-abas';
import { RepositorioDexie } from '../repositorio-dexie';
import { DiarioApagadoErro, type NovoRegistro } from '../repositorio';
import { CATALOGO } from '@livre-arbitrio/dominio';
import * as avisoDoApp from '../aviso-entre-abas';

const NOME = 'teste-aviso-entre-abas';
/** Espera negativa: dá tempo de uma mensagem indevida chegar. */
const esperar = () => new Promise((resolver) => setTimeout(resolver, 50));
/** Espera positiva: termina quando o ouvinte é chamado. */
const aguardarChamada = (ouvinte: jest.Mock) =>
  new Promise<void>((resolver, rejeitar) => {
    const limite = Date.now() + 2000;
    const conferir = () => {
      if (ouvinte.mock.calls.length > 0) resolver();
      else if (Date.now() > limite) rejeitar(new Error('sem aviso'));
      else setTimeout(conferir, 1);
    };
    conferir();
  });
const canaisAbertos: BroadcastChannel[] = [];
const criarCanal = () => {
  const canal = new BroadcastChannel(NOME);
  canaisAbertos.push(canal);
  return canal;
};

afterEach(() => {
  for (const canal of canaisAbertos.splice(0)) canal.close();
  jest.restoreAllMocks();
});

describe('aviso entre abas', () => {
  it('avisa a outra aba e não a própria', async () => {
    const abaQueApagou = criarAvisoEntreAbas(criarCanal);
    const outraAba = criarAvisoEntreAbas(criarCanal);
    const ouvinteDaQueApagou = jest.fn();
    const ouvinteDaOutra = jest.fn();
    const cancelarA = abaQueApagou.observarDiarioApagado(ouvinteDaQueApagou);
    const cancelarB = outraAba.observarDiarioApagado(ouvinteDaOutra);
    abaQueApagou.avisarDiarioApagado();
    await aguardarChamada(ouvinteDaOutra);
    await esperar();
    expect(ouvinteDaOutra).toHaveBeenCalledTimes(1);
    expect(ouvinteDaQueApagou).not.toHaveBeenCalled();
    cancelarA();
    cancelarB();
  });

  it('avisa mesmo sem ouvinte na aba que apaga, e a própria aba não recebe', async () => {
    const abaQueApagou = criarAvisoEntreAbas(criarCanal);
    const outraAba = criarAvisoEntreAbas(criarCanal);
    const ouvinteDaOutra = jest.fn();
    const cancelar = outraAba.observarDiarioApagado(ouvinteDaOutra);
    abaQueApagou.avisarDiarioApagado();
    await aguardarChamada(ouvinteDaOutra);
    expect(ouvinteDaOutra).toHaveBeenCalledTimes(1);
    cancelar();
  });

  it('cancelar para de receber e fecha o canal na última observação', async () => {
    const abaQueApagou = criarAvisoEntreAbas(criarCanal);
    const outraAba = criarAvisoEntreAbas(criarCanal);
    const ouvinte = jest.fn();
    const outroOuvinte = jest.fn();
    const cancelar = outraAba.observarDiarioApagado(ouvinte);
    const cancelarOutro = outraAba.observarDiarioApagado(outroOuvinte);
    const fechar = jest.spyOn(canaisAbertos[0]!, 'close');
    cancelar();
    expect(fechar).not.toHaveBeenCalled();
    abaQueApagou.avisarDiarioApagado();
    await aguardarChamada(outroOuvinte);
    expect(ouvinte).not.toHaveBeenCalled();
    expect(outroOuvinte).toHaveBeenCalledTimes(1);
    cancelarOutro();
    expect(fechar).toHaveBeenCalledTimes(1);
  });

  it('a mensagem é fixa e não leva conteúdo', async () => {
    const recebidas: unknown[] = [];
    const espiao = new BroadcastChannel(NOME);
    canaisAbertos.push(espiao);
    espiao.onmessage = (evento) => recebidas.push(evento.data);
    criarAvisoEntreAbas(criarCanal).avisarDiarioApagado();
    await new Promise((resolver) => setTimeout(resolver, 50));
    expect(recebidas).toEqual(['diario-apagado']);
  });

  it('mensagem inesperada no canal não chama o ouvinte', async () => {
    const outraAba = criarAvisoEntreAbas(criarCanal);
    const ouvinte = jest.fn();
    const cancelar = outraAba.observarDiarioApagado(ouvinte);
    const emissor = new BroadcastChannel(NOME);
    canaisAbertos.push(emissor);
    emissor.postMessage('outro texto');
    emissor.postMessage({ tipo: 'diario-apagado' });
    emissor.postMessage(null);
    emissor.postMessage('diario-apagado');
    await aguardarChamada(ouvinte);
    await esperar();
    expect(ouvinte).toHaveBeenCalledTimes(1);
    cancelar();
  });

  it('ouvinte que lança não impede os outros', async () => {
    const abaQueApagou = criarAvisoEntreAbas(criarCanal);
    const outraAba = criarAvisoEntreAbas(criarCanal);
    const ouvinteQueLanca = jest.fn(() => {
      throw new Error('falha do ouvinte');
    });
    const ouvinteSeguinte = jest.fn();
    const cancelarPrimeiro = outraAba.observarDiarioApagado(ouvinteQueLanca);
    const cancelarSegundo = outraAba.observarDiarioApagado(ouvinteSeguinte);
    abaQueApagou.avisarDiarioApagado();
    await aguardarChamada(ouvinteSeguinte);
    expect(ouvinteQueLanca).toHaveBeenCalledTimes(1);
    cancelarPrimeiro();
    cancelarSegundo();
  });

  it('observar, cancelar e observar de novo; cancelar duas vezes', async () => {
    const abaQueApagou = criarAvisoEntreAbas(criarCanal);
    const outraAba = criarAvisoEntreAbas(criarCanal);
    const primeiro = jest.fn();
    const cancelarPrimeiro = outraAba.observarDiarioApagado(primeiro);
    cancelarPrimeiro();
    expect(() => cancelarPrimeiro()).not.toThrow();
    const segundo = jest.fn();
    const cancelarSegundo = outraAba.observarDiarioApagado(segundo);
    abaQueApagou.avisarDiarioApagado();
    await aguardarChamada(segundo);
    expect(primeiro).not.toHaveBeenCalled();
    cancelarSegundo();
    expect(() => cancelarSegundo()).not.toThrow();
  });

  it('sem canal disponível nada quebra', () => {
    const semCanal = criarAvisoEntreAbas(() => undefined);
    const cancelar = semCanal.observarDiarioApagado(jest.fn());
    expect(() => semCanal.avisarDiarioApagado()).not.toThrow();
    expect(() => cancelar()).not.toThrow();
    const canalQueFalha = criarAvisoEntreAbas(() => {
      throw new Error('sem suporte');
    });
    expect(() => canalQueFalha.avisarDiarioApagado()).not.toThrow();
    expect(() =>
      canalQueFalha.observarDiarioApagado(jest.fn())(),
    ).not.toThrow();
  });

  it('o módulo do app não abre canal sem window', () => {
    const canalAberto = jest.spyOn(globalThis, 'BroadcastChannel');
    avisoDoApp.avisarDiarioApagado();
    avisoDoApp.observarDiarioApagado(jest.fn())();
    expect(canalAberto).not.toHaveBeenCalled();
  });
});

describe('apagarDiario avisa as outras abas', () => {
  let contador = 0;

  it('avisa depois de apagar', async () => {
    const avisar = jest
      .spyOn(avisoDoApp, 'avisarDiarioApagado')
      .mockImplementation(() => {});
    const repositorio = new RepositorioDexie(`aviso-${contador++}`);
    await repositorio.apagarDiario();
    expect(avisar).toHaveBeenCalledTimes(1);
  });

  it('avisa só depois da transação concluída', async () => {
    const repositorio = new RepositorioDexie(`aviso-${contador++}`);
    await repositorio.guardarRegistro(rascunho);
    let registrosNoAviso = -1;
    let identificadorNoAviso: string | null = null;
    jest.spyOn(avisoDoApp, 'avisarDiarioApagado').mockImplementation(() => {
      void Promise.all([
        repositorio.listarRegistros(),
        repositorio.lerIdentificadorDoDiario(),
      ]).then(([registros, identificador]) => {
        registrosNoAviso = registros.length;
        identificadorNoAviso = identificador;
      });
    });
    await repositorio.apagarDiario();
    await new Promise((resolver) => setTimeout(resolver, 20));
    expect(registrosNoAviso).toBe(0);
    expect(identificadorNoAviso).not.toBeNull();
  });

  it('não avisa se o apagamento falhar', async () => {
    const avisar = jest
      .spyOn(avisoDoApp, 'avisarDiarioApagado')
      .mockImplementation(() => {});
    const repositorio = new RepositorioDexie(`aviso-${contador++}`);
    const banco = (
      repositorio as unknown as { banco: { registro: { clear(): unknown } } }
    ).banco;
    jest
      .spyOn(banco.registro, 'clear')
      .mockImplementation(() => Promise.reject(new Error('falha')));
    await expect(repositorio.apagarDiario()).rejects.toThrow('falha');
    expect(avisar).not.toHaveBeenCalled();
  });
});

const rascunho: NovoRegistro = {
  tipo: 'vivencia',
  texto: 'texto ficticio',
  pilares: [
    {
      pilar: CATALOGO.pilares[0]!.codigo,
      parte: CATALOGO.pilares[0]!.partes[0]!.codigo,
    },
  ],
  emocoes: [{ emocao: CATALOGO.emocoes[0]!.codigo }],
};

describe('identificador do diário', () => {
  let contador = 0;
  let repositorio: RepositorioDexie;
  beforeEach(() => {
    repositorio = new RepositorioDexie(`identificador-${contador++}`);
  });

  it('diário nunca apagado: identificador null; null e undefined gravam', async () => {
    expect(await repositorio.lerIdentificadorDoDiario()).toBeNull();
    await repositorio.guardarRegistro(rascunho, null);
    await repositorio.guardarRegistro(rascunho);
    expect(await repositorio.listarRegistros()).toHaveLength(2);
  });

  it('identificador antigo (ou null) depois de apagar: recusa e nada é gravado', async () => {
    const anterior = await repositorio.lerIdentificadorDoDiario();
    await repositorio.apagarDiario();
    const atual = await repositorio.lerIdentificadorDoDiario();
    expect(atual).toEqual(expect.any(String));
    const erro = await repositorio
      .guardarRegistro(rascunho, anterior)
      .catch((falha: unknown) => falha);
    expect(erro).toBeInstanceOf(DiarioApagadoErro);
    expect((erro as Error).message).toBe('diario_apagado');
    expect((erro as Error).message).not.toContain(rascunho.texto!);
    await expect(
      repositorio.guardarRegistro(rascunho, 'id-antigo'),
    ).rejects.toBeInstanceOf(DiarioApagadoErro);
    expect(await repositorio.listarRegistros()).toEqual([]);
    await repositorio.guardarRegistro(rascunho, atual);
    expect(await repositorio.listarRegistros()).toHaveLength(1);
  });

  it('dois apagamentos seguidos: cada um muda o identificador', async () => {
    await repositorio.apagarDiario();
    const primeiro = await repositorio.lerIdentificadorDoDiario();
    await repositorio.apagarDiario();
    const segundo = await repositorio.lerIdentificadorDoDiario();
    expect(segundo).not.toBe(primeiro);
    await expect(
      repositorio.guardarRegistro(rascunho, primeiro),
    ).rejects.toBeInstanceOf(DiarioApagadoErro);
  });

  it('com o relógio parado, os identificadores diferem e não levam o instante', async () => {
    const instante = new Date(2026, 0, 10, 12, 0);
    const comRelogioParado = new RepositorioDexie(
      `identificador-${contador++}`,
      () => instante,
    );
    await comRelogioParado.apagarDiario();
    const primeiro = await comRelogioParado.lerIdentificadorDoDiario();
    await comRelogioParado.apagarDiario();
    const segundo = await comRelogioParado.lerIdentificadorDoDiario();
    expect(segundo).not.toBe(primeiro);
    const milissegundosEmHexadecimal = instante
      .getTime()
      .toString(16)
      .padStart(12, '0');
    for (const identificador of [primeiro!, segundo!]) {
      expect(identificador.replaceAll('-', '')).not.toContain(
        milissegundosEmHexadecimal,
      );
      expect(identificador.startsWith('00000000-0000-7')).toBe(true);
    }
  });

  it('apagamento que falha mantém o identificador', async () => {
    await repositorio.apagarDiario();
    const antes = await repositorio.lerIdentificadorDoDiario();
    const banco = (
      repositorio as unknown as { banco: { registro: { clear(): unknown } } }
    ).banco;
    jest
      .spyOn(banco.registro, 'clear')
      .mockImplementation(() => Promise.reject(new Error('falha')));
    await expect(repositorio.apagarDiario()).rejects.toThrow('falha');
    expect(await repositorio.lerIdentificadorDoDiario()).toBe(antes);
    jest.restoreAllMocks();
    await repositorio.guardarRegistro(rascunho, antes);
  });

  it('não vai no arquivo exportado e a importação não o aceita nem o altera', async () => {
    await repositorio.guardarRegistro(rascunho);
    await repositorio.apagarDiario();
    await repositorio.guardarRegistro(rascunho);
    const identificador = await repositorio.lerIdentificadorDoDiario();
    const arquivo = await repositorio.exportarDiario(
      '2026-01-31T10:00:00.000Z',
    );
    expect(arquivo.dados.preferencias).toEqual([]);
    expect(JSON.stringify(arquivo)).not.toContain(identificador!);
    const comChaveIntrusa = {
      ...arquivo,
      dados: {
        ...arquivo.dados,
        preferencias: [{ chave: 'diario_id', valor: 'id-do-arquivo' }],
      },
    };
    await repositorio.importarArquivo(comChaveIntrusa);
    expect(await repositorio.lerIdentificadorDoDiario()).toBe(identificador);
    const outro = new RepositorioDexie(`identificador-${contador++}`);
    await outro.importarArquivo(comChaveIntrusa);
    expect(await outro.lerIdentificadorDoDiario()).toBeNull();
    await expect(
      repositorio.gravarPreferencia('diario_id' as never, 'x'),
    ).rejects.toThrow();
  });
});
