import { act, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// A Reanimated lê "reduzir movimento" no import: a resposta vem antes dele.
window.matchMedia = ((consulta: string) => ({
  matches: consulta.includes('reduced-motion'),
  media: consulta,
  addListener: () => {},
  removeListener: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
})) as unknown as typeof window.matchMedia;

function secaoNoTema(): ReactElement {
  /* eslint-disable @typescript-eslint/no-require-imports -- depois do matchMedia acima */
  const { SecaoDeMovimento } = require('../catalogo/secao-de-movimento');
  const { ProvedorDeTema } = require('../tema');
  /* eslint-enable @typescript-eslint/no-require-imports */
  return (
    <ProvedorDeTema>
      <SecaoDeMovimento />
    </ProvedorDeTema>
  );
}

const elementos = (id: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`),
];
const unico = (id: string) => {
  const achados = elementos(id);
  expect(achados).toHaveLength(1);
  return achados[0]!;
};
const apertar = (nome: string) =>
  act(async () => {
    document.querySelector<HTMLElement>(`[aria-label="${nome}"]`)!.click();
  });

// Nenhum teste avança o relógio: o que se lê é o estado logo após o toque.
describe('com "reduzir movimento"', () => {
  let desmontar: () => Promise<void>;

  beforeEach(async () => {
    const recipiente = document.body.appendChild(document.createElement('div'));
    const raiz = createRoot(recipiente);
    await act(async () => raiz.render(secaoNoTema()));
    desmontar = async () => {
      await act(async () => raiz.unmount());
      recipiente.remove();
    };
  });
  afterEach(() => desmontar());

  it('os itens da sequência já nascem no lugar', () => {
    const itens = elementos('movimento-item');
    expect(itens).toHaveLength(8);
    for (const item of itens) {
      expect(item.style.opacity).toBe('1');
      expect(item.style.transform).toBe('translateY(0px)');
    }
  });

  it('a vista troca sem manter a antiga', async () => {
    await apertar('Trocar vista de demonstração');
    expect(elementos('movimento-vista-saindo')).toHaveLength(0);
    expect(unico('movimento-vista').textContent).toContain('Calendário');
    expect(unico('movimento-vista').style.transform).toBe('translateX(0%)');
  });

  it('a folha e a tela de trás vão direto ao estado aberto', async () => {
    await apertar('Abrir folha de demonstração');
    expect(unico('movimento-folha').style.transform).toBe('translateY(0px)');
    expect(unico('movimento-tela-de-tras').style.transform).toContain(
      'scale(0.9)',
    );
  });

  it('o número vai direto ao valor final', async () => {
    await apertar('Trocar valor de demonstração');
    expect(unico('movimento-numero').textContent).toBe('Leve 25% · Pesado 75%');
  });
});
