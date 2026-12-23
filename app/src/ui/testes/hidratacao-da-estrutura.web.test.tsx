import { act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { EstruturaDeNavegacao } from '../estrutura-de-navegacao';
import {
  chaveDaPreferencia,
  reiniciarPreferenciaEmMemoria,
} from '../preferencia-de-tema';
import { ProvedorDeTema } from '../tema';
import { TituloDaArea } from '../titulo-da-area';
import { folhaFechada } from './folha-fechada';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// Guarda contra o erro de hidratação #418 (F0-11): o HTML estático (servidor, sem
// janela, sem tema) e a primeira renderização do cliente têm de ser iguais, com
// qualquer largura de janela, preferência guardada e esquema do aparelho.
// O que depende da janela ou do tema só muda depois da hidratação.
const mockLargura = jest.fn<number, []>();
jest.mock('../largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura(),
}));

jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  return {
    usePathname: () => '/pilares',
    useRouter: () => ({ push: () => {} }),
    Link: ({
      href,
      children,
    }: {
      href: string;
      children: React.ReactElement;
    }) => React.cloneElement(children, { href }),
  };
});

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

const tela = (
  <ProvedorDeTema>
    <EstruturaDeNavegacao folha={folhaFechada}>
      <TituloDaArea titulo="Pilares" />
    </EstruturaDeNavegacao>
  </ProvedorDeTema>
);

afterEach(() => {
  jest.restoreAllMocks();
  reiniciarPreferenciaEmMemoria();
  localStorage.clear();
  document.documentElement.removeAttribute('data-tema');
  document.body.innerHTML = '';
});

describe('hidratação da estrutura de navegação', () => {
  it.each([
    [320, 'escuro', 'light'],
    [390, undefined, 'dark'],
    [959, 'claro', 'dark'],
    [960, 'escuro', 'light'],
    [1200, undefined, 'light'],
    [1200, undefined, 'dark'],
  ] as const)(
    'janela de %i px, preferência %s e aparelho %s: o cliente hidrata o HTML estático sem diferença',
    async (largura, guardada, esquema) => {
      simularEsquema(esquema);
      if (guardada) localStorage.setItem(chaveDaPreferencia, guardada);
      const erro = jest.spyOn(console, 'error').mockImplementation(() => {});
      const recuperavel = jest.fn();
      const conteiner = document.createElement('div');
      document.body.appendChild(conteiner);
      // O servidor não conhece a janela; o cliente, sim.
      mockLargura.mockReturnValue(0);
      conteiner.innerHTML = renderToString(tela);
      mockLargura.mockReturnValue(largura);
      let raiz!: ReturnType<typeof hydrateRoot>;
      await act(async () => {
        raiz = hydrateRoot(conteiner, tela, {
          onRecoverableError: recuperavel,
        });
      });
      expect(recuperavel).not.toHaveBeenCalled();
      expect(erro).not.toHaveBeenCalled();
      // Depois da hidratação a tela é a da largura real: abaixo do ponto de
      // duas colunas a barra inferior, a partir dele o menu lateral.
      const barra = conteiner.querySelector('[aria-label="Áreas"]');
      const menu = conteiner.querySelector('[aria-label="Menu"]');
      expect(barra === null).toBe(largura >= 960);
      expect(menu === null).toBe(largura < 960);
      await act(async () => raiz.unmount());
    },
  );
});
