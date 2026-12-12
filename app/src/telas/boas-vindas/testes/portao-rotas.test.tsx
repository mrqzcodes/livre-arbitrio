import { Slot } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';
import { ProvedorDeTema } from '../../../ui/tema';
import { reiniciarBoasVindas } from '../estado';
import { PortaoDasBoasVindas } from '../portao';
import { textos } from '../textos';

jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));

beforeEach(() => reiniciarBoasVindas());

function montar(vista: boolean, gravar = jest.fn(async () => {})) {
  const repositorio = {
    lerPreferencia: jest.fn(async () => (vista ? true : undefined)),
    gravarPreferencia: gravar,
  };
  return renderRouter(
    {
      _layout: () => (
        <ProvedorDeTema>
          <PortaoDasBoasVindas repositorio={repositorio}>
            <Slot />
          </PortaoDasBoasVindas>
        </ProvedorDeTema>
      ),
      pilares: () => <Text>Tela Pilares</Text>,
      'meu-diario': () => <Text>Tela Meu diário</Text>,
    },
    { initialUrl: '/pilares' },
  );
}

describe('Portão com o roteador de verdade', () => {
  it('sem a marca: abre /pilares, mostra as boas-vindas, e Começar leva a /meu-diario', async () => {
    const gravar = jest.fn(async () => {});
    await montar(false, gravar);
    expect(await screen.findByText(textos.titulo)).toBeTruthy();
    // A rota pedida não aparece antes.
    expect(screen.queryByText('Tela Pilares')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Começar' }));
    expect(await screen.findByText('Tela Meu diário')).toBeTruthy();
    expect(screen).toHavePathname('/meu-diario');
    expect(screen.queryByText('Tela Pilares')).toBeNull();
    expect(screen.queryByText(textos.titulo)).toBeNull();
    expect(gravar).toHaveBeenCalledWith('boas_vindas_vista', true);
  });

  it('com a marca: a rota pedida abre direto', async () => {
    await montar(true);
    expect(await screen.findByText('Tela Pilares')).toBeTruthy();
    expect(screen.queryByText(textos.titulo)).toBeNull();
    expect(screen).toHavePathname('/pilares');
  });
});
