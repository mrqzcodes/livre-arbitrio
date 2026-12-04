import { createElement } from 'react';
import { act, create } from 'react-test-renderer';
import type { RegistroCompleto } from '../repositorio';
import type { FonteDeRegistros } from '../bateria-principal';
import { repositorioDoApp } from '../repositorio-do-app';
import { diaLocalDe } from '../dia-local';
import {
  useBateriaPrincipal,
  type EstadoBateriaPrincipal,
} from '../use-bateria-principal';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('../repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: jest.fn(() => () => {}) },
}));

function registroCom(peso_final: number) {
  return {
    registro: { dia_local: diaLocalDe(new Date()), peso_final },
    pilares: [],
    emocoes: [],
  } as unknown as RegistroCompleto;
}

type Ouvinte = (r: RegistroCompleto[]) => void;

function fonteFalsa() {
  let ouvinte: Ouvinte = () => {};
  let falhar: (e: unknown) => void = () => {};
  const desmontar = jest.fn();
  const observarRegistros = jest.fn((o: Ouvinte, f?: (e: unknown) => void) => {
    ouvinte = o;
    falhar = f ?? (() => {});
    return desmontar;
  });
  const fonte: FonteDeRegistros = { observarRegistros };
  return {
    fonte,
    observarRegistros,
    desmontar,
    emitir: (r: RegistroCompleto[]) => ouvinte(r),
    falhar: (e: unknown) => falhar(e),
  };
}

async function montar(fonte?: FonteDeRegistros) {
  const ultimo: { atual?: EstadoBateriaPrincipal } = {};
  const Teste = () => {
    ultimo.atual = useBateriaPrincipal(fonte);
    return null;
  };
  let r!: ReturnType<typeof create>;
  await act(async () => {
    r = create(createElement(Teste));
  });
  return {
    ultimo,
    desmontar: () => act(async () => r.unmount()),
    renderizar: () => act(async () => r.update(createElement(Teste))),
  };
}

/**
 * Espia o console antes de montar. O react-test-renderer avisa a depreciação
 * em console.error ao criar; só essa mensagem é ignorada na conferência.
 */
function espiarConsole() {
  const espioes = (['log', 'warn', 'error'] as const).map((m) =>
    jest.spyOn(console, m).mockImplementation(() => {}),
  );
  return () =>
    espioes
      .flatMap((e) => e.mock.calls)
      .filter(
        (c) => !String(c[0]).includes('react-test-renderer is deprecated'),
      );
}

describe('useBateriaPrincipal', () => {
  afterEach(() => jest.restoreAllMocks());

  it('carregando, depois valor sem registros', async () => {
    const f = fonteFalsa();
    const { ultimo } = await montar(f.fonte);
    expect(ultimo.atual).toEqual({ estado: 'carregando' });
    await act(async () => f.emitir([]));
    expect(ultimo.atual).toEqual({ estado: 'valor', valor: 'sem-valor' });
  });

  it('valor com leve e pesado', async () => {
    const f = fonteFalsa();
    const { ultimo } = await montar(f.fonte);
    await act(async () => f.emitir([registroCom(50)]));
    expect(ultimo.atual).toEqual({
      estado: 'valor',
      valor: { leve: expect.any(Number), pesado: expect.any(Number) },
    });
  });

  it('falha na fonte vira falha, sem console', async () => {
    const f = fonteFalsa();
    const chamadas = espiarConsole();
    const { ultimo } = await montar(f.fonte);
    await act(async () => f.falhar(new Error('texto fictício')));
    expect(ultimo.atual).toEqual({ estado: 'falha' });
    expect(chamadas()).toEqual([]);
  });

  it('exceção no cálculo vira falha, sem console', async () => {
    const f = fonteFalsa();
    const chamadas = espiarConsole();
    const { ultimo } = await montar(f.fonte);
    await act(async () => f.emitir([registroCom(150)]));
    expect(ultimo.atual).toEqual({ estado: 'falha' });
    expect(chamadas()).toEqual([]);
  });

  it('valor depois falha', async () => {
    const f = fonteFalsa();
    const { ultimo } = await montar(f.fonte);
    await act(async () => f.emitir([]));
    await act(async () => f.falhar(new Error('x')));
    expect(ultimo.atual).toEqual({ estado: 'falha' });
  });

  it('fonte estável não reinscreve a cada renderização', async () => {
    const f = fonteFalsa();
    const { renderizar } = await montar(f.fonte);
    await renderizar();
    await act(async () => f.emitir([]));
    await renderizar();
    expect(f.observarRegistros).toHaveBeenCalledTimes(1);
  });

  it('cancela a inscrição ao desmontar', async () => {
    const f = fonteFalsa();
    const { desmontar } = await montar(f.fonte);
    expect(f.desmontar).not.toHaveBeenCalled();
    await desmontar();
    expect(f.desmontar).toHaveBeenCalledTimes(1);
  });

  it('sem argumento usa repositorioDoApp', async () => {
    const { ultimo } = await montar(undefined);
    expect(ultimo.atual).toEqual({ estado: 'carregando' });
    expect(repositorioDoApp.observarRegistros).toHaveBeenCalledTimes(1);
  });
});
