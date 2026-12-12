import { render } from '@testing-library/react-native';
import ResponderRetorno from '../../../app/(areas)/registro/retorno';

const mockParametros: { current: Record<string, unknown> } = { current: {} };
const mockFluxo = jest.fn<null, [unknown]>(() => null);
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParametros.current,
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { nome: 'repositorio' },
}));
jest.mock('../fluxo-do-retorno', () => ({
  FluxoDoRetorno: (props: unknown) => mockFluxo(props),
}));

const uuid = '0192f3a4-7b1c-7d2e-8f3a-5b6c7d8e9f01';

describe('rota /registro/retorno', () => {
  beforeEach(() => mockFluxo.mockClear());

  it('passa o id válido e o repositório do app', async () => {
    mockParametros.current = { id: uuid };
    await render(<ResponderRetorno />);
    expect(mockFluxo).toHaveBeenCalledWith({
      id: uuid,
      repositorio: { nome: 'repositorio' },
    });
  });

  it.each([{ id: 'texto do registro' }, { id: ['x'] }, {}])(
    'id que não é UUID vira indefinido (%j)',
    async (parametros) => {
      mockParametros.current = parametros;
      await render(<ResponderRetorno />);
      expect(mockFluxo).toHaveBeenCalledWith({
        id: undefined,
        repositorio: { nome: 'repositorio' },
      });
    },
  );
});
