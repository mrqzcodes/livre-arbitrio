import { render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { processColor } from 'react-native';
import { Bateria } from '../bateria';
import { ProvedorDeTema } from '../tema';
import { cores, movimentoDaBateria, type NomeDoTema } from '../tokens';

// No nativo a onda é a mesma, parada e sem animação (a animada nativa fica
// para quando entrarem Android e iOS). A onda que se move é a do web, em
// bateria.web.test.tsx.
async function aparecer(tema: NomeDoTema, elemento: React.ReactElement) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(tema === 'escuro' ? 'dark' : 'light');
  return render(<ProvedorDeTema>{elemento}</ProvedorDeTema>);
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('onda no nativo: parada', () => {
  it('não usa Animated: nenhuma animação é criada', async () => {
    const timing = jest.spyOn(ReactNative.Animated, 'timing');
    const loop = jest.spyOn(ReactNative.Animated, 'loop');
    await aparecer(
      'claro',
      <>
        <Bateria tipo="leve" percentual={62} tamanho="grande" />
        <Bateria tipo="pesado" percentual={38} tamanho="compacto" />
      </>,
    );
    expect(timing).not.toHaveBeenCalled();
    expect(loop).not.toHaveBeenCalled();
  });

  it('o líquido tem a altura do percentual', async () => {
    await aparecer(
      'claro',
      <Bateria tipo="leve" percentual={62} tamanho="medio" />,
    );
    const estilo = ReactNative.StyleSheet.flatten(
      screen.getByTestId('liquido', { hidden: true }).props.style,
    );
    expect(estilo.height).toBe('62%');
  });

  it('os ciclos de Leve e Pesado são diferentes', () => {
    expect(movimentoDaBateria.cicloLeve).toBe(4400);
    expect(movimentoDaBateria.cicloPesado).toBe(5800);
  });
});

// O Svg guarda a cor já processada pelo React Native.
function temCor(json: string, cor: string) {
  return (
    json.includes(cor) ||
    json.includes(`"payload":${String(processColor(cor))}`)
  );
}

describe.each(['claro', 'escuro'] as const)('bateria no tema %s', (tema) => {
  const coresDoTema = cores[tema];

  it('leitor de tela lê "Leve 62%" e "Pesado 38%"', async () => {
    await aparecer(
      tema,
      <>
        <Bateria tipo="leve" percentual={62} tamanho="grande" />
        <Bateria tipo="pesado" percentual={38} tamanho="grande" />
      </>,
    );
    expect(screen.getByRole('img', { name: 'Leve 62%' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Pesado 38%' })).toBeTruthy();
  });

  it.each(['grande', 'medio', 'compacto'] as const)(
    'tamanho %s mostra nome e percentual',
    async (tamanho) => {
      await aparecer(
        tema,
        <Bateria tipo="pesado" percentual={38} tamanho={tamanho} />,
      );
      expect(
        screen.getByText('Pesado 38%', { includeHiddenElements: true }),
      ).toHaveStyle({ color: coresDoTema.texto });
    },
  );

  it('Leve usa verde e a crista própria, com contorno e interior do tema', async () => {
    await aparecer(
      tema,
      <Bateria tipo="leve" percentual={62} tamanho="medio" />,
    );
    const json = JSON.stringify(screen.toJSON());
    expect(temCor(json, coresDoTema.contornoDaBateria)).toBe(true);
    expect(temCor(json, coresDoTema.interiorDaBateria)).toBe(true);
    expect(temCor(json, coresDoTema.liquidoLeve)).toBe(true);
    expect(temCor(json, coresDoTema.cristaLeve)).toBe(true);
  });

  it('Pesado usa terracota e a crista própria', async () => {
    await aparecer(
      tema,
      <Bateria tipo="pesado" percentual={38} tamanho="medio" />,
    );
    const json = JSON.stringify(screen.toJSON());
    expect(temCor(json, coresDoTema.liquidoPesado)).toBe(true);
    expect(temCor(json, coresDoTema.cristaPesado)).toBe(true);
  });

  it('arredonda e limita o rótulo ao desenho', async () => {
    await aparecer(
      tema,
      <>
        <Bateria tipo="leve" percentual={61.6} tamanho="medio" />
        <Bateria tipo="pesado" percentual={140} tamanho="medio" />
      </>,
    );
    expect(screen.getByRole('img', { name: 'Leve 62%' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Pesado 100%' })).toBeTruthy();
  });

  it('0% não desenha líquido', async () => {
    await aparecer(
      tema,
      <Bateria tipo="leve" percentual={0} tamanho="medio" />,
    );
    expect(screen.queryByTestId('onda', { hidden: true })).toBeNull();
    expect(screen.queryByTestId('liquido', { hidden: true })).toBeNull();
  });
});
