import { act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import {
  chaveDaPreferencia,
  reiniciarPreferenciaEmMemoria,
} from '../preferencia-de-tema';
import { ProvedorDeTema } from '../tema';
import { cssDoTema } from '../tema-inicial';
import { TituloDaArea } from '../titulo-da-area';
import { cores } from '../tokens';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const tela = (
  <ProvedorDeTema>
    <TituloDaArea titulo="Pilares" />
  </ProvedorDeTema>
);

function simularEsquema(esquema: 'light' | 'dark') {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (consulta: string) => ({
      matches: consulta.includes(esquema),
      media: consulta,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

afterEach(() => {
  jest.restoreAllMocks();
  reiniciarPreferenciaEmMemoria();
  localStorage.clear();
  document.documentElement.removeAttribute('data-tema');
  document.body.innerHTML = '';
});

describe('HTML estático da tela', () => {
  it('traz o título, por classes e sem atributo style nem cor fixa', () => {
    const html = renderToString(tela);
    expect(html).toContain('Pilares');
    expect(html).not.toMatch(/\sstyle=/);
    expect(html).not.toContain(cores.claro.texto);
    expect(html).not.toContain(cores.escuro.texto);
  });

  it('as variáveis têm os valores dos dois temas, vindos dos tokens', () => {
    expect(cssDoTema).toContain(`--la-texto:${cores.claro.texto}`);
    expect(cssDoTema).toContain(
      `html[data-tema="escuro"]{--la-fundo:${cores.escuro.fundo}`,
    );
  });

  it.each([
    ['escuro', 'light'],
    ['claro', 'dark'],
    [undefined, 'dark'],
    [undefined, 'light'],
  ] as const)(
    'hidrata sem erro com a preferência %s e o aparelho %s',
    async (guardada, esquema) => {
      simularEsquema(esquema);
      if (guardada) localStorage.setItem(chaveDaPreferencia, guardada);
      const erro = jest.spyOn(console, 'error').mockImplementation(() => {});
      const recuperavel = jest.fn();
      const conteiner = document.createElement('div');
      document.body.appendChild(conteiner);
      conteiner.innerHTML = renderToString(tela);
      let raiz!: ReturnType<typeof hydrateRoot>;
      await act(async () => {
        raiz = hydrateRoot(conteiner, tela, {
          onRecoverableError: recuperavel,
        });
      });
      expect(recuperavel).not.toHaveBeenCalled();
      expect(erro).not.toHaveBeenCalled();
      expect(conteiner.querySelector('[role="heading"]')?.textContent).toBe(
        'Pilares',
      );
      await act(async () => raiz.unmount());
    },
  );
});
