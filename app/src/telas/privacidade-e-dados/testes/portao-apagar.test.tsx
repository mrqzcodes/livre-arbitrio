import { Slot } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { ProvedorDeTema } from '../../../ui/tema';
import { reiniciarBoasVindas } from '../../boas-vindas/estado';
import { PortaoDasBoasVindas } from '../../boas-vindas/portao';
import { textos as textosDasBoasVindas } from '../../boas-vindas/textos';
import { textos } from '../textos';
import { TelaApagarDiario } from '../tela-apagar-diario';

jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));

beforeEach(() => reiniciarBoasVindas());

describe('Fluxo de apagar o diário com o roteador e o portão', () => {
  it('apaga, mostra as boas-vindas com o aviso e Começar leva a Meu diário', async () => {
    const apagarDiario = jest.fn(async () => {});
    const repositorio = {
      lerPreferencia: jest.fn(async () => true),
      gravarPreferencia: jest.fn(async () => {}),
    };
    await renderRouter(
      {
        _layout: () => (
          <ProvedorDeTema>
            <PortaoDasBoasVindas repositorio={repositorio}>
              <Slot />
            </PortaoDasBoasVindas>
          </ProvedorDeTema>
        ),
        apagar: () => (
          <TelaApagarDiario
            repositorio={{
              apagarDiario,
              lerIdentificadorDoDiario: async () => null,
            }}
          />
        ),
        'meu-diario': () => <Text>Tela Meu diário</Text>,
      },
      { initialUrl: '/apagar' },
    );
    expect(await screen.findByText(textos.tituloDaConfirmacao)).toBeTruthy();
    await fireEvent.changeText(
      screen.getByLabelText(textos.rotuloDoCampo),
      'apagar',
    );
    await fireEvent.press(
      screen.getByRole('button', { name: textos.apagarDiario }),
    );
    expect(await screen.findByText(textosDasBoasVindas.titulo)).toBeTruthy();
    expect(
      await screen.findByText(
        'O diário foi apagado deste aparelho.',
        {},
        { timeout: 15000 },
      ),
    ).toBeTruthy();
    expect(apagarDiario).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Começar' }));
    expect(await screen.findByText('Tela Meu diário')).toBeTruthy();
    expect(screen).toHavePathname('/meu-diario');
  });
});
