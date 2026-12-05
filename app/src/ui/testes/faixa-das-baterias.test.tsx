import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { FaixaDasBaterias } from '../faixa-das-baterias';
import { ProvedorDeTema, TemaFixo } from '../tema';
import { navegacao, tamanhoDaBateria } from '../tokens';

describe('faixa compacta das baterias', () => {
  it.each(['claro', 'escuro'] as const)(
    'mostra Leve e Pesado com nome e percentual no tema %s',
    async (nome) => {
      await render(
        <ProvedorDeTema>
          <TemaFixo nome={nome}>
            <FaixaDasBaterias leve={62} pesado={38} />
          </TemaFixo>
        </ProvedorDeTema>,
      );
      expect(screen.getByRole('img', { name: 'Leve 62%' })).toBeTruthy();
      expect(screen.getByRole('img', { name: 'Pesado 38%' })).toBeTruthy();
    },
  );

  it('tem 44 px de altura mínima, como na prancha do D-01', () => {
    expect(navegacao.alturaDaFaixaDasBaterias).toBe(44);
  });

  it('a bateria compacta tem cerca de 16 por 23 px, como na prancha D-01', () => {
    const { largura, altura, contorno } = tamanhoDaBateria.compacto;
    expect(largura).toBe(16);
    expect(altura + contorno * 2 + 2).toBe(23);
  });

  it('divisória de 24 px e rótulo de 16 px, como na prancha D-01', async () => {
    await render(
      <ProvedorDeTema>
        <FaixaDasBaterias leve={62} pesado={38} />
      </ProvedorDeTema>,
    );
    const divisoria = screen.getByTestId('divisoria', { hidden: true });
    expect(StyleSheet.flatten(divisoria.props.style).height).toBe(24);
    const rotulo = screen.getByText('Leve 62%', {
      includeHiddenElements: true,
    });
    const estilo = StyleSheet.flatten(rotulo.props.style);
    expect(estilo.fontSize).toBe(16);
    // Tela estreita ou com zoom: o rótulo encolhe e quebra de linha.
    expect(estilo.flexShrink).toBe(1);
  });
});
