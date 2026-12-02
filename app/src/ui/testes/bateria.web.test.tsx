import { act, Profiler } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { amplitudeDaOnda, Bateria, espessuraDaCristaDe } from '../bateria';
import { ProvedorDeTema } from '../tema';
import { movimentoDaBateria, tamanhoDaBateria } from '../tokens';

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
  const controle = {
    mudar: (valor: boolean) => {
      reduzir = valor;
      ouvintes.forEach((o) => o({ matches: valor }));
    },
    ouvintes: () => ouvintes.size,
  };
  ultimaPreferencia = controle;
  return controle;
}

// Cada raiz montada fica registrada para o afterEach desmontar o que o teste
// esquecer: o módulo movimento-da-bateria.web.ts guarda os ouvintes de
// "reduzir movimento" no próprio módulo e um teste não pode deixar sobra.
const montadas: { react: Root; raiz: HTMLElement; desmontada: boolean }[] = [];
let ultimaPreferencia: ReturnType<typeof preferencia> | null = null;

afterEach(async () => {
  for (const m of montadas.splice(0)) {
    if (!m.desmontada) await act(async () => m.react.unmount());
    m.raiz.remove();
  }
  // Nenhum ouvinte de matchMedia pode sobrar entre os testes.
  expect(ultimaPreferencia?.ouvintes() ?? 0).toBe(0);
  ultimaPreferencia = null;
});

async function montar(elemento: React.ReactElement) {
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const react = createRoot(raiz);
  const registro = { react, raiz, desmontada: false };
  montadas.push(registro);
  const desenhar = (e: React.ReactElement) =>
    act(async () => {
      react.render(<ProvedorDeTema>{e}</ProvedorDeTema>);
    });
  await desenhar(elemento);
  return {
    raiz,
    redesenhar: desenhar,
    desmontar: async () => {
      registro.desmontada = true;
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
  it('desloca de translateX(0px) a translateX(-largura do interior), sem passos vazios', async () => {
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
    expect(regra).toMatch(/translateX\(0px\)/);
    expect(regra).toMatch(/translateX\(-\d+px\)/);
    await desmontar();
  });
});

// Faixa branca na borda (Chrome, DPR fracionário): a camada da onda tem 4
// ondas e começa uma à esquerda do interior, então as duas bordas dela passam
// do interior em todo o ciclo. O recorte continua sendo o overflow do pai e a
// camada continua com will-change (sem ele a onda pequena anda aos saltos).
describe('camada da onda no web', () => {
  it('tem 4 ondas, começa uma à esquerda e mantém will-change', async () => {
    preferencia(false);
    const { raiz, desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="grande" />,
    );
    const onda = ondas(raiz)[0] as HTMLElement;
    const interior =
      tamanhoDaBateria.grande.largura - tamanhoDaBateria.grande.contorno * 2;
    expect(onda.style.width).toBe(`${interior * 4}px`);
    expect(onda.style.left).toBe(`${-interior}px`);
    expect(getComputedStyle(onda).willChange).toBe('transform');
    await desmontar();
  });
});

describe('oscilação da compacta no web', () => {
  const { trecho, escalaMinima, escalaMaxima } =
    movimentoDaBateria.oscilacaoDaCompacta;
  const osc = (raiz: Element) =>
    Array.from(raiz.querySelectorAll('[data-testid="oscilacao"]'));

  it.each([
    ['grande', 0],
    ['medio', 0],
    ['compacto', 2],
  ] as const)('%s: %i camada(s) de oscilação', async (tamanho, quantas) => {
    preferencia(false);
    const { raiz, desmontar } = await montar(
      <>
        <Bateria tipo="leve" percentual={62} tamanho={tamanho} />
        <Bateria tipo="pesado" percentual={38} tamanho={tamanho} />
      </>,
    );
    expect(osc(raiz)).toHaveLength(quantas);
    expect(raiz.querySelectorAll('[data-testid="preenchimento"]')).toHaveLength(
      quantas,
    );
    await desmontar();
  });

  it('usa o período do token, em ida e volta, e a escala dos tokens', async () => {
    preferencia(false);
    const { raiz, desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="compacto" />,
    );
    const camada = osc(raiz)[0]!;
    const css = getComputedStyle(camada);
    expect(css.animationDuration).toBe(`${trecho}ms`);
    expect(css.animationDirection).toBe('alternate');
    expect(css.animationIterationCount).toBe('infinite');
    const regras = Array.from(document.styleSheets).flatMap((folha) =>
      Array.from(folha.cssRules).map((regra) => regra.cssText),
    );
    const regra = regras.find(
      (t) => /keyframes/.test(t) && t.includes(css.animationName),
    )!;
    expect(regra.indexOf(`scaleY(${escalaMinima})`)).toBeGreaterThanOrEqual(0);
    expect(regra.indexOf(`scaleY(${escalaMinima})`)).toBeLessThan(
      regra.indexOf(`scaleY(${escalaMaxima})`),
    );
    await desmontar();
  });

  it('a onda desliza como antes dentro da oscilação (7000 ms)', async () => {
    preferencia(false);
    const { raiz, desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="compacto" />,
    );
    expect(getComputedStyle(ondas(raiz)[0]!).animationDuration).toBe('7000ms');
    expect(ondas(raiz)[0]!.parentElement).toBe(osc(raiz)[0]);
    await desmontar();
  });

  it('reduzir movimento pausa a oscilação e a onda, e desligar retoma', async () => {
    const { mudar } = preferencia(false);
    const { raiz, desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="compacto" />,
    );
    const todas = [...osc(raiz), ...ondas(raiz)];
    todas.forEach((o) => expect(estadoDaAnimacao(o).estado).toBe('running'));
    await act(async () => mudar(true));
    todas.forEach((o) => expect(estadoDaAnimacao(o).estado).toBe('paused'));
    await act(async () => mudar(false));
    todas.forEach((o) => expect(estadoDaAnimacao(o).estado).toBe('running'));
    await desmontar();
  });

  it('começando reduzido, a oscilação já nasce pausada', async () => {
    preferencia(true);
    const { raiz, desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="compacto" />,
    );
    expect(estadoDaAnimacao(osc(raiz)[0]!).estado).toBe('paused');
    await desmontar();
  });

  it('desmontar não deixa a camada na página', async () => {
    preferencia(false);
    const { raiz, desmontar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="compacto" />,
    );
    await desmontar();
    expect(osc(raiz)).toHaveLength(0);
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

  it.each(['grande', 'medio', 'compacto'] as const)(
    '%s: a crista sobe e desce a amplitude mínima no desenho',
    async (tamanho) => {
      preferencia(false);
      const { altura, contorno } = tamanhoDaBateria[tamanho];
      const amplitude = amplitudeDaOnda(altura - contorno * 2);
      const { raiz, desmontar } = await montar(
        <Bateria tipo="leve" percentual={62} tamanho={tamanho} />,
      );
      const svg = ondas(raiz)[0]!.querySelector('svg')!;
      const [, y] = svg.getAttribute('viewBox')!.split(' ').map(Number);
      const folga = espessuraDaCristaDe(tamanho) / 2;
      const maxima =
        tamanho === 'compacto'
          ? movimentoDaBateria.oscilacaoDaCompacta.escalaMaxima
          : 1;
      expect(y).toBeCloseTo(-amplitude * maxima - folga);
      expect(amplitude).toBeGreaterThanOrEqual(3);
      await desmontar();
    },
  );
});
