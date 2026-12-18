import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import type { FonteDeRegistros } from '../../dados/bateria-principal';
import type { RegistroCompleto } from '../../dados/repositorio';
import { EstruturaDeNavegacao } from '../estrutura-de-navegacao';
import { FaixaDaLeitura, useLeituraDaFaixa } from '../faixa-ligada';
import { ProvedorDeTema, TemaFixo } from '../tema';

jest.mock('../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));
jest.mock('expo-router', () => ({
  usePathname: () => '/pilares',
  Link: ({ children }: { children: unknown }) => children,
}));
jest.mock('../largura-da-janela', () => ({ useLarguraDaJanela: () => 320 }));

function fonteFalsa() {
  let ouvinte: (registros: RegistroCompleto[]) => void = () => {};
  const fonte: FonteDeRegistros = {
    observarRegistros: (ouvinteRecebido) => {
      ouvinte = ouvinteRecebido;
      return () => {};
    },
  };
  return { fonte, emitir: () => act(() => ouvinte([])) };
}

function Area({ fonte }: { fonte: FonteDeRegistros }) {
  const leitura = useLeituraDaFaixa(true, fonte);
  return (
    <EstruturaDeNavegacao
      faixa={<FaixaDaLeitura leitura={leitura} />}
      conteudoPronto={leitura.estado !== 'carregando'}
    >
      <Text>Conteúdo da área</Text>
    </EstruturaDeNavegacao>
  );
}

describe('faixa e conteúdo da área no celular (VF-20)', () => {
  it('antes da primeira leitura não há nem faixa nem conteúdo; depois, os dois juntos', async () => {
    const { fonte, emitir } = fonteFalsa();
    await render(
      <ProvedorDeTema>
        <TemaFixo nome="claro">
          <Area fonte={fonte} />
        </TemaFixo>
      </ProvedorDeTema>,
    );
    expect(screen.queryByText('Conteúdo da área')).toBeNull();
    expect(screen.queryByRole('img', { name: /^Leve/ })).toBeNull();
    await emitir();
    expect(screen.getByText('Conteúdo da área')).toBeTruthy();
    expect(
      screen.getByRole('img', { name: 'Leve: sem registros' }),
    ).toBeTruthy();
  });
});
