import * as ReactNative from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { reiniciarPreferenciaEmMemoria } from '../preferencia-de-tema';
import { Painel } from '../painel';
import { ProvedorDeTema } from '../tema';
import { TituloDaArea } from '../titulo-da-area';
import { cores, navegacao, tamanhoDeTexto } from '../tokens';

const mockLargura = jest.fn<number, []>();
jest.mock('../largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura(),
}));

jest.setTimeout(30000);

afterEach(() => {
  jest.restoreAllMocks();
  reiniciarPreferenciaEmMemoria();
});

const temas = [
  ['light', 'claro'],
  ['dark', 'escuro'],
] as const;

describe('título da área: tamanho e peso (VF-05)', () => {
  it('os tokens são 30 e 36 px (decisão 4)', () => {
    expect(tamanhoDeTexto.tituloDaPagina).toEqual({
      celular: 30,
      computador: 36,
    });
  });

  describe.each(temas)('tema %s', (esquema, nome) => {
    it.each([
      [320, 30],
      [navegacao.pontoDeDuasColunas - 1, 30],
      [navegacao.pontoDeDuasColunas, 36],
      [1440, 36],
    ])('com janela de %i px, %i px e negrito', async (largura, tamanho) => {
      jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(esquema);
      mockLargura.mockReturnValue(largura);
      await render(
        <ProvedorDeTema>
          <TituloDaArea titulo="Pilares" />
        </ProvedorDeTema>,
      );
      expect(screen.getByRole('heading', { name: 'Pilares' })).toHaveStyle({
        fontSize: tamanho,
        fontWeight: '700',
        color: cores[nome].texto,
      });
    });

    it('o título de seção do painel mede 22 px em seminegrito', async () => {
      jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(esquema);
      await render(
        <ProvedorDeTema>
          <Painel titulo="Neste aparelho">{null}</Painel>
        </ProvedorDeTema>,
      );
      expect(
        screen.getByRole('heading', { name: 'Neste aparelho' }),
      ).toHaveStyle({ fontSize: 22, fontWeight: '600' });
    });
  });
});
