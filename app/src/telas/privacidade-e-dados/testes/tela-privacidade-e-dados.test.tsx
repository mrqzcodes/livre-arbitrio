import { fireEvent, render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { reiniciarPreferenciaEmMemoria } from '../../../ui/preferencia-de-tema';
import { ProvedorDeTema } from '../../../ui/tema';
import { cores, linhaDeLista } from '../../../ui/tokens';
import { PaginaInterna } from '../pagina-interna';
import { TelaPrivacidadeEDados } from '../tela-privacidade-e-dados';

const mockRoteador = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
};
jest.mock('expo-router', () => ({
  useRouter: () => mockRoteador,
  usePathname: () => '/privacidade-e-dados',
}));
const mockInstalado = jest.fn(() => false);
jest.mock('../use-instalado', () => ({
  useInstalado: () => mockInstalado(),
}));

jest.setTimeout(30000);

beforeEach(() => {
  Object.values(mockRoteador).forEach((funcaoFalsa) => funcaoFalsa.mockClear());
  mockInstalado.mockReturnValue(false);
});
afterEach(() => {
  jest.restoreAllMocks();
  reiniciarPreferenciaEmMemoria();
});

const temas = [
  ['light', 'claro'],
  ['dark', 'escuro'],
] as const;

describe.each(temas)('tema %s', (esquema, nome) => {
  beforeEach(() => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(esquema);
  });

  it('linhas de 56 px com ícone, nome e seta; abrem as páginas', async () => {
    await render(
      <ProvedorDeTema>
        <TelaPrivacidadeEDados />
      </ProvedorDeTema>,
    );
    expect(linhaDeLista.altura).toBe(56);
    for (const [rotulo, caminho] of [
      ['Exportar diário', '/privacidade-e-dados/exportar'],
      ['Importar diário', '/privacidade-e-dados/importar'],
      ['Instalar na tela inicial', '/privacidade-e-dados/instalar'],
    ]) {
      const linha = screen.getByRole('link', { name: rotulo });
      expect(linha).toHaveStyle({ minHeight: 56 });
      await fireEvent.press(linha);
      expect(mockRoteador.push).toHaveBeenLastCalledWith(caminho);
    }
  });

  it('variante instalada: sinal de feito e sem link', async () => {
    mockInstalado.mockReturnValue(true);
    await render(
      <ProvedorDeTema>
        <TelaPrivacidadeEDados />
      </ProvedorDeTema>,
    );
    expect(screen.getByText('Instalado na tela inicial')).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Instal/ })).toBeNull();
    expect(screen.getAllByRole('link')).toHaveLength(2);
  });

  it('Aparência: Verde de seleção na marcada e troca ao tocar', async () => {
    await render(
      <ProvedorDeTema>
        <TelaPrivacidadeEDados />
      </ProvedorDeTema>,
    );
    expect(screen.getByRole('radio', { name: 'Automático' })).toHaveStyle({
      backgroundColor: cores[nome].selecionada,
      minHeight: 44,
    });
    await fireEvent.press(screen.getByRole('radio', { name: 'Claro' }));
    expect(
      screen.getByRole('radio', { name: 'Claro', checked: true }),
    ).toHaveStyle({ backgroundColor: cores[nome].selecionada });
  });

  it('o botão de apagar é de contorno de 48 px, na cor de erro, e navega', async () => {
    await render(
      <ProvedorDeTema>
        <TelaPrivacidadeEDados />
      </ProvedorDeTema>,
    );
    const botao = screen.getByRole('button', {
      name: 'Apagar o diário inteiro',
    });
    expect(botao).toHaveStyle({
      minHeight: 48,
      borderColor: cores[nome].erro,
      backgroundColor: 'transparent',
    });
    await fireEvent.press(botao);
    expect(mockRoteador.push).toHaveBeenCalledWith(
      '/privacidade-e-dados/apagar',
    );
  });
});

describe('página de dentro', () => {
  it('voltar usa o histórico; sem histórico vai à área', async () => {
    await render(
      <ProvedorDeTema>
        <PaginaInterna titulo="Exportar diário" />
      </ProvedorDeTema>,
    );
    expect(
      screen.getByRole('heading', { name: 'Exportar diário' }),
    ).toBeTruthy();
    const voltar = screen.getByRole('link', { name: 'Privacidade e dados' });
    expect(voltar).toHaveStyle({ minHeight: 44 });
    await fireEvent.press(voltar);
    expect(mockRoteador.back).toHaveBeenCalled();
    mockRoteador.canGoBack.mockReturnValue(false);
    await fireEvent.press(voltar);
    expect(mockRoteador.replace).toHaveBeenCalledWith('/privacidade-e-dados');
  });
});
