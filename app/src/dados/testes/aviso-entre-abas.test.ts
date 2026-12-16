import 'fake-indexeddb/auto';
import { criarAvisoEntreAbas } from '../aviso-entre-abas';
import { RepositorioDexie } from '../repositorio-dexie';
import * as avisoDoApp from '../aviso-entre-abas';

const NOME = 'teste-aviso-entre-abas';
const esperar = () => new Promise((resolver) => setTimeout(resolver, 50));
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
    await esperar();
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
    await esperar();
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
    await esperar();
    expect(recebidas).toEqual(['diario-apagado']);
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
