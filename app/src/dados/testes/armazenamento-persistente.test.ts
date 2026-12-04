import { pedirArmazenamentoPersistente } from '../armazenamento-persistente';
import { registrarServiceWorker } from '../registrar-service-worker';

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

const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
afterEach(() => {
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

  it('sem a API, não grava nem lança', async () => {
    for (const nav of [undefined, {}, { storage: {} }]) {
      usarNavigator(nav);
      const repo = repositorioFalso();
      await expect(
        pedirArmazenamentoPersistente(repo as never),
      ).resolves.toBeUndefined();
      expect(repo.gravacoes).toEqual([]);
    }
  });

  it('se o pedido falha, não grava, não lança e não registra no console', async () => {
    const aviso = jest.spyOn(console, 'error').mockImplementation(() => {});
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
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
    expect(aviso).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });

  it('se a gravação falha, não lança', async () => {
    usarNavigator({ storage: { persist: async () => true } });
    await expect(
      pedirArmazenamentoPersistente(repositorioFalso(true) as never),
    ).resolves.toBeUndefined();
  });
});

describe('registrarServiceWorker', () => {
  const ambiente = process.env.NODE_ENV;
  afterEach(() => {
    (process.env as Record<string, string>).NODE_ENV = ambiente as string;
  });
  const producao = () => {
    (process.env as Record<string, string>).NODE_ENV = 'production';
  };

  it('registra /sw.js em produção', async () => {
    const register = jest.fn(async () => ({}));
    usarNavigator({ serviceWorker: { register } });
    producao();
    await expect(registrarServiceWorker()).resolves.toBe(true);
    expect(register).toHaveBeenCalledWith('/sw.js');
  });

  it('fora de produção não registra', async () => {
    const register = jest.fn(async () => ({}));
    usarNavigator({ serviceWorker: { register } });
    await expect(registrarServiceWorker()).resolves.toBe(false);
    expect(register).not.toHaveBeenCalled();
  });

  it('sem suporte ou com falha, devolve false sem lançar', async () => {
    producao();
    usarNavigator({});
    await expect(registrarServiceWorker()).resolves.toBe(false);
    usarNavigator({
      serviceWorker: {
        register: async () => {
          throw new Error('x');
        },
      },
    });
    await expect(registrarServiceWorker()).resolves.toBe(false);
  });
});
