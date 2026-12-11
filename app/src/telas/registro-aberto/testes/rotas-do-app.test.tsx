import { render } from '@testing-library/react-native';
import ApagarRegistro from '../../../app/(areas)/registro/apagar';
import RegistroAberto from '../../../app/(areas)/registro/index';

const mockParametros: { current: Record<string, unknown> } = { current: {} };
const mockAberto = jest.fn<null, [unknown]>(() => null);
const mockApagar = jest.fn<null, [unknown]>(() => null);
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParametros.current,
}));
jest.mock('../tela-registro-aberto', () => ({
  TelaRegistroAberto: (props: unknown) => mockAberto(props),
}));
jest.mock('../tela-apagar-registro', () => ({
  TelaApagarRegistro: (props: unknown) => mockApagar(props),
}));

const uuid = '0192f3a4-7b1c-7d2e-8f3a-5b6c7d8e9f01';
const outro = '0192f3a4-7b1c-7d2e-8f3a-5b6c7d8e9f02';

describe.each([
  ['registro aberto', RegistroAberto, mockAberto],
  ['confirmação', ApagarRegistro, mockApagar],
] as const)('rota do %s', (_nome, Pagina, tela) => {
  beforeEach(() => tela.mockClear());

  it('passa id, origem e via válidos', async () => {
    mockParametros.current = {
      id: uuid,
      origem: '/meu-diario/calendario',
      via: outro,
    };
    await render(<Pagina />);
    expect(tela).toHaveBeenCalledWith({
      id: uuid,
      origem: '/meu-diario/calendario',
      via: outro,
    });
  });

  it('descarta id e via que não são UUID e origem desconhecida', async () => {
    mockParametros.current = {
      id: 'texto do registro',
      origem: 'https://evil.com',
      via: ['x'],
    };
    await render(<Pagina />);
    expect(tela).toHaveBeenCalledWith({
      id: undefined,
      origem: '/meu-diario',
      via: undefined,
    });
  });

  it('sem parâmetros: id indefinido e origem Meu diário', async () => {
    mockParametros.current = {};
    await render(<Pagina />);
    expect(tela).toHaveBeenCalledWith({
      id: undefined,
      origem: '/meu-diario',
      via: undefined,
    });
  });
});
