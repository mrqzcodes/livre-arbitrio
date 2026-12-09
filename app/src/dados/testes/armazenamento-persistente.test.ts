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
  for (const e of espioes) expect(e).not.toHaveBeenCalled();
}

const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
afterEach(() => {
  jest.restoreAllMocks();
  if (original) Object.defineProperty(globalThis, 'navigator', original);
  else delete (globalThis as { navigator?: unknown }).navigator;
});

describe('pedirArmazenamentoPersistente', () => {
  it.each([true, false])('grava o resultado %s do pedido', async (r) => {
    const persist = jest.fn(async () => r);
    usarNavigator({ storage: { persist } });
    const repo = repositorioFalso();
    await pedirArmazenamentoPersistente(repo as never);
    expect(persist).toHaveBeenCalledTimes(1);
    expect(repo.gravacoes).toEqual([['armazenamento_persistente', r]]);
  });

  it.each([
    ['navigator indefinido', undefined],
    ['sem storage', {}],
    ['sem persist', { storage: {} }],
  ])('sem a API (%s), não grava nem lança', async (_nome, nav) => {
    usarNavigator(nav);
    const repo = repositorioFalso();
    await expect(
      pedirArmazenamentoPersistente(repo as never),
    ).resolves.toBeUndefined();
    expect(repo.gravacoes).toEqual([]);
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
    const repo = repositorioFalso();
    await expect(
      pedirArmazenamentoPersistente(repo as never),
    ).resolves.toBeUndefined();
    expect(repo.gravacoes).toEqual([]);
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
