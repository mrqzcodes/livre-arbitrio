import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native';
import { ProvedorDeTema } from '../../../ui/tema';
import {
  haAvisoDeApagado,
  lerFase,
  reiniciarBoasVindas,
} from '../../boas-vindas/estado';
import {
  avisarRegistroGuardado,
  lerVolta,
  marcarComoVistas,
  semVolta,
} from '../../diario/volta-ao-diario';
import { textos } from '../textos';
import { TelaApagarDiario } from '../tela-apagar-diario';

const mockRoteador = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    useRouter: () => mockRoteador,
    usePathname: () => '/privacidade-e-dados/apagar',
    Link: ({
      href,
      children,
      onPress,
    }: {
      href: string;
      children: string;
      onPress?: (e: { preventDefault: () => void }) => void;
    }) => {
      const { createElement } = jest.requireActual('react');
      return createElement(
        Text,
        {
          role: 'link',
          onPress: () => {
            let impedido = false;
            onPress?.({ preventDefault: () => (impedido = true) });
            if (!impedido) mockRoteador.push(href);
          },
        },
        children,
      );
    },
  };
});
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));

beforeEach(() => {
  reiniciarBoasVindas();
  Object.values(mockRoteador).forEach((funcaoFalsa) => funcaoFalsa.mockClear());
  mockRoteador.canGoBack.mockReturnValue(true);
});

async function montar(apagarDiario = jest.fn(async () => {})) {
  const lerIdentificadorDoDiario = jest.fn(async () => null);
  await render(
    <ProvedorDeTema>
      <TelaApagarDiario
        repositorio={{
          apagarDiario,
          lerIdentificadorDoDiario,
        }}
      />
    </ProvedorDeTema>,
  );
  return { apagarDiario, lerIdentificadorDoDiario };
}

const campo = () => screen.getByLabelText(textos.rotuloDoCampo);
const botao = () => screen.getByRole('button', { name: textos.apagarDiario });

describe('Apagar o diário inteiro', () => {
  it('mostra título, lista, link, campo e botões', async () => {
    await montar();
    expect(await screen.findByText(textos.tituloDaConfirmacao)).toBeTruthy();
    textos.oQueAcontece.forEach((linha) =>
      expect(screen.getByText(linha)).toBeTruthy(),
    );
    expect(screen.getByText(textos.copiaLink)).toBeTruthy();
    expect(campo().props.autoCapitalize).toBe('characters');
    expect(campo().props.autoComplete).toBe('off');
    expect(campo().props.spellCheck).toBe(false);
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeTruthy();
    expect(botao().props['aria-disabled']).toBeFalsy();
  });

  it.each(['', 'APAGA', 'apagarr', 'sim', 'AP AGAR'])(
    'com %p: não apaga e o erro fica ligado ao campo',
    async (texto) => {
      const { apagarDiario } = await montar();
      await screen.findByText(textos.tituloDaConfirmacao);
      await fireEvent.changeText(campo(), texto);
      await fireEvent.press(botao());
      expect(apagarDiario).not.toHaveBeenCalled();
      expect(screen.getByText(textos.erroDoCampo)).toBeTruthy();
      expect(campo().props['aria-invalid']).toBe(true);
      expect(campo().props['aria-describedby']).toBeTruthy();
      expect(haAvisoDeApagado()).toBe(false);
    },
  );

  it.each(['APAGAR', 'apagar', 'Apagar', ' APAGAR '])(
    'com %p: apaga e liga o aviso depois',
    async (texto) => {
      let avisoAoApagar: boolean | undefined;
      const apagarDiario = jest.fn(async () => {
        avisoAoApagar = haAvisoDeApagado();
      });
      marcarComoVistas({ leve: 80, pesado: 20 });
      avisarRegistroGuardado('guardado');
      const { lerIdentificadorDoDiario } = await montar(apagarDiario);
      await screen.findByText(textos.tituloDaConfirmacao);
      await fireEvent.changeText(campo(), texto);
      await fireEvent.press(botao());
      await waitFor(() => expect(haAvisoDeApagado()).toBe(true));
      // O identificador novo passa a ser o conhecido por esta aba.
      expect(lerIdentificadorDoDiario).toHaveBeenCalledTimes(1);
      expect(apagarDiario).toHaveBeenCalledTimes(1);
      expect(avisoAoApagar).toBe(false);
      // O que o diário mostraria na volta some com ele.
      expect(lerVolta([])).toBe(semVolta);
      expect(lerFase()).toBe('mostrar');
      expect(mockRoteador.replace).not.toHaveBeenCalled();
    },
  );

  it('Enter no campo passa pela mesma checagem', async () => {
    const { apagarDiario } = await montar();
    await screen.findByText(textos.tituloDaConfirmacao);
    await fireEvent.changeText(campo(), 'x');
    await fireEvent(campo(), 'submitEditing');
    expect(apagarDiario).not.toHaveBeenCalled();
    expect(screen.getByText(textos.erroDoCampo)).toBeTruthy();
    await fireEvent.changeText(campo(), 'apagar');
    await fireEvent(campo(), 'submitEditing');
    await waitFor(() => expect(apagarDiario).toHaveBeenCalledTimes(1));
  });

  it('toque duplo apaga uma vez só; Cancelar e o link não fazem nada enquanto apaga', async () => {
    let concluir: () => void = () => {};
    const apagarDiario = jest.fn(
      () =>
        new Promise<void>((resolverPromessa) => (concluir = resolverPromessa)),
    );
    await montar(apagarDiario);
    await screen.findByText(textos.tituloDaConfirmacao);
    await fireEvent.changeText(campo(), 'APAGAR');
    // O Enter chama o `onSubmitEditing` direto, sem `act`: o `fireEvent` só
    // volta quando a promessa de apagar termina e não deixaria tocar de novo.
    const enviar = campo().props.onSubmitEditing as () => void;
    enviar();
    enviar();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    await fireEvent.press(screen.getByRole('link', { name: textos.copiaLink }));
    await act(async () => concluir());
    expect(apagarDiario).toHaveBeenCalledTimes(1);
    expect(mockRoteador.back).not.toHaveBeenCalled();
    expect(mockRoteador.push).not.toHaveBeenCalled();
    expect(haAvisoDeApagado()).toBe(true);
  });

  it('falha: sem boas-vindas, palavra mantida e pode tentar de novo', async () => {
    const apagarDiario = jest
      .fn<Promise<void>, []>()
      .mockRejectedValueOnce(new Error('falha'))
      .mockResolvedValueOnce(undefined);
    await montar(apagarDiario);
    await screen.findByText(textos.tituloDaConfirmacao);
    await fireEvent.changeText(campo(), 'APAGAR');
    await fireEvent.press(botao());
    await waitFor(() => expect(apagarDiario).toHaveBeenCalledTimes(1));
    expect(haAvisoDeApagado()).toBe(false);
    expect(lerFase()).toBe('lendo');
    expect(campo().props.value).toBe('APAGAR');
    expect(screen.getByText(textos.erroAoApagar)).toBeTruthy();
    expect(screen.queryByText(textos.erroDoCampo)).toBeNull();
    await fireEvent.press(botao());
    await waitFor(() => expect(haAvisoDeApagado()).toBe(true));
    expect(apagarDiario).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(textos.erroAoApagar)).toBeNull();
  });

  it('falha, depois palavra errada: só o erro do campo aparece', async () => {
    const apagarDiario = jest
      .fn<Promise<void>, []>()
      .mockRejectedValueOnce(new Error('falha'));
    await montar(apagarDiario);
    await screen.findByText(textos.tituloDaConfirmacao);
    await fireEvent.changeText(campo(), 'APAGAR');
    await fireEvent.press(botao());
    await screen.findByText(textos.erroAoApagar);
    await fireEvent.changeText(campo(), 'APAGA');
    await fireEvent.press(botao());
    expect(await screen.findByText(textos.erroDoCampo)).toBeTruthy();
    expect(screen.queryByText(textos.erroAoApagar)).toBeNull();
    expect(apagarDiario).toHaveBeenCalledTimes(1);
  });

  it('palavra errada, depois palavra certa com falha: só a falha aparece', async () => {
    const apagarDiario = jest
      .fn<Promise<void>, []>()
      .mockRejectedValueOnce(new Error('falha'));
    await montar(apagarDiario);
    await screen.findByText(textos.tituloDaConfirmacao);
    await fireEvent.changeText(campo(), 'APAGA');
    await fireEvent.press(botao());
    await screen.findByText(textos.erroDoCampo);
    await fireEvent.changeText(campo(), 'APAGAR');
    await fireEvent.press(botao());
    expect(await screen.findByText(textos.erroAoApagar)).toBeTruthy();
    expect(screen.queryByText(textos.erroDoCampo)).toBeNull();
    expect(campo().props['aria-invalid']).toBeFalsy();
  });

  it('segunda falha: a mensagem sai ao tentar e volta, sem log', async () => {
    const espioes = (['log', 'warn', 'error'] as const).map((metodo) =>
      jest.spyOn(console, metodo).mockImplementation(() => {}),
    );
    let rejeitar: (erro: Error) => void = () => {};
    const apagarDiario = jest
      .fn<Promise<void>, []>()
      .mockRejectedValueOnce(new Error('falha'))
      .mockReturnValueOnce(
        new Promise<void>((_resolver, rejeitarPromessa) => {
          rejeitar = rejeitarPromessa;
        }),
      );
    await montar(apagarDiario);
    await screen.findByText(textos.tituloDaConfirmacao);
    await fireEvent.changeText(campo(), 'apagar');
    await fireEvent.press(botao());
    await screen.findByText(textos.erroAoApagar);
    void fireEvent.press(botao());
    await waitFor(() =>
      expect(screen.queryByText(textos.erroAoApagar)).toBeNull(),
    );
    await act(async () => rejeitar(new Error('falha')));
    expect(await screen.findByText(textos.erroAoApagar)).toBeTruthy();
    expect(campo().props.value).toBe('apagar');
    expect(haAvisoDeApagado()).toBe(false);
    espioes.forEach((espiao) => expect(espiao).not.toHaveBeenCalled());
  });

  it('"exporte o diário" abre Exportar diário', async () => {
    await montar();
    await screen.findByText(textos.tituloDaConfirmacao);
    await fireEvent.press(screen.getByRole('link', { name: textos.copiaLink }));
    expect(mockRoteador.push).toHaveBeenCalledWith(
      '/privacidade-e-dados/exportar',
    );
  });

  it('Cancelar volta sem apagar', async () => {
    const { apagarDiario } = await montar();
    await screen.findByText(textos.tituloDaConfirmacao);
    await fireEvent.changeText(campo(), 'APAGAR');
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(mockRoteador.back).toHaveBeenCalled();
    expect(apagarDiario).not.toHaveBeenCalled();
  });
});
