import { act, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { ProvedorDeTema } from '../../../ui/tema';
import {
  AvisoDeApagado,
  definirAvisoDeApagado,
  limparAvisoDeApagado,
} from '../../diario/aviso-de-apagado';
import { TelaEscolhasERetornos } from '../tela-escolhas-e-retornos';
import { fonteDaArea, todas } from './fixtures';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('expo-router', () => {
  const { cloneElement } = jest.requireActual('react');
  return {
    useRouter: () => ({ push: () => {} }),
    useFocusEffect: (cb: () => void | (() => void)) => {
      const { useEffect } = jest.requireActual('react');
      useEffect(() => cb(), [cb]);
    },
    usePathname: () => '/escolhas-e-retornos',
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

describe.each(['light', 'dark'] as const)(
  'aviso de apagado em Escolhas e retornos, tema %s',
  (esquema) => {
    beforeEach(() => simularEsquema(esquema));
    afterEach(() => limparAvisoDeApagado());

    it.each([
      'Escolha apagada.',
      'Escolha e retorno apagados.',
      'Retorno apagado.',
    ])(
      'mostra "%s" uma vez, com role status, e leva o foco ao título',
      async (texto) => {
        definirAvisoDeApagado(texto);
        const { raiz, desmontar } = await montar(
          <TelaEscolhasERetornos fonte={fonteDaArea(todas)} />,
        );
        const aviso = raiz.querySelector('[role="status"]');
        expect(aviso?.textContent).toBe(texto);
        expect(raiz.textContent?.split(texto)).toHaveLength(2);
        expect(document.activeElement).toBe(raiz.querySelector('h1'));
        await desmontar();
      },
    );

    it('com a área vazia, o aviso aparece junto da mensagem de vazio', async () => {
      definirAvisoDeApagado('Escolha apagada.');
      const { raiz, desmontar } = await montar(
        <TelaEscolhasERetornos fonte={fonteDaArea([])} />,
      );
      expect(raiz.querySelector('[role="status"]')?.textContent).toBe(
        'Escolha apagada.',
      );
      expect(raiz.textContent).toContain('Nenhuma escolha registrada ainda.');
      await desmontar();
    });

    it('sem aviso, a região fica vazia; ao sair da área, o aviso some', async () => {
      const sem = await montar(
        <TelaEscolhasERetornos fonte={fonteDaArea(todas)} />,
      );
      expect(sem.raiz.querySelector('[role="status"]')?.textContent).toBe('');
      await sem.desmontar();

      definirAvisoDeApagado('Retorno apagado.');
      const com = await montar(
        <TelaEscolhasERetornos fonte={fonteDaArea(todas)} />,
      );
      await com.desmontar();
      const depois = await montar(
        <TelaEscolhasERetornos fonte={fonteDaArea(todas)} />,
      );
      expect(depois.raiz.querySelector('[role="status"]')?.textContent).toBe(
        '',
      );
      await depois.desmontar();
    });
  },
);
