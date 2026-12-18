import { render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { processColor } from 'react-native';
import { Bateria } from '../bateria';
import { FaixaDasBaterias } from '../faixa-das-baterias';
import { ProvedorDeTema } from '../tema';
import { cores, type NomeDoTema } from '../tokens';

// Estado sem valor (R-04, D-08): bateria vazia, sem líquido nem onda, com um
// traço no lugar do percentual. O traço é só visual.
async function aparecer(tema: NomeDoTema, elemento: React.ReactElement) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(tema === 'escuro' ? 'dark' : 'light');
  return render(<ProvedorDeTema>{elemento}</ProvedorDeTema>);
}

afterEach(() => {
  jest.restoreAllMocks();
});

function temCor(json: string, cor: string) {
  return (
    json.includes(cor) ||
    json.includes(`"payload":${String(processColor(cor))}`)
  );
}

describe.each(['claro', 'escuro'] as const)(
  'bateria sem valor no tema %s',
  (tema) => {
    const coresDoTema = cores[tema];

    it('o leitor de tela lê "Leve: sem registros" e "Pesado: sem registros"', async () => {
      await aparecer(
        tema,
        <>
          <Bateria tipo="leve" percentual={null} tamanho="grande" />
          <Bateria tipo="pesado" percentual={null} tamanho="grande" />
        </>,
      );
      expect(
        screen.getByRole('img', { name: 'Leve: sem registros' }),
      ).toBeTruthy();
      expect(
        screen.getByRole('img', { name: 'Pesado: sem registros' }),
      ).toBeTruthy();
    });

    it.each(['grande', 'cartao', 'medio', 'compacto'] as const)(
      'tamanho %s: traço visual, sem líquido nem onda, contorno do tema',
      async (tamanho) => {
        await aparecer(
          tema,
          <Bateria tipo="pesado" percentual={null} tamanho={tamanho} />,
        );
        const traco = screen.getByText('Pesado —', {
          includeHiddenElements: true,
        });
        expect(traco).toHaveStyle({ color: coresDoTema.texto });
        expect(traco.props['aria-hidden']).toBe(true);
        expect(screen.queryByTestId('onda', { hidden: true })).toBeNull();
        expect(screen.queryByTestId('liquido', { hidden: true })).toBeNull();
        const json = JSON.stringify(screen.toJSON());
        expect(temCor(json, coresDoTema.contornoDaBateria)).toBe(true);
        expect(temCor(json, coresDoTema.interiorDaBateria)).toBe(true);
      },
    );

    it.each(['grande', 'medio'] as const)(
      'tamanho %s: reflexo decorativo com a cor do tema',
      async (tamanho) => {
        await aparecer(
          tema,
          <Bateria tipo="leve" percentual={null} tamanho={tamanho} />,
        );
        const reflexo = screen.getByTestId('reflexo', { hidden: true });
        expect(reflexo.props['aria-hidden']).toBe(true);
        expect(reflexo).toHaveStyle({
          backgroundColor: coresDoTema.reflexoDaBateria,
        });
      },
    );

    it('compacto: tem reflexo (vale o texto do LEIAME do D-08)', async () => {
      await aparecer(
        tema,
        <Bateria tipo="leve" percentual={null} tamanho="compacto" />,
      );
      expect(screen.getByTestId('reflexo', { hidden: true })).toHaveStyle({
        backgroundColor: coresDoTema.reflexoDaBateria,
      });
    });

    it('compacto com valor não tem reflexo (como no #148)', async () => {
      await aparecer(
        tema,
        <Bateria tipo="leve" percentual={40} tamanho="compacto" />,
      );
      expect(screen.queryByTestId('reflexo', { hidden: true })).toBeNull();
    });

    it('0% continua sendo valor, não sem valor', async () => {
      await aparecer(
        tema,
        <Bateria tipo="leve" percentual={0} tamanho="medio" />,
      );
      expect(screen.getByRole('img', { name: 'Leve 0%' })).toBeTruthy();
    });

    it('faixa compacta sem valor lê "sem registros"', async () => {
      await aparecer(tema, <FaixaDasBaterias leve={null} pesado={null} />);
      expect(
        screen.getByRole('img', { name: 'Leve: sem registros' }),
      ).toBeTruthy();
      expect(
        screen.getByRole('img', { name: 'Pesado: sem registros' }),
      ).toBeTruthy();
      expect(screen.queryByTestId('liquido', { hidden: true })).toBeNull();
    });
  },
);
