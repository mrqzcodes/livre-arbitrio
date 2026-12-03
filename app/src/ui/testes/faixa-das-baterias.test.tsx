import { render, screen } from '@testing-library/react-native';
import { FaixaDasBaterias } from '../faixa-das-baterias';
import { ProvedorDeTema, TemaFixo } from '../tema';
import { navegacao } from '../tokens';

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
});
