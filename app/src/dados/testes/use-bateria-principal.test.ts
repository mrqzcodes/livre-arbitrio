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

type Ouvinte = (registros: RegistroCompleto[]) => void;

function fonteFalsa() {
  let ouvinte: Ouvinte = () => {};
  let falhar: (erro: unknown) => void = () => {};
  const desmontar = jest.fn();
  const observarRegistros = jest.fn(
    (novoOuvinte: Ouvinte, aoFalhar?: (erro: unknown) => void) => {
      ouvinte = novoOuvinte;
      falhar = aoFalhar ?? (() => {});
      return desmontar;
    },
  );
  const fonte: FonteDeRegistros = { observarRegistros };
  return {
    fonte,
    observarRegistros,
    desmontar,
    emitir: (registros: RegistroCompleto[]) => ouvinte(registros),
    falhar: (erro: unknown) => falhar(erro),
  };
}

async function montar(fonte?: FonteDeRegistros) {
  const ultimo: { atual?: EstadoBateriaPrincipal } = {};
  const Teste = () => {
    ultimo.atual = useBateriaPrincipal(fonte);
    return null;
  };
  let renderizador!: ReturnType<typeof create>;
  await act(async () => {
    renderizador = create(createElement(Teste));
  });
  return {
    ultimo,
    desmontar: () => act(async () => renderizador.unmount()),
    renderizar: () =>
      act(async () => renderizador.update(createElement(Teste))),
  };
}

/**
 * Espia o console antes de montar. O react-test-renderer avisa a depreciação
 * em console.error ao criar; só essa mensagem é ignorada na conferência.
 */
function espiarConsole() {
  const espioes = (['log', 'warn', 'error'] as const).map((metodo) =>
    jest.spyOn(console, metodo).mockImplementation(() => {}),
  );
  return () =>
    espioes
      .flatMap((espiao) => espiao.mock.calls)
      .filter(
        (chamada) =>
          !String(chamada[0]).includes('react-test-renderer is deprecated'),
      );
}

describe('useBateriaPrincipal', () => {
  afterEach(() => jest.restoreAllMocks());

  it('carregando, depois valor sem registros', async () => {
    const fonteDeTeste = fonteFalsa();
    const { ultimo } = await montar(fonteDeTeste.fonte);
    expect(ultimo.atual).toEqual({ estado: 'carregando' });
    await act(async () => fonteDeTeste.emitir([]));
    expect(ultimo.atual).toEqual({ estado: 'valor', valor: 'sem-valor' });
  });

  it('valor com leve e pesado', async () => {
    const fonteDeTeste = fonteFalsa();
    const { ultimo } = await montar(fonteDeTeste.fonte);
    await act(async () => fonteDeTeste.emitir([registroCom(50)]));
    expect(ultimo.atual).toEqual({
      estado: 'valor',
      valor: { leve: expect.any(Number), pesado: expect.any(Number) },
    });
  });

  it('falha na fonte vira falha, sem console', async () => {
    const fonteDeTeste = fonteFalsa();
    const chamadas = espiarConsole();
    const { ultimo } = await montar(fonteDeTeste.fonte);
    await act(async () => fonteDeTeste.falhar(new Error('texto fictício')));
    expect(ultimo.atual).toEqual({ estado: 'falha' });
    expect(chamadas()).toEqual([]);
  });

  it('exceção no cálculo vira falha, sem console', async () => {
    const fonteDeTeste = fonteFalsa();
    const chamadas = espiarConsole();
    const { ultimo } = await montar(fonteDeTeste.fonte);
    await act(async () => fonteDeTeste.emitir([registroCom(150)]));
    expect(ultimo.atual).toEqual({ estado: 'falha' });
    expect(chamadas()).toEqual([]);
  });

  it('valor depois falha', async () => {
    const fonteDeTeste = fonteFalsa();
    const { ultimo } = await montar(fonteDeTeste.fonte);
    await act(async () => fonteDeTeste.emitir([]));
    await act(async () => fonteDeTeste.falhar(new Error('x')));
    expect(ultimo.atual).toEqual({ estado: 'falha' });
  });

  it('fonte estável não reinscreve a cada renderização', async () => {
    const fonteDeTeste = fonteFalsa();
    const { renderizar } = await montar(fonteDeTeste.fonte);
    await renderizar();
    await act(async () => fonteDeTeste.emitir([]));
    await renderizar();
    expect(fonteDeTeste.observarRegistros).toHaveBeenCalledTimes(1);
  });

  it('cancela a inscrição ao desmontar', async () => {
    const fonteDeTeste = fonteFalsa();
    const { desmontar } = await montar(fonteDeTeste.fonte);
    expect(fonteDeTeste.desmontar).not.toHaveBeenCalled();
    await desmontar();
    expect(fonteDeTeste.desmontar).toHaveBeenCalledTimes(1);
  });

  it('sem argumento usa repositorioDoApp', async () => {
    const { ultimo } = await montar(undefined);
    expect(ultimo.atual).toEqual({ estado: 'carregando' });
    expect(repositorioDoApp.observarRegistros).toHaveBeenCalledTimes(1);
  });
});
