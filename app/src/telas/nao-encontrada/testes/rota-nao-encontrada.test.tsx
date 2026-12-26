import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { reiniciarBoasVindas } from '../../boas-vindas/estado';
import { textos as textosDasBoasVindas } from '../../boas-vindas/textos';

const mockLerPreferencia = jest.fn();
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {
    lerPreferencia: () => mockLerPreferencia(),
    observarRegistros: (ouvinte: (registros: never[]) => void) => {
      let ativo = true;
      void Promise.resolve().then(() => ativo && ouvinte([]));
      return () => {
        ativo = false;
      };
    },
  },
}));

beforeEach(() => reiniciarBoasVindas());

const abrir = (endereco: string) =>
  renderRouter('./src/app', { initialUrl: endereco });

const titulo = { name: 'Página não encontrada', level: 1 };

describe('endereço que não existe', () => {
  it.each(['/endereco-que-nao-existe', '/meu-diario/nada/aqui'])(
    '%s mostra a página, sem menu nem o endereço, e o botão leva a Meu diário',
    async (endereco) => {
      mockLerPreferencia.mockResolvedValue(true);
      await abrir(endereco);
      expect(await screen.findByRole('heading', titulo)).toBeTruthy();
      expect(
        screen.getByText('Este endereço não existe no Livre Arbítrio.'),
      ).toBeTruthy();
      expect(screen.queryByRole('navigation')).toBeNull();
      expect(screen.queryByText(new RegExp(endereco.slice(1)))).toBeNull();
      await fireEvent.press(
        screen.getByRole('button', { name: 'Ir para Meu diário' }),
      );
      expect(screen).toHavePathname('/meu-diario');
      expect(
        await screen.findByRole('heading', { name: 'Meu diário' }),
      ).toBeTruthy();
      expect(screen.queryByRole('heading', titulo)).toBeNull();
    },
  );

  it('aparece antes de a marca das boas-vindas ser lida', async () => {
    mockLerPreferencia.mockReturnValue(new Promise(() => {}));
    await abrir('/endereco-que-nao-existe');
    expect(screen.getByRole('heading', titulo)).toBeTruthy();
  });

  it('sem as boas-vindas vistas, a página aparece e o botão passa por elas', async () => {
    mockLerPreferencia.mockResolvedValue(undefined);
    await abrir('/endereco-que-nao-existe');
    expect(await screen.findByRole('heading', titulo)).toBeTruthy();
    expect(screen.queryByText(textosDasBoasVindas.titulo)).toBeNull();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Ir para Meu diário' }),
    );
    expect(await screen.findByText(textosDasBoasVindas.titulo)).toBeTruthy();
    expect(screen.queryByRole('heading', titulo)).toBeNull();
  });
});
