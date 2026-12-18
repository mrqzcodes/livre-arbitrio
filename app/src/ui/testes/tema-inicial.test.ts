import { chaveDaPreferencia } from '../preferencia-de-tema';
import { cssDoTema, scriptDoTema } from '../tema-inicial';
import { cores } from '../tokens';

type Ambiente = {
  guardado?: string | 'erro';
  escuroNoAparelho?: boolean;
  semMatchMedia?: boolean;
};

// Executa o script inline como o navegador faria, com um DOM de mentira.
function executar({ guardado, escuroNoAparelho, semMatchMedia }: Ambiente) {
  const atributos: Record<string, string> = {};
  const html = {
    setAttribute: (chave: string, valor: string) =>
      void (atributos[chave] = valor),
    style: { colorScheme: '' },
  };
  const localStorageFalso = {
    getItem: (chave: string) => {
      if (guardado === 'erro') throw new Error('bloqueado');
      return chave === chaveDaPreferencia ? (guardado ?? null) : null;
    },
  };
  const janela = semMatchMedia
    ? {}
    : {
        matchMedia: (consulta: string) => ({
          matches: consulta.includes('dark') && !!escuroNoAparelho,
        }),
      };
  new Function('localStorage', 'window', 'document', scriptDoTema)(
    localStorageFalso,
    janela,
    { documentElement: html },
  );
  return { tema: atributos['data-tema'], esquema: html.style.colorScheme };
}

describe('script do tema no <head>', () => {
  it('Automático segue o aparelho escuro', () => {
    expect(executar({ escuroNoAparelho: true })).toEqual({
      tema: 'escuro',
      esquema: 'dark',
    });
  });
  it('Automático segue o aparelho claro', () => {
    expect(executar({ escuroNoAparelho: false })).toEqual({
      tema: 'claro',
      esquema: 'light',
    });
  });
  it('Escuro guardado vence o aparelho claro', () => {
    expect(executar({ guardado: 'escuro', escuroNoAparelho: false }).tema).toBe(
      'escuro',
    );
  });
  it('Claro guardado vence o aparelho escuro', () => {
    expect(executar({ guardado: 'claro', escuroNoAparelho: true }).tema).toBe(
      'claro',
    );
  });
  it('valor inválido guardado vale Automático', () => {
    expect(executar({ guardado: 'roxo', escuroNoAparelho: true }).tema).toBe(
      'escuro',
    );
  });
  it('localStorage bloqueado vale Automático', () => {
    expect(executar({ guardado: 'erro', escuroNoAparelho: true }).tema).toBe(
      'escuro',
    );
  });
  it('sem matchMedia, cai no claro', () => {
    expect(executar({ semMatchMedia: true }).tema).toBe('claro');
  });
});

describe('CSS do tema no <head>', () => {
  it('pinta o fundo com os tokens dos dois temas', () => {
    expect(cssDoTema).toContain(cores.claro.fundo);
    expect(cssDoTema).toContain(`[data-tema="escuro"]`);
    expect(cssDoTema).toContain(cores.escuro.fundo);
  });
});
