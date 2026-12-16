import { registrarServiceWorker } from '../registrar-service-worker';

function usarNavigator(valor: unknown) {
  Object.defineProperty(globalThis, 'navigator', {
    value: valor,
    configurable: true,
    writable: true,
  });
}

function usarAmbiente(valor: string) {
  (process.env as Record<string, string>).NODE_ENV = valor;
}

function espiarConsole() {
  return (['error', 'warn', 'log', 'info'] as const).map((metodo) =>
    jest.spyOn(console, metodo).mockImplementation(() => {}),
  );
}

const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
const ambiente = process.env.NODE_ENV;

afterEach(() => {
  jest.restoreAllMocks();
  usarAmbiente(ambiente as string);
  if (original) Object.defineProperty(globalThis, 'navigator', original);
  else delete (globalThis as { navigator?: unknown }).navigator;
});

describe('registrarServiceWorker', () => {
  it('registra /sw.js em produção', async () => {
    const register = jest.fn(async () => ({}));
    usarNavigator({ serviceWorker: { register } });
    usarAmbiente('production');
    await expect(registrarServiceWorker()).resolves.toBe(true);
    expect(register).toHaveBeenCalledWith('/sw.js');
  });

  it.each(['development', 'test'])(
    'com NODE_ENV=%s não registra',
    async (ambienteDeExecucao) => {
      const register = jest.fn(async () => ({}));
      usarNavigator({ serviceWorker: { register } });
      usarAmbiente(ambienteDeExecucao);
      await expect(registrarServiceWorker()).resolves.toBe(false);
      expect(register).not.toHaveBeenCalled();
    },
  );

  it('sem suporte, devolve false', async () => {
    usarAmbiente('production');
    usarNavigator({});
    await expect(registrarServiceWorker()).resolves.toBe(false);
  });

  it('com navigator indefinido, devolve false sem lançar', async () => {
    usarAmbiente('production');
    usarNavigator(undefined);
    await expect(registrarServiceWorker()).resolves.toBe(false);
  });

  it('se o registro falha, devolve false sem lançar nem registrar no console', async () => {
    const espioes = espiarConsole();
    usarAmbiente('production');
    usarNavigator({
      serviceWorker: {
        register: async () => {
          throw new Error('x');
        },
      },
    });
    await expect(registrarServiceWorker()).resolves.toBe(false);
    for (const espiao of espioes) expect(espiao).not.toHaveBeenCalled();
  });
});
