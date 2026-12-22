import { act } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { Appearance } from 'react-native';
import { renderToString } from 'react-dom/server';
import {
  chaveDaPreferencia,
  gravarPreferencia,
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
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((meta) => meta.remove());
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

it('a cor da barra do navegador acompanha o tema escolhido no app, e não só o do aparelho', async () => {
  simularEsquema('light');
  document.head.insertAdjacentHTML(
    'beforeend',
    `<meta name="theme-color" content="${cores.claro.fundo}" media="(prefers-color-scheme: light)"><meta name="theme-color" content="${cores.escuro.fundo}" media="(prefers-color-scheme: dark)">`,
  );
  const coresDaBarra = () =>
    [...document.querySelectorAll('meta[name="theme-color"]')].map((meta) =>
      meta.getAttribute('content'),
    );
  const conteiner = document.createElement('div');
  document.body.appendChild(conteiner);
  conteiner.innerHTML = renderToString(tela);
  let raiz!: ReturnType<typeof hydrateRoot>;
  await act(async () => {
    raiz = hydrateRoot(conteiner, tela);
  });
  expect(coresDaBarra()).toEqual([cores.claro.fundo, cores.claro.fundo]);
  await act(async () => gravarPreferencia('escuro'));
  expect(coresDaBarra()).toEqual([cores.escuro.fundo, cores.escuro.fundo]);
  await act(async () => gravarPreferencia('automatico'));
  expect(coresDaBarra()).toEqual([cores.claro.fundo, cores.claro.fundo]);
  await act(async () => raiz.unmount());
});

it('com o app em Automático, a cor da barra do navegador muda quando o aparelho troca de tema', async () => {
  let esquema: 'light' | 'dark' = 'light';
  let avisarOAparelho: (aparencia: {
    colorScheme: 'light' | 'dark';
  }) => void = () => {};
  jest.spyOn(Appearance, 'getColorScheme').mockImplementation(() => esquema);
  jest.spyOn(Appearance, 'addChangeListener').mockImplementation((ouvinte) => {
    avisarOAparelho = ouvinte as typeof avisarOAparelho;
    return { remove: () => {} };
  });
  document.head.insertAdjacentHTML(
    'beforeend',
    `<meta name="theme-color" content="${cores.claro.fundo}" media="(prefers-color-scheme: light)"><meta name="theme-color" content="${cores.escuro.fundo}" media="(prefers-color-scheme: dark)">`,
  );
  const coresDaBarra = () =>
    [...document.querySelectorAll('meta[name="theme-color"]')].map((meta) =>
      meta.getAttribute('content'),
    );
  const conteiner = document.createElement('div');
  document.body.appendChild(conteiner);
  const raiz = createRoot(conteiner);
  await act(async () => raiz.render(tela));
  expect(coresDaBarra()).toEqual([cores.claro.fundo, cores.claro.fundo]);
  await act(async () => {
    esquema = 'dark';
    avisarOAparelho({ colorScheme: 'dark' });
  });
  expect(coresDaBarra()).toEqual([cores.escuro.fundo, cores.escuro.fundo]);
  await act(async () => {
    esquema = 'light';
    avisarOAparelho({ colorScheme: 'light' });
  });
  expect(coresDaBarra()).toEqual([cores.claro.fundo, cores.claro.fundo]);
  await act(async () => raiz.unmount());
});
