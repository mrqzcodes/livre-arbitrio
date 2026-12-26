import { act, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { ProvedorDeTema } from '../../../ui/tema';
import {
  AvisoDeApagado,
  definirAvisoDeApagado,
  limparAvisoDeApagado,
} from '../../diario/aviso-de-apagado';
import { TelaRegistroAberto } from '../tela-registro-aberto';
import { registro, repositorioFalso } from './fixtures';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

type MockFoco = {
  cb: () => void | (() => void);
  limpar?: void | (() => void);
};
const mockFocos: MockFoco[] = [];
jest.mock('expo-router', () => {
  const { cloneElement } = jest.requireActual('react');
  const roteador = {
    push: () => {},
    replace: () => {},
    back: () => {},
    canGoBack: () => true,
  };
  return {
    useRouter: () => roteador,
    useFocusEffect: (cb: () => void | (() => void)) => {
      const { useEffect } = jest.requireActual('react');
      useEffect(() => {
        const foco: MockFoco = { cb };
        foco.limpar = cb();
        mockFocos.push(foco);
        return () => foco.limpar?.();
      }, [cb]);
    },
    usePathname: () => '/registro',
    Link: ({ children }: { children: never }) =>
      cloneElement(children, { href: '/registro' }),
  };
});
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));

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

async function montar(tela: ReactElement) {
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const react = createRoot(raiz);
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        {tela}
        <AvisoDeApagado />
      </ProvedorDeTema>,
    );
  });
  await act(async () => {
    await new Promise((resolverPromessa) => setTimeout(resolverPromessa, 0));
  });
  return {
    raiz,
    desmontar: async () => {
      await act(async () => react.unmount());
      raiz.remove();
    },
  };
}

const perderFoco = () =>
  act(async () => {
    for (const foco of mockFocos) {
      foco.limpar?.();
      foco.limpar = undefined;
    }
  });
const ganharFoco = () =>
  act(async () => {
    for (const foco of mockFocos) foco.limpar = foco.cb();
    await new Promise((resolverPromessa) => setTimeout(resolverPromessa, 0));
  });

const vencida = registro({
  id: 'v',
  tipo: 'escolha',
  texto: 'Decidi estudar.',
  prazo_retorno: '7_dias',
  data_retorno: '2026-11-17',
  quando: [2026, 11, 10, 9, 20],
});

describe.each(['light', 'dark'] as const)(
  'foco ao voltar do histórico, tema %s',
  (esquema) => {
    beforeEach(() => {
      mockFocos.length = 0;
      simularEsquema(esquema);
    });
    afterEach(() => limparAvisoDeApagado());

    it('com aviso, o foco volta ao título e não vai ao aviso', async () => {
      const { raiz, desmontar } = await montar(
        <TelaRegistroAberto
          id="v"
          origem="/escolhas-e-retornos"
          repositorio={repositorioFalso([vencida])}
        />,
      );
      const titulo = raiz.querySelector('h1');
      // A pessoa foi à confirmação: o foco saiu do título.
      const outro = document.createElement('button');
      document.body.appendChild(outro);
      outro.focus();
      expect(document.activeElement).toBe(outro);
      await perderFoco();
      definirAvisoDeApagado('Pedido de retorno apagado.');
      await ganharFoco();
      const aviso = raiz.querySelector('[role="status"]');
      expect(aviso?.textContent).toBe('Pedido de retorno apagado.');
      expect(document.activeElement).toBe(titulo);
      expect(aviso?.contains(document.activeElement)).toBe(false);
      outro.remove();
      await desmontar();
    });

    it('sem aviso, o foco não é tirado de onde está', async () => {
      const { raiz, desmontar } = await montar(
        <TelaRegistroAberto
          id="v"
          origem="/escolhas-e-retornos"
          repositorio={repositorioFalso([vencida])}
        />,
      );
      const outro = document.createElement('button');
      document.body.appendChild(outro);
      outro.focus();
      await perderFoco();
      await ganharFoco();
      expect(raiz.querySelector('[role="status"]')?.textContent).toBe('');
      expect(document.activeElement).toBe(outro);
      outro.remove();
      await desmontar();
    });
  },
);
