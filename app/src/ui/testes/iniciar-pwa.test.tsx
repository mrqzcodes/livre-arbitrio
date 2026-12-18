import { act, render } from '@testing-library/react-native';
import {
  iniciarPwa,
  useIniciarPwa,
  type DependenciasDoPwa,
} from '../iniciar-pwa';

const mockRegistrar = jest.fn();
const mockPedir = jest.fn();

jest.mock('../../dados/registrar-service-worker', () => ({
  registrarServiceWorker: () => mockRegistrar(),
}));
jest.mock('../../dados/armazenamento-persistente', () => ({
  pedirArmazenamentoPersistente: () => mockPedir(),
}));
jest.mock('../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { lerPreferencia: () => Promise.resolve(undefined) },
}));

function dependencias(
  ler: () => Promise<unknown>,
): DependenciasDoPwa & { registrar: jest.Mock; pedir: jest.Mock } {
  return {
    registrar: jest.fn().mockResolvedValue(true),
    pedir: jest.fn().mockResolvedValue(undefined),
    repositorio: { lerPreferencia: jest.fn(ler) },
  };
}

describe('iniciarPwa', () => {
  it('registra o service worker e pede quando a preferência não existe', async () => {
    const dependenciasFalsas = dependencias(async () => undefined);
    await iniciarPwa(dependenciasFalsas);
    expect(dependenciasFalsas.registrar).toHaveBeenCalledTimes(1);
    expect(dependenciasFalsas.repositorio.lerPreferencia).toHaveBeenCalledWith(
      'armazenamento_persistente',
    );
    expect(dependenciasFalsas.pedir).toHaveBeenCalledTimes(1);
  });

  it('pede quando a preferência vale false', async () => {
    const dependenciasFalsas = dependencias(async () => false);
    await iniciarPwa(dependenciasFalsas);
    expect(dependenciasFalsas.pedir).toHaveBeenCalledTimes(1);
  });

  it('não pede quando a preferência vale true', async () => {
    const dependenciasFalsas = dependencias(async () => true);
    await iniciarPwa(dependenciasFalsas);
    expect(dependenciasFalsas.registrar).toHaveBeenCalledTimes(1);
    expect(dependenciasFalsas.pedir).not.toHaveBeenCalled();
  });

  it('nada quebra se a leitura falhar, e não pede', async () => {
    const dependenciasFalsas = dependencias(async () => {
      throw new Error('falha');
    });
    await expect(iniciarPwa(dependenciasFalsas)).resolves.toBeUndefined();
    expect(dependenciasFalsas.pedir).not.toHaveBeenCalled();
  });

  it('nada quebra se o registro falhar, e ainda cuida do pedido', async () => {
    const dependenciasFalsas = dependencias(async () => undefined);
    dependenciasFalsas.registrar.mockRejectedValue(new Error('falha'));
    await expect(iniciarPwa(dependenciasFalsas)).resolves.toBeUndefined();
    expect(dependenciasFalsas.pedir).toHaveBeenCalledTimes(1);
  });
});

describe('useIniciarPwa', () => {
  beforeEach(() => {
    mockRegistrar.mockReset().mockResolvedValue(true);
    mockPedir.mockReset().mockResolvedValue(undefined);
  });

  function Tela({ os }: { os: string }) {
    useIniciarPwa(os);
    return null;
  }

  async function abrir(os: string) {
    let tela!: ReturnType<typeof render>;
    await act(async () => {
      tela = render(<Tela os={os} />);
    });
    return tela;
  }

  it('na web, registra e pede uma vez só, mesmo ao renderizar de novo', async () => {
    const tela = await abrir('web');
    expect(mockRegistrar).toHaveBeenCalledTimes(1);
    expect(mockPedir).toHaveBeenCalledTimes(1);
    await act(async () => {
      tela.rerender(<Tela os="web" />);
    });
    expect(mockRegistrar).toHaveBeenCalledTimes(1);
    expect(mockPedir).toHaveBeenCalledTimes(1);
  });

  it.each(['ios', 'android'])('em %s, não faz nada', async (os) => {
    await abrir(os);
    expect(mockRegistrar).not.toHaveBeenCalled();
    expect(mockPedir).not.toHaveBeenCalled();
  });
});
