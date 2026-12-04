import { createElement } from 'react';
import { act, create } from 'react-test-renderer';
import type { RegistroCompleto } from '../repositorio';
import type { FonteDeRegistros } from '../bateria-principal';
import {
  useBateriaPrincipal,
  type EstadoBateriaPrincipal,
} from '../use-bateria-principal';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

type Ouvinte = (r: RegistroCompleto[]) => void;

function fonteFalsa() {
  let ouvinte: Ouvinte = () => {};
  let falhar: (e: unknown) => void = () => {};
  const observarRegistros = jest.fn((o: Ouvinte, f?: (e: unknown) => void) => {
    ouvinte = o;
    falhar = f ?? (() => {});
    return () => {};
  });
  const fonte: FonteDeRegistros = { observarRegistros };
  return {
    fonte,
    observarRegistros,
    emitir: (r: RegistroCompleto[]) => ouvinte(r),
    falhar: (e: unknown) => falhar(e),
  };
}

async function montar(fonte: FonteDeRegistros) {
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
    renderizar: () => act(async () => r.update(createElement(Teste))),
  };
}

describe('useBateriaPrincipal', () => {
  it('carregando, depois valor', async () => {
    const f = fonteFalsa();
    const { ultimo } = await montar(f.fonte);
    expect(ultimo.atual).toEqual({ estado: 'carregando' });
    await act(async () => f.emitir([]));
    expect(ultimo.atual).toEqual({ estado: 'valor', valor: 'sem-valor' });
  });

  it('falha na fonte vira estado falha, sem console', async () => {
    const f = fonteFalsa();
    const { ultimo } = await montar(f.fonte);
    const espioes = (['log', 'warn', 'error'] as const).map((m) =>
      jest.spyOn(console, m).mockImplementation(() => {}),
    );
    await act(async () => f.falhar(new Error('texto fictício')));
    expect(ultimo.atual).toEqual({ estado: 'falha' });
    espioes.forEach((e) => {
      expect(e).not.toHaveBeenCalled();
      e.mockRestore();
    });
  });

  it('fonte estável não reinscreve a cada renderização', async () => {
    const f = fonteFalsa();
    const { renderizar } = await montar(f.fonte);
    await renderizar();
    await act(async () => f.emitir([]));
    await renderizar();
    expect(f.observarRegistros).toHaveBeenCalledTimes(1);
  });
});
