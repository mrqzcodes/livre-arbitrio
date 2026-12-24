import { act, Profiler } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import axe from 'axe-core';
import { Animated } from 'react-native';
import { Bateria } from '../bateria';
import { ProvedorDeTema } from '../tema';
import { cores, movimentoDaBateria, tamanhoDaBateria } from '../tokens';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// A onda do web é um <svg> do DOM animado só por CSS (onda-da-bateria.web.css,
// que o Jest troca por um arquivo vazio). Aqui se confere a estrutura, os
// ciclos dos tokens e o play-state; a posição da onda não é testada, e o
// movimento real fica no e2e manual (app/e2e/bateria.e2e.mjs).

function simularEsquema(escuro: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (consulta: string) => ({
      matches: consulta.includes('dark') ? escuro : false,
      media: consulta,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
}

const montadas: { react: Root; raiz: HTMLElement; desmontada: boolean }[] = [];

afterEach(async () => {
  for (const montada of montadas.splice(0)) {
    if (!montada.desmontada) await act(async () => montada.react.unmount());
    montada.raiz.remove();
  }
  jest.restoreAllMocks();
});

async function montar(elemento: React.ReactElement, escuro = false) {
  simularEsquema(escuro);
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const react = createRoot(raiz);
  montadas.push({ react, raiz, desmontada: false });
  const desenhar = (elementoReact: React.ReactElement) =>
    act(async () => {
      react.render(<ProvedorDeTema>{elementoReact}</ProvedorDeTema>);
    });
  await desenhar(elemento);
  return { raiz, redesenhar: desenhar };
}

const ondas = (raiz: Element) =>
  Array.from(raiz.querySelectorAll<SVGSVGElement>('[data-testid="onda"]'));
const liquidos = (raiz: Element) =>
  Array.from(raiz.querySelectorAll<HTMLElement>('[data-testid="liquido"]'));
const corpoDoLiquido = (raiz: Element) =>
  raiz.querySelector<HTMLElement>('[data-testid="corpo-do-liquido"]')!;

const tamanhos = ['grande', 'topo', 'medio', 'compacto'] as const;
const caminhoDaCrista = 'M0 4 q6 -4 12 0 t12 0 t12 0 t12 0';

describe('estrutura da onda', () => {
  it.each(tamanhos)(
    '%s: líquido com a altura do percentual e SVG na posição do tamanho',
    async (tamanho) => {
      const { raiz } = await montar(
        <Bateria tipo="leve" percentual={62} tamanho={tamanho} />,
      );
      const liquido = liquidos(raiz)[0]!;
      expect(liquido.style.height).toBe('62%');
      expect(liquido.style.bottom).toBe('0px');
      const svg = ondas(raiz)[0]!;
      const altura = movimentoDaBateria.alturaDaOnda[tamanho];
      expect(svg.parentElement).toBe(liquido);
      expect(svg.getAttribute('viewBox')).toBe('0 0 48 8');
      expect(svg.getAttribute('preserveAspectRatio')).toBe('none');
      expect(svg.style.width).toBe('200%');
      expect(svg.style.height).toBe(`${altura}px`);
      // Compacto: como no #148. Os demais: a média da onda no topo do líquido.
      expect(svg.style.top).toBe(
        tamanho === 'compacto' ? `${1 - altura}px` : `${-altura / 2}px`,
      );
      expect(svg.style.overflow).toBe('visible');
    },
  );

  // RD-08 (#284): acima da parte baixa da onda sobrava uma faixa reta de cor.
  it.each(tamanhos)(
    '%s: a cor cheia começa abaixo da parte baixa da onda, sem emenda com ela',
    async (tamanho) => {
      const { raiz } = await montar(
        <Bateria tipo="leve" percentual={62} tamanho={tamanho} />,
      );
      expect(liquidos(raiz)[0]!.style.backgroundColor).toBe('');
      const svg = ondas(raiz)[0]!;
      const topoDaOnda = parseFloat(svg.style.top);
      // O desenho tem 8 de altura: a parte baixa da crista chega a 6, e o
      // preenchimento desce até o V do caminho.
      const escala = parseFloat(svg.style.height) / 8;
      const parteBaixa = topoDaOnda + 6 * escala;
      const [, fundo] = /V(\d+)/.exec(
        svg.querySelector('path')!.getAttribute('d')!,
      )!;
      const comecoDaCor = parseFloat(corpoDoLiquido(raiz).style.top);
      expect(comecoDaCor).toBeGreaterThan(parteBaixa);
      expect(topoDaOnda + Number(fundo) * escala).toBeGreaterThanOrEqual(
        comecoDaCor + 1,
      );
    },
  );

  it('alturas da onda: 13 px na grande, 5 na média e 4 na compacta', () => {
    expect(movimentoDaBateria.alturaDaOnda).toEqual({
      grande: 13,
      topo: 7,
      medio: 5,
      compacto: 2,
    });
  });

  it.each(['claro', 'escuro'] as const)(
    'paths e traço da referência, cores do tema %s',
    async (tema) => {
      const coresDoTema = cores[tema];
      const { raiz } = await montar(
        <>
          <Bateria tipo="leve" percentual={62} tamanho="medio" />
          <Bateria tipo="pesado" percentual={38} tamanho="medio" />
        </>,
        tema === 'escuro',
      );
      const [leve, pesado] = ondas(raiz);
      for (const [svg, liquido, crista] of [
        [leve!, coresDoTema.liquidoLeve, coresDoTema.cristaLeve],
        [pesado!, coresDoTema.liquidoPesado, coresDoTema.cristaPesado],
      ] as const) {
        const [preenchimento, linha] = Array.from(svg.querySelectorAll('path'));
        expect(preenchimento!.getAttribute('d')).toBe(
          `${caminhoDaCrista} V16 H0 Z`,
        );
        expect(preenchimento!.getAttribute('fill')).toBe(liquido);
        expect(linha!.getAttribute('d')).toBe(caminhoDaCrista);
        expect(linha!.getAttribute('fill')).toBe('none');
        expect(linha!.getAttribute('stroke')).toBe(crista);
        expect(linha!.getAttribute('stroke-width')).toBe('1.5');
        expect(linha!.getAttribute('vector-effect')).toBe('non-scaling-stroke');
      }
      expect(corpoDoLiquido(raiz).style.backgroundColor).not.toBe('');
    },
  );

  it('o casco recorta (overflow hidden) e não há clipPath', async () => {
    const { raiz } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="grande" />,
    );
    expect(raiz.querySelector('clipPath, clippath')).toBeNull();
    const recorte = raiz.querySelector<HTMLElement>(
      '[data-testid="recorte-do-liquido"]',
    )!;
    const css = getComputedStyle(recorte);
    expect(css.overflowX).toBe('hidden');
    expect(css.overflowY).toBe('hidden');
    expect(css.borderBottomLeftRadius).not.toBe('');
  });

  it('0% não desenha líquido nem onda', async () => {
    const { raiz } = await montar(
      <Bateria tipo="leve" percentual={0} tamanho="medio" />,
    );
    expect(liquidos(raiz)).toHaveLength(0);
    expect(ondas(raiz)).toHaveLength(0);
  });

  it('arredonda e limita o percentual ao desenho', async () => {
    const { raiz } = await montar(
      <>
        <Bateria tipo="leve" percentual={61.6} tamanho="medio" />
        <Bateria tipo="pesado" percentual={140} tamanho="medio" />
      </>,
    );
    expect(liquidos(raiz).map((liquido) => liquido.style.height)).toEqual([
      '62%',
      '100%',
    ]);
  });
});

describe('média da onda no web', () => {
  const casos = (['grande', 'topo', 'medio'] as const).flatMap(
    (tamanhoDaBateriaAtual) =>
      [1, 50, 100].map(
        (percentual) => [tamanhoDaBateriaAtual, percentual] as const,
      ),
  );

  it.each(casos)(
    '%s com %i%%: classe .onda-da-bateria e média da onda no percentual (±1 px)',
    async (tamanho, percentual) => {
      const medidasDaBateria = tamanhoDaBateria[tamanho];
      const { raiz } = await montar(
        <Bateria tipo="leve" percentual={percentual} tamanho={tamanho} />,
      );
      const svg = ondas(raiz)[0]!;
      expect(svg.getAttribute('class')).toBe('onda-da-bateria');
      const liquido = liquidos(raiz)[0]!;
      const base = liquido.parentElement as HTMLElement;
      const recorte = base.parentElement as HTMLElement;
      const alturaDaBase =
        medidasDaBateria.altura -
        2 * medidasDaBateria.contorno -
        parseFloat(recorte.style.bottom) -
        parseFloat(base.style.top);
      const alturaDoLiquido =
        (parseFloat(liquido.style.height) / 100) * alturaDaBase;
      const alturaDaOnda = parseFloat(svg.style.height);
      const media =
        alturaDoLiquido - (parseFloat(svg.style.top) + alturaDaOnda / 2);
      expect(
        Math.abs(media - (percentual / 100) * alturaDaBase),
      ).toBeLessThanOrEqual(1);
      // A crista cabe na folga de cima.
      expect(parseFloat(base.style.top)).toBeGreaterThanOrEqual(
        alturaDaOnda / 4 + 0.75,
      );
    },
  );
});

describe('animação CSS da onda', () => {
  it.each(tamanhos)(
    '%s: Leve em 4400 ms e Pesado em 5800 ms, vindos dos tokens',
    async (tamanho) => {
      const { raiz } = await montar(
        <>
          <Bateria tipo="leve" percentual={62} tamanho={tamanho} />
          <Bateria tipo="pesado" percentual={38} tamanho={tamanho} />
        </>,
      );
      const [leve, pesado] = ondas(raiz);
      expect(leve!.style.animationDuration).toBe(
        `${movimentoDaBateria.cicloLeve}ms`,
      );
      expect(pesado!.style.animationDuration).toBe(
        `${movimentoDaBateria.cicloPesado}ms`,
      );
      expect(movimentoDaBateria.cicloLeve).toBe(4400);
      expect(movimentoDaBateria.cicloPesado).toBe(5800);
      // O @keyframes, a curva linear e a repetição ficam na classe do CSS.
      expect(leve!.getAttribute('class')).toBe('onda-da-bateria');
    },
  );

  it('o padrão é rodando', async () => {
    const { raiz } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="grande" />,
    );
    expect(ondas(raiz)[0]!.style.animationPlayState).toBe('running');
  });

  it('emMovimento={false} sai com a onda pausada (a faixa do cabeçalho)', async () => {
    const { raiz } = await montar(
      <Bateria
        tipo="leve"
        percentual={62}
        tamanho="compacto"
        emMovimento={false}
      />,
    );
    expect(ondas(raiz)[0]!.style.animationPlayState).toBe('paused');
    // Pausada, a animação continua lá (só o play-state muda).
    expect(ondas(raiz)[0]!.style.animationDuration).toBe('4400ms');
    expect(ondas(raiz)[0]!.getAttribute('class')).toBe('onda-da-bateria');
  });

  it('trocar emMovimento só troca o play-state: mesmo nó, sem remontar', async () => {
    const { raiz, redesenhar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="compacto" />,
    );
    const antes = ondas(raiz)[0]!;
    await redesenhar(
      <Bateria
        tipo="leve"
        percentual={62}
        tamanho="compacto"
        emMovimento={false}
      />,
    );
    expect(ondas(raiz)[0]).toBe(antes);
    expect(antes.style.animationPlayState).toBe('paused');
    await redesenhar(
      <Bateria tipo="leve" percentual={62} tamanho="compacto" />,
    );
    expect(ondas(raiz)[0]).toBe(antes);
    expect(antes.style.animationPlayState).toBe('running');
  });

  it('trocar o percentual mantém o mesmo nó da onda, sem reiniciar', async () => {
    const { raiz, redesenhar } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="medio" />,
    );
    const antes = ondas(raiz)[0]!;
    await redesenhar(<Bateria tipo="leve" percentual={70} tamanho="medio" />);
    expect(ondas(raiz)[0]).toBe(antes);
    expect(liquidos(raiz)[0]!.style.height).toBe('70%');
    expect(antes.style.animationPlayState).toBe('running');
  });
});

describe('sem JavaScript por quadro', () => {
  it('nada de setInterval, requestAnimationFrame nem Animated', async () => {
    const intervalo = jest.spyOn(globalThis, 'setInterval');
    const quadro = jest.spyOn(globalThis, 'requestAnimationFrame');
    const timing = jest.spyOn(Animated, 'timing');
    const { raiz } = await montar(
      <Bateria tipo="leve" percentual={62} tamanho="grande" />,
    );
    await act(async () => {
      await new Promise((resolverPromessa) =>
        setTimeout(resolverPromessa, 200),
      );
    });
    expect(ondas(raiz)).toHaveLength(1);
    expect(intervalo).not.toHaveBeenCalled();
    expect(quadro).not.toHaveBeenCalled();
    expect(timing).not.toHaveBeenCalled();
  });

  it('o React não renderiza de novo enquanto a onda anda', async () => {
    let renderizacoes = 0;
    await montar(
      <Profiler id="bateria" onRender={() => renderizacoes++}>
        <Bateria tipo="leve" percentual={62} tamanho="grande" />
      </Profiler>,
    );
    const inicial = renderizacoes;
    await act(async () => {
      await new Promise((resolverPromessa) =>
        setTimeout(resolverPromessa, 300),
      );
    });
    expect(renderizacoes).toBe(inicial);
  });
});

describe('acessibilidade', () => {
  it('leitor de tela lê "Leve 62%" e "Pesado 38%"; a onda é decorativa', async () => {
    const { raiz } = await montar(
      <>
        <Bateria tipo="leve" percentual={62} tamanho="grande" />
        <Bateria tipo="pesado" percentual={38} tamanho="grande" />
      </>,
    );
    const nomes = Array.from(raiz.querySelectorAll('[role="img"]')).map(
      (imagem) => imagem.getAttribute('aria-label'),
    );
    expect(nomes).toEqual(['Leve 62%', 'Pesado 38%']);
    ondas(raiz).forEach((onda) =>
      expect(onda.getAttribute('aria-hidden')).toBe('true'),
    );
  });

  it.each(tamanhos)('%s: nenhuma violação do axe', async (tamanho) => {
    const { raiz } = await montar(
      <Bateria tipo="pesado" percentual={38} tamanho={tamanho} />,
    );
    const resultado = await axe.run(raiz, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(resultado.violations).toEqual([]);
  });

  it.each(['grande', 'topo', 'medio'] as const)(
    '%s: os tamanhos do corpo da bateria seguem os tokens',
    async (tamanho) => {
      const { raiz } = await montar(
        <Bateria tipo="leve" percentual={62} tamanho={tamanho} />,
      );
      const recorte = raiz.querySelector<HTMLElement>(
        '[data-testid="recorte-do-liquido"]',
      )!;
      const casco = recorte.parentElement as HTMLElement;
      expect(getComputedStyle(casco).width).toBe(
        `${tamanhoDaBateria[tamanho].largura}px`,
      );
      expect(getComputedStyle(casco).height).toBe(
        `${tamanhoDaBateria[tamanho].altura}px`,
      );
    },
  );
});
