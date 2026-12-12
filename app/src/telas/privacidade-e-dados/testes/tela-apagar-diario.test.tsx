import {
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
import { textos } from '../textos';
import { TelaApagarDiario } from '../tela-apagar-diario';

const mockRoteador = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({
  useRouter: () => mockRoteador,
  usePathname: () => '/privacidade-e-dados/apagar',
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: {},
}));

beforeEach(() => {
  reiniciarBoasVindas();
  Object.values(mockRoteador).forEach((f) => f.mockClear());
  mockRoteador.canGoBack.mockReturnValue(true);
});

async function montar(apagarDiario = jest.fn(async () => {})) {
  await render(
    <ProvedorDeTema>
      <TelaApagarDiario repositorio={{ apagarDiario }} />
    </ProvedorDeTema>,
  );
  return { apagarDiario };
}

const campo = () => screen.getByLabelText(textos.rotuloDoCampo);
const botao = () => screen.getByRole('button', { name: textos.apagarDiario });

describe('Apagar o diário inteiro', () => {
  it('mostra título, lista, link, campo e botões', async () => {
    await montar();
    expect(await screen.findByText(textos.tituloDaConfirmacao)).toBeTruthy();
    textos.oQueAcontece.forEach((l) =>
      expect(screen.getByText(l)).toBeTruthy(),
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
      const ordem: string[] = [];
      const apagarDiario = jest.fn(async () => {
        ordem.push('apagou');
        expect(haAvisoDeApagado()).toBe(false);
      });
      await montar(apagarDiario);
      await screen.findByText(textos.tituloDaConfirmacao);
      await fireEvent.changeText(campo(), texto);
      await fireEvent.press(botao());
      await waitFor(() => expect(haAvisoDeApagado()).toBe(true));
      expect(apagarDiario).toHaveBeenCalledTimes(1);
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

  it('toque duplo apaga uma vez só', async () => {
    const apagarDiario = jest.fn(
      () => new Promise<void>((r) => setTimeout(r, 20)),
    );
    await montar(apagarDiario);
    await screen.findByText(textos.tituloDaConfirmacao);
    await fireEvent.changeText(campo(), 'APAGAR');
    // A guarda é um ref e vale também depois de concluir: um segundo toque
    // nunca apaga de novo.
    await fireEvent.press(botao());
    await fireEvent.press(botao());
    expect(apagarDiario).toHaveBeenCalledTimes(1);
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
    await fireEvent.press(botao());
    await waitFor(() => expect(haAvisoDeApagado()).toBe(true));
    expect(apagarDiario).toHaveBeenCalledTimes(2);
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
