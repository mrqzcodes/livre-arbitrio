import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { StyleSheet } from 'react-native';
import { Bateria } from '../bateria';
import { ProvedorDeTema } from '../tema';
import {
  cores,
  movimentoDaBateria,
  tamanhoDaBateria,
  tamanhoDoRotulo,
  type NomeDoTema,
} from '../tokens';

// VF-09: geometria do líquido, raio, terminal, reflexo e rótulo das baterias
// média, cartão e grande (D-08, guia p. 7, 11 e 14; decisões 14 a 17 da #157).
// A compacta fica como no #148.

async function aparecer(tema: NomeDoTema, elemento: React.ReactElement) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(tema === 'escuro' ? 'dark' : 'light');
  return render(<ProvedorDeTema>{elemento}</ProvedorDeTema>);
}

afterEach(() => {
  jest.restoreAllMocks();
});

type Estilo = Record<string, number | string>;

const estilo = (id: string) =>
  StyleSheet.flatten(
    screen.getByTestId(id, { hidden: true }).props.style,
  ) as Estilo;

const recuados = ['grande', 'cartao', 'medio'] as const;

describe.each(['claro', 'escuro'] as const)('tema %s', (tema) => {
  const coresDoTema = cores[tema];

  it.each(recuados)(
    '%s: faixa de interior entre o contorno e o líquido, nos lados e embaixo',
    async (tamanho) => {
      const medidasDaBateria = tamanhoDaBateria[tamanho];
      await aparecer(
        tema,
        <Bateria tipo="leve" percentual={62} tamanho={tamanho} />,
      );
      const recorte = estilo('recorte-do-liquido');
      expect(recorte.left).toBe(medidasDaBateria.faixa);
      expect(recorte.right).toBe(medidasDaBateria.faixa);
      expect(recorte.bottom).toBe(medidasDaBateria.faixa);
      expect(medidasDaBateria.faixa).toBeGreaterThanOrEqual(2);
      // Quinas de baixo arredondadas, e o que passa é recortado.
      expect(recorte.borderBottomLeftRadius).toBe(
        medidasDaBateria.raioDoLiquido,
      );
      expect(recorte.borderBottomRightRadius).toBe(
        medidasDaBateria.raioDoLiquido,
      );
      expect(recorte.overflow).toBe('hidden');
      expect(estilo('liquido').backgroundColor).toBe(coresDoTema.liquidoLeve);
    },
  );

  it.each(recuados)(
    '%s: contorno, interior e líquido com as cores do tema',
    async (tamanho) => {
      const medidasDaBateria = tamanhoDaBateria[tamanho];
      await aparecer(
        tema,
        <Bateria tipo="pesado" percentual={38} tamanho={tamanho} />,
      );
      for (const id of ['corpo', 'terminal']) {
        const estiloDoNo = estilo(id);
        expect(estiloDoNo.borderColor).toBe(coresDoTema.contornoDaBateria);
        expect(estiloDoNo.backgroundColor).toBe(coresDoTema.interiorDaBateria);
      }
      expect(estilo('corpo').borderWidth).toBe(medidasDaBateria.contorno);
      expect(estilo('liquido').backgroundColor).toBe(coresDoTema.liquidoPesado);
    },
  );

  it.each(recuados)(
    '%s: reflexo com valor, em aria-hidden, abaixo do líquido, nome inalterado',
    async (tamanho) => {
      await aparecer(
        tema,
        <Bateria tipo="leve" percentual={62} tamanho={tamanho} />,
      );
      const reflexo = screen.getByTestId('reflexo', { hidden: true });
      expect(reflexo.props['aria-hidden']).toBe(true);
      expect(StyleSheet.flatten(reflexo.props.style).backgroundColor).toBe(
        coresDoTema.reflexoDaBateria,
      );
      expect(screen.getByRole('img', { name: 'Leve 62%' })).toBeTruthy();
      // Abaixo do líquido na ordem das camadas: vem antes dele no corpo.
      const json = JSON.stringify(screen.toJSON());
      expect(json.indexOf('"reflexo"')).toBeGreaterThan(-1);
      expect(json.indexOf('"reflexo"')).toBeLessThan(
        json.indexOf('"recorte-do-liquido"'),
      );
    },
  );
});

const niveis = recuados.flatMap((tamanhoRecuado) =>
  [1, 50, 62, 100].map((percentual) => [tamanhoRecuado, percentual] as const),
);

describe('nível da onda', () => {
  it.each(niveis)(
    '%s com %i%%: a média da onda coincide com o percentual (±1 px)',
    async (tamanho, percentual) => {
      const medidasDaBateria = tamanhoDaBateria[tamanho];
      await aparecer(
        'claro',
        <Bateria tipo="leve" percentual={percentual} tamanho={tamanho} />,
      );
      const recorte = estilo('recorte-do-liquido');
      const base = estilo('base-do-liquido');
      const liquido = estilo('liquido');
      const onda = estilo('onda');
      // Tudo lido do estilo renderizado. Interior recuado = do recorte
      // (contorno dos dois lados descontado) menos a folga de cima.
      const alturaDoRecorte =
        medidasDaBateria.altura -
        2 * medidasDaBateria.contorno -
        (recorte.bottom as number);
      const alturaDaBase = alturaDoRecorte - (base.top as number);
      const alturaDoLiquido =
        (parseFloat(String(liquido.height)) / 100) * alturaDaBase;
      const alturaDaOnda = onda.height as number;
      // Linha média do desenho: metade da altura do SVG, abaixo do topo dele.
      const mediaDaOnda =
        alturaDoLiquido - ((onda.top as number) + alturaDaOnda / 2);
      expect(
        Math.abs(mediaDaOnda - (percentual / 100) * alturaDaBase),
      ).toBeLessThanOrEqual(1);
      // A crista não cruza o contorno: sobe altura/4 mais meio traço, e a
      // folga de cima da base comporta isso, também com 100%.
      expect(base.top as number).toBeGreaterThanOrEqual(
        alturaDaOnda / 4 + 0.75,
      );
      expect(recorte.top).toBe(0);
    },
  );
});

describe('raio, terminal e rótulo', () => {
  it.each(recuados)(
    '%s: raio de 12% da largura e terminal de 9% da altura (±1 px)',
    async (tamanho) => {
      const medidasDaBateria = tamanhoDaBateria[tamanho];
      // Médio e grande: 12% da largura. O cartão usa o raio medido na D-08
      // (14,5), conferido no teste seguinte.
      if (tamanho !== 'cartao') {
        expect(
          Math.abs(medidasDaBateria.raio - 0.12 * medidasDaBateria.largura),
        ).toBeLessThanOrEqual(1);
      }
      expect(
        Math.abs(
          medidasDaBateria.terminalAltura - 0.09 * medidasDaBateria.altura,
        ),
      ).toBeLessThanOrEqual(1);
      await aparecer(
        'claro',
        <Bateria tipo="leve" percentual={62} tamanho={tamanho} />,
      );
      const corpo = estilo('corpo');
      const terminal = estilo('terminal');
      expect(corpo.width).toBe(medidasDaBateria.largura);
      expect(corpo.height).toBe(medidasDaBateria.altura);
      expect(corpo.borderRadius).toBe(medidasDaBateria.raio);
      expect(terminal.width).toBe(medidasDaBateria.terminal);
      expect(terminal.height).toBe(medidasDaBateria.terminalAltura);
    },
  );

  it('cartão confere com a D-08: 90 por 114, contorno 2, raio e terminal', () => {
    const medidasDaBateria = tamanhoDaBateria.cartao;
    expect([
      medidasDaBateria.largura,
      medidasDaBateria.altura,
      medidasDaBateria.contorno,
      medidasDaBateria.terminal,
    ]).toEqual([90, 114, 2, 32]);
    // Medido por pixel na prancha 2x, claro e escuro: raio 14,5 e terminal
    // visível acima do corpo 11.
    expect(Math.abs(medidasDaBateria.raio - 14.5)).toBeLessThanOrEqual(1);
    expect(Math.abs(medidasDaBateria.terminalAltura - 11)).toBeLessThanOrEqual(
      1,
    );
  });

  it('cada tamanho tem o seu token de rótulo', async () => {
    expect(tamanhoDoRotulo).toEqual({
      grande: 22,
      cartao: 19,
      medio: 16,
      compacto: 16,
    });
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={62} tamanho="cartao" />,
    );
    expect(
      StyleSheet.flatten(
        screen.getByText('Leve 62%', { hidden: true }).props.style,
      ).fontSize,
    ).toBe(19);
  });

  it('a compacta não mudou: 16 por 19, terminal 7 (4 acima), contorno 1, sem faixa', () => {
    const medidasDaBateria = tamanhoDaBateria.compacto;
    expect([
      medidasDaBateria.largura,
      medidasDaBateria.altura,
      medidasDaBateria.terminal,
      medidasDaBateria.terminalAltura,
      medidasDaBateria.contorno,
      medidasDaBateria.raio,
      medidasDaBateria.faixa,
    ]).toEqual([16, 19, 7, 4, 1, 4, 0]);
  });
});

describe('compacta como no #148', () => {
  it('a onda usa topo = 1 - altura, líquido em % do interior e sem recorte', async () => {
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={62} tamanho="compacto" />,
    );
    expect(estilo('onda').top).toBe(
      1 - movimentoDaBateria.alturaDaOnda.compacto,
    );
    expect(estilo('liquido').height).toBe('62%');
    expect(
      screen.queryByTestId('recorte-do-liquido', { hidden: true }),
    ).toBeNull();
    expect(estilo('corpo').borderRadius).toBe(4);
    expect(estilo('terminal').height).toBe(4);
  });
});

describe('movimento', () => {
  it('"reduzir movimento" para a onda no CSS e nada é animado por JavaScript', () => {
    const css = readFileSync(
      join(__dirname, '..', 'onda-da-bateria.web.css'),
      'utf8',
    );
    const reduzido = css.slice(css.indexOf('prefers-reduced-motion'));
    expect(reduzido).toMatch(/animation:\s*none/);
    for (const arquivo of ['bateria.tsx', 'onda-da-bateria.web.tsx']) {
      const codigo = readFileSync(join(__dirname, '..', arquivo), 'utf8');
      expect(codigo).not.toMatch(/requestAnimationFrame|setInterval|Animated/);
    }
  });
});
