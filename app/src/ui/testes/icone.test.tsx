import { render } from '@testing-library/react-native';
import { Icone, nomesDosIcones } from '../icone';
import { cores } from '../tokens';

// Copiado de docs/desenhos/D-03/LEIAME.md (ícone das emoções).
const cor = cores.claro.texto;
const VB = { minX: 0, minY: 0, vbWidth: 24, vbHeight: 24 };
const CAMINHOS = [
  'M12 20c-2.1-2.4-3.4-5.1-3.4-8.3 0-3 1.2-5.6 3.4-8 2.2 2.4 3.4 5 3.4 8 0 3.2-1.3 5.9-3.4 8.3Z',
  'M12 20c-4.9 0-8.7-3.1-9.6-8.6 2.6-.1 4.9.6 6.6 2',
  'M12 20c4.9 0 8.7-3.1 9.6-8.6-2.6-.1-4.9.6-6.6 2',
];

type No = {
  type: string;
  props: Record<string, unknown>;
  children?: No[] | null;
};

// Props do nó nativo do Svg e os `d` dos Path, lidos da árvore renderizada
// (o RNTL 14 não tem mais UNSAFE_getByType).
async function desenhar(elemento: React.ReactElement) {
  const { toJSON } = await render(elemento);
  const raiz = toJSON() as No;
  const caminhos: string[] = [];
  const andar = (no: No) => {
    if (no.type === 'RNSVGPath') caminhos.push(no.props.d as string);
    (no.children ?? []).forEach(andar);
  };
  andar(raiz);
  return { svg: raiz.props, caminhos };
}

describe('Icone lotus', () => {
  it('está na lista de ícones', () => {
    expect(nomesDosIcones).toContain('lotus');
  });

  it('desenha o SVG do LEIAME D-03 sem mudança', async () => {
    const { svg, caminhos } = await desenhar(<Icone nome="lotus" cor={cor} />);
    expect(svg).toMatchObject(VB);
    expect(svg.fill).toBe('none');
    expect(svg.strokeLinecap).toBe('round');
    expect(svg.strokeLinejoin).toBe('round');
    expect(caminhos).toEqual(CAMINHOS);
  });

  it.each(['claro', 'escuro'] as const)(
    'usa a cor do tema %s, traço 1.6 e é decorativo',
    async (tema) => {
      const corDoTema = cores[tema].texto;
      const { svg } = await desenhar(<Icone nome="lotus" cor={corDoTema} />);
      expect(svg.stroke).toBe(corDoTema);
      expect(svg.strokeWidth).toBe(1.6);
      expect(svg['aria-hidden']).toBe(true);
    },
  );

  it('tamanho chega a width e height, padrão 20', async () => {
    const padrao = (await desenhar(<Icone nome="lotus" cor={cor} />)).svg;
    expect(padrao).toMatchObject({ width: 20, height: 20 });
    const grande = (
      await desenhar(<Icone nome="lotus" cor={cor} tamanho={32} />)
    ).svg;
    expect(grande).toMatchObject({ width: 32, height: 32 });
  });
});

describe('Icone da Lucide', () => {
  it.each(nomesDosIcones)('%s desenha', async (nome) => {
    const { toJSON } = await render(<Icone nome={nome} cor={cor} />);
    const grupo = (toJSON() as No).children?.[0];
    expect(grupo?.children?.length).toBeGreaterThan(0);
  });

  it('Mais mantém traço 2 e é decorativo', async () => {
    const { svg } = await desenhar(<Icone nome="reticencias" cor={cor} />);
    expect(svg.strokeWidth).toBe(2);
    expect(svg['aria-hidden']).toBe(true);
  });
});
