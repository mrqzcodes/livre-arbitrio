import { act, Profiler } from 'react';
import { createRoot } from 'react-dom/client';
import { Bateria } from '../bateria';
import { ProvedorDeTema } from '../tema';
import { tamanhoDaBateria } from '../tokens';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// No web a onda anda por animação CSS: o JavaScript não roda a cada quadro e o
// React não renderiza de novo. Parar é pausar a animação.

// matchMedia controlável: `mudar` dispara o evento "change" dos ouvintes.
function preferencia(reduzirInicial: boolean) {
  let reduzir = reduzirInicial;
  const ouvintes = new Set<(evento: { matches: boolean }) => void>();
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (consulta: string) => ({
      get matches() {
        return reduzir;
      },
      media: consulta,
      addEventListener: (_: string, o: (e: { matches: boolean }) => void) =>
        ouvintes.add(o),
      removeEventListener: (_: string, o: (e: { matches: boolean }) => void) =>
        ouvintes.delete(o),
    }),
  });
  return {
    mudar: (valor: boolean) => {
      reduzir = valor;
      ouvintes.forEach((o) => o({ matches: valor }));
    },
    ouvintes: () => ouvintes.size,
  };
}

async function montar(elemento: React.ReactElement) {
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const react = createRoot(raiz);
  const desenhar = (e: React.ReactElement) =>
    act(async () => {
      react.render(<ProvedorDeTema>{e}</ProvedorDeTema>);
    });
  await desenhar(elemento);
  return {
    raiz,
    redesenhar: desenhar,
    desmontar: async () => {
      await act(async () => react.unmount());
      raiz.remove();
    },
  };
}

function ondas(raiz: Element) {
  return Array.from(raiz.querySelectorAll('[data-testid="onda"]'));
}

// Regressão: com transform em array o react-native-web gerava @keyframes
// vazios (0% { } 100% { }) e a onda ficava parada no navegador. Aqui só se lê
// o texto da regra; o movimento real é conferido em app/e2e/bateria.e2e.mjs.
describe('regra @keyframes da onda', () => {
  it('desloca de translateX(-25%) a translateX(-50%), sem passos vazios', async () => {
    preferencia(false);
    const { raiz, desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="grande" />,
    );
    const nome = getComputedStyle(ondas(raiz)[0]!).animationName;
    const regras = Array.from(document.styleSheets).flatMap((folha) =>
      Array.from(folha.cssRules).map((regra) => regra.cssText),
    );
    const regra = regras.find(
      (texto) => /keyframes/.test(texto) && texto.includes(nome),
    );
    expect(regra).toBeDefined();
    expect(regra).toMatch(/translateX\(-25%\)/);
    expect(regra).toMatch(/translateX\(-50%\)/);
    await desmontar();
  });
});

// Faixa branca na borda (Chrome, DPR fracionário): a camada da onda tem 4
// ondas e anda de -25% a -50% da própria largura (cobre -1 a 3 interiores no
// começo e -2 a 2 no fim), então as duas bordas dela passam do interior (0 a
// 1) em todo o ciclo. O recorte continua sendo o overflow do pai e a
// camada continua com will-change (sem ele a onda pequena anda aos saltos).
describe('camada da onda no web', () => {
  it('tem 4 ondas, anda de -25% a -50% e mantém will-change', async () => {
    preferencia(false);
    const { raiz, desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="grande" />,
    );
    const onda = ondas(raiz)[0] as HTMLElement;
    const interior =
      tamanhoDaBateria.grande.largura - tamanhoDaBateria.grande.contorno * 2;
    expect(onda.style.width).toBe(`${interior * 4}px`);
    expect(onda.style.left).toBe('0px');
    expect(getComputedStyle(onda).willChange).toBe('transform');
    await desmontar();
  });
});

describe('onda de trás só na compacta', () => {
  it.each([
    ['grande', 0],
    ['medio', 0],
    ['compacto', 1],
  ] as const)('%s: %i camada(s) atrás', async (tamanho, atras) => {
    preferencia(false);
    const { raiz, desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho={tamanho} />,
    );
    expect(raiz.querySelectorAll('[data-testid="onda"]')).toHaveLength(1);
    expect(raiz.querySelectorAll('[data-testid="onda-tras"]')).toHaveLength(
      atras,
    );
    await desmontar();
  });

  it('ciclo 0,6 x, fase de meia onda e pausa das duas com reduzir movimento', async () => {
    const { mudar } = preferencia(false);
    const { raiz, desmontar } = await montar(
      <>
        <Bateria tipo="leve" percentual={62} tamanho="compacto" />
        <Bateria tipo="pesado" percentual={38} tamanho="compacto" />
      </>,
    );
    const tras = Array.from(raiz.querySelectorAll('[data-testid="onda-tras"]'));
    const css = tras.map((onda) => getComputedStyle(onda));
    expect(css[0]!.animationDuration).toBe('4200ms');
    expect(css[0]!.animationDelay).toBe('-2100ms');
    expect(css[1]!.animationDuration).toBe('5400ms');
    expect(css[1]!.animationDelay).toBe('-2700ms');
    const todas = [...tras, ...ondas(raiz)];
    todas.forEach((o) => expect(estadoDaAnimacao(o).estado).toBe('running'));
    await act(async () => mudar(true));
    todas.forEach((o) => expect(estadoDaAnimacao(o).estado).toBe('paused'));
    await act(async () => mudar(false));
    todas.forEach((o) => expect(estadoDaAnimacao(o).estado).toBe('running'));
    await desmontar();
  });
});

function estadoDaAnimacao(onda: Element) {
  const css = getComputedStyle(onda);
  return {
    nome: css.animationName,
    duracao: css.animationDuration,
    repeticoes: css.animationIterationCount,
    estado: css.animationPlayState,
  };
}

describe('onda no web', () => {
  it.each(['grande', 'medio', 'compacto'] as const)(
    '%s: contínua em todos os tamanhos',
    async (tamanho) => {
      preferencia(false);
      const { raiz, desmontar } = await montar(
        <>
          <Bateria tipo="leve" percentual={62} tamanho={tamanho} />
          <Bateria tipo="pesado" percentual={38} tamanho={tamanho} />
        </>,
      );
      const [leve, pesado] = ondas(raiz);
      expect(estadoDaAnimacao(leve!)).toMatchObject({
        duracao: '7000ms',
        repeticoes: 'infinite',
        estado: 'running',
      });
      expect(estadoDaAnimacao(pesado!)).toMatchObject({
        duracao: '9000ms',
        repeticoes: 'infinite',
        estado: 'running',
      });
      expect(estadoDaAnimacao(leve!).nome).toMatch(/^r-animation-/);
      await desmontar();
    },
  );

  it('reduzir movimento: pausada desde o início, sem pulo', async () => {
    preferencia(true);
    const { raiz, desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="grande" />,
    );
    expect(estadoDaAnimacao(ondas(raiz)[0]!).estado).toBe('paused');
    await desmontar();
  });

  it('ligar e desligar reduzir movimento em execução pausa e retoma', async () => {
    const { mudar } = preferencia(false);
    const { raiz, desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="medio" />,
    );
    const onda = () => ondas(raiz)[0]!;
    expect(estadoDaAnimacao(onda()).estado).toBe('running');
    await act(async () => mudar(true));
    expect(estadoDaAnimacao(onda()).estado).toBe('paused');
    await act(async () => mudar(false));
    expect(estadoDaAnimacao(onda()).estado).toBe('running');
    await desmontar();
  });

  it('o React não renderiza de novo enquanto a onda anda', async () => {
    jest.useFakeTimers();
    preferencia(false);
    let renderizacoes = 0;
    const { desmontar } = await montar(
      <Profiler id="bateria" onRender={() => renderizacoes++}>
        <Bateria tipo="leve" percentual={62} tamanho="grande" />
      </Profiler>,
    );
    const inicial = renderizacoes;
    // O harness deixa 1 timer próprio; a onda não pode somar nenhum.
    const base = jest.getTimerCount();
    await act(async () => {
      jest.advanceTimersByTime(30000);
    });
    expect(renderizacoes).toBe(inicial);
    expect(jest.getTimerCount()).toBe(base);
    await desmontar();
    jest.useRealTimers();
  });

  it('trocar o valor mantém o mesmo nó da onda, ainda em movimento', async () => {
    preferencia(false);
    const { raiz, redesenhar, desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="grande" />,
    );
    const antes = ondas(raiz)[0]!;
    await redesenhar(<Bateria tipo="leve" percentual={40} tamanho="grande" />);
    const depois = ondas(raiz)[0]!;
    expect(depois).toBe(antes);
    expect(estadoDaAnimacao(depois).estado).toBe('running');
    await desmontar();
  });

  it('desmontar tira o ouvinte e não deixa nada pendente', async () => {
    const { ouvintes } = preferencia(false);
    const { desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="grande" />,
    );
    expect(ouvintes()).toBe(1);
    await desmontar();
    expect(ouvintes()).toBe(0);
  });

  it('desmontar uma bateria não tira o ouvinte da outra', async () => {
    const { mudar, ouvintes } = preferencia(false);
    const leve = (
      <Bateria key="a" tipo="leve" percentual={62} tamanho="grande" />
    );
    const pesado = (
      <Bateria key="b" tipo="pesado" percentual={38} tamanho="grande" />
    );
    const { raiz, redesenhar, desmontar } = await montar(<>{[leve, pesado]}</>);
    const restante = ondas(raiz)[0]!;
    await redesenhar(<>{[leve]}</>);
    expect(ouvintes()).toBe(1);
    await act(async () => mudar(true));
    expect(ondas(raiz)[0]).toBe(restante);
    expect(ondas(raiz)).toHaveLength(1);
    expect(estadoDaAnimacao(restante).estado).toBe('paused');
    await desmontar();
  });

  it.each([
    ['grande', 182 * 0.04],
    ['medio', 88 * 0.04 < 3 ? 3 : 88 * 0.04],
    ['compacto', 3],
  ] as const)(
    '%s: a crista sobe e desce a amplitude mínima no desenho',
    async (tamanho, amplitude) => {
      preferencia(false);
      const { raiz, desmontar } = await montar(
        <Bateria tipo="leve" percentual={62} tamanho={tamanho} />,
      );
      const svg = ondas(raiz)[0]!.querySelector('svg')!;
      const [, y] = svg.getAttribute('viewBox')!.split(' ').map(Number);
      const folga = (tamanho === 'compacto' ? 1.5 : 2.5) / 2;
      expect(y).toBeCloseTo(-amplitude - folga);
      expect(amplitude).toBeGreaterThanOrEqual(3);
      await desmontar();
    },
  );
});
