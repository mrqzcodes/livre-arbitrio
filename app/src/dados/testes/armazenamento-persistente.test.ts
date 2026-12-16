import { pedirArmazenamentoPersistente } from '../armazenamento-persistente';

type Gravacao = [string, unknown];

function repositorioFalso(falha = false) {
  const gravacoes: Gravacao[] = [];
  return {
    gravacoes,
    gravarPreferencia: async (chave: string, valor: unknown) => {
      if (falha) throw new Error('falha');
      gravacoes.push([chave, valor]);
    },
  };
}

function usarNavigator(valor: unknown) {
  Object.defineProperty(globalThis, 'navigator', {
    value: valor,
    configurable: true,
    writable: true,
  });
}

function espiarConsole() {
  return (['error', 'warn', 'log', 'info'] as const).map((metodo) =>
    jest.spyOn(console, metodo).mockImplementation(() => {}),
  );
}

function semRegistroNoConsole(espioes: jest.SpyInstance[]) {
  for (const espiao of espioes) expect(espiao).not.toHaveBeenCalled();
}

const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
afterEach(() => {
  jest.restoreAllMocks();
  if (original) Object.defineProperty(globalThis, 'navigator', original);
  else delete (globalThis as { navigator?: unknown }).navigator;
});

describe('pedirArmazenamentoPersistente', () => {
  it.each([true, false])(
    'grava o resultado %s do pedido',
    async (resultado) => {
      const persist = jest.fn(async () => resultado);
      usarNavigator({ storage: { persist } });
      const repositorio = repositorioFalso();
      await pedirArmazenamentoPersistente(repositorio as never);
      expect(persist).toHaveBeenCalledTimes(1);
      expect(repositorio.gravacoes).toEqual([
        ['armazenamento_persistente', resultado],
      ]);
    },
  );

  it.each([
    ['navigator indefinido', undefined],
    ['sem storage', {}],
    ['sem persist', { storage: {} }],
  ])('sem a API (%s), não grava nem lança', async (_nome, navegador) => {
    usarNavigator(navegador);
    const repositorio = repositorioFalso();
    await expect(
      pedirArmazenamentoPersistente(repositorio as never),
    ).resolves.toBeUndefined();
    expect(repositorio.gravacoes).toEqual([]);
  });

  it('se o pedido falha, não grava, não lança e não registra no console', async () => {
    const espioes = espiarConsole();
    usarNavigator({
      storage: {
        persist: async () => {
          throw new Error('negado');
        },
      },
    });
    const repositorio = repositorioFalso();
    await expect(
      pedirArmazenamentoPersistente(repositorio as never),
    ).resolves.toBeUndefined();
    expect(repositorio.gravacoes).toEqual([]);
    semRegistroNoConsole(espioes);
  });

  it('se a gravação falha, não lança nem registra no console', async () => {
    const espioes = espiarConsole();
    usarNavigator({ storage: { persist: async () => true } });
    await expect(
      pedirArmazenamentoPersistente(repositorioFalso(true) as never),
    ).resolves.toBeUndefined();
    semRegistroNoConsole(espioes);
  });
});
