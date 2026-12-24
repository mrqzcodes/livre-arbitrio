import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { AbreNoLugar } from '../abre-no-lugar';
import { Palco, type Cena } from '../palco';
import { ProvedorDeTema } from '../tema';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// O caminho do movimento (sentido, duração e curva) é conferido no navegador, em
// app/e2e/folha-do-registro.spec.mjs. Aqui, quem está na tela em cada momento.
let mockReduzido = false;
jest.mock('../movimento', () => ({
  ...jest.requireActual('../movimento'),
  useMovimentoReduzido: () => mockReduzido,
}));

let recipiente: HTMLElement;
let raiz: Root;

beforeEach(() => {
  mockReduzido = false;
  recipiente = document.body.appendChild(document.createElement('div'));
  raiz = createRoot(recipiente);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  recipiente.remove();
});

const montar = (elemento: ReactElement) =>
  act(async () => raiz.render(<ProvedorDeTema>{elemento}</ProvedorDeTema>));
const porId = (id: string) =>
  document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
// Espera o resultado, não um tempo fixo: a máquina de teste pode estar lenta.
const esperarAte = async (pronto: () => boolean) => {
  for (let vez = 0; vez < 100 && !pronto(); vez++)
    await act(async () => {
      await new Promise((seguir) => setTimeout(seguir, 20));
    });
  expect(pronto()).toBe(true);
};

describe('AbreNoLugar', () => {
  const comPrazo = (aberto: boolean) => (
    <AbreNoLugar aberto={aberto} espacoDoPai={18}>
      <span>prazo</span>
    </AbreNoLugar>
  );
  const conteudo = () => porId('abre-no-lugar');

  it('fechado, não está na tela; fechando, fica inerte até sair', async () => {
    await montar(comPrazo(false));
    expect(conteudo()).toBeNull();
    await montar(comPrazo(true));
    expect(conteudo()?.textContent).toBe('prazo');
    expect(conteudo()?.hasAttribute('inert')).toBe(false);
    // Fechado antes do primeiro quadro, sairia na hora: não há o que fechar.
    await esperarAte(() => conteudo()?.style.height === 'auto');
    await montar(comPrazo(false));
    expect(conteudo()?.hasAttribute('inert')).toBe(true);
    await esperarAte(() => conteudo() === null);
  });

  it('com "reduzir movimento", some na hora', async () => {
    mockReduzido = true;
    await montar(comPrazo(true));
    await montar(comPrazo(false));
    expect(conteudo()).toBeNull();
  });
});

describe('Palco', () => {
  const cena = (chave: string, posicao: number): Cena => ({
    chave,
    posicao,
    desenhar: () => <span>{chave}</span>,
  });
  const palco = (daVez: Cena) => (
    <Palco cena={daVez} nomes={{ atual: 'atual', saindo: 'saindo' }} />
  );

  it('a cena antiga fica inerte e fora do leitor de tela durante a troca, e depois sai', async () => {
    await montar(palco(cena('escrever', 0)));
    expect(porId('saindo')).toBeNull();
    await montar(palco(cena('marcar', 1)));
    expect(porId('atual')?.textContent).toBe('marcar');
    expect(porId('saindo')?.textContent).toBe('escrever');
    expect(porId('saindo')?.getAttribute('aria-hidden')).toBe('true');
    expect(porId('saindo')?.hasAttribute('inert')).toBe(true);
    await esperarAte(() => porId('saindo') === null);
    expect(porId('atual')?.style.transform).toBe('');
  });

  it('na mesma posição, fora da ordem ou com "reduzir movimento", troca na hora', async () => {
    await montar(palco(cena('mais', 4)));
    await montar(palco(cena('pilares', 4)));
    expect(porId('saindo')).toBeNull();
    await montar(palco(cena('fora', -1)));
    expect(porId('saindo')).toBeNull();
    await montar(palco(cena('diario', 0)));
    mockReduzido = true;
    await montar(palco(cena('evolucao', 1)));
    expect(porId('saindo')).toBeNull();
    expect(porId('atual')?.textContent).toBe('evolucao');
  });

  it('por cima, na mesma posição: a que abre fica em cima, com sombra, e a de trás recua; na volta, o contrário', async () => {
    const pilares = { ...cena('pilares', 4), porCima: true };
    const translacao = (id: string) =>
      Number(/translateX\((-?[\d.]+)%\)/.exec(porId(id)!.style.transform)?.[1]);
    const camada = (id: string) => getComputedStyle(porId(id)!);
    await montar(palco(cena('mais', 4)));
    await montar(palco(pilares));
    expect(porId('atual')?.textContent).toBe('pilares');
    expect(porId('saindo')?.textContent).toBe('mais');
    expect(camada('atual').zIndex).toBe('1');
    expect(camada('atual').boxShadow).not.toBe('');
    expect(camada('saindo').zIndex).not.toBe('1');
    expect(translacao('atual')).toBeGreaterThan(0);
    await esperarAte(() => translacao('saindo') < 0);
    // A de trás nunca passa dos 28% nem fica abaixo da metade da opacidade.
    expect(translacao('saindo')).toBeGreaterThanOrEqual(-28);
    expect(Number(porId('saindo')!.style.opacity)).toBeGreaterThanOrEqual(0.5);
    await esperarAte(() => porId('saindo') === null);
    expect(porId('atual')?.style.transform).toBe('');
    // Assentada, nada sobra do movimento.
    expect(camada('atual').zIndex).not.toBe('1');

    await montar(palco(cena('mais', 4)));
    expect(porId('atual')?.textContent).toBe('mais');
    expect(camada('saindo').zIndex).toBe('1');
    expect(translacao('atual')).toBeGreaterThanOrEqual(-28);
    expect(translacao('atual')).toBeLessThan(0);
    await esperarAte(() => porId('saindo') === null);
    expect(porId('atual')?.style.transform).toBe('');
    expect(porId('atual')?.style.opacity).toBe('1');

    mockReduzido = true;
    await montar(palco(pilares));
    expect(porId('saindo')).toBeNull();
    expect(porId('atual')?.style.transform).toBe('');
  });

  it('dentro da página (Lista e Calendário): as duas cenas perdem opacidade, e o palco não ocupa a tela', async () => {
    const naPagina = (daVez: Cena) => (
      <Palco
        cena={daVez}
        nomes={{ atual: 'atual', saindo: 'saindo' }}
        esmaece="as-duas"
        noFluxo
      />
    );
    await montar(naPagina(cena('lista', 0)));
    expect(getComputedStyle(porId('atual')!).flexGrow).not.toBe('1');
    await montar(naPagina(cena('calendario', 1)));
    expect(Number(porId('atual')!.style.opacity)).toBeLessThan(1);
    await esperarAte(() => porId('saindo') === null);
    expect(porId('atual')?.style.opacity).toBe('1');
  });
});
