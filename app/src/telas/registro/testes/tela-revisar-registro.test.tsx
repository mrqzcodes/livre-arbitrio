import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';
import * as ReactNative from 'react-native';
import { ProvedorDeTema } from '../../../ui/tema';
import type { NomeDoTema } from '../../../ui/tokens';
import type { RascunhoDoRegistro } from '../rascunhos';
import { avisoDaRevisao, TelaRevisarRegistro } from '../tela-revisar-registro';

const aoGuardar = jest.fn();

const completo: RascunhoDoRegistro = {
  texto: 'Decidi caminhar no intervalo.',
  pilares: [
    { pilar: 'trabalho', parte: 'trabalho.carreira' },
    { pilar: 'lazer', parte: 'lazer.descanso' },
  ],
  emocoes: [{ emocao: 'calma', intensidade: 'media' }, { emocao: 'cansaco' }],
  escolha: true,
  prazo_retorno: '7_dias',
};

async function montar(
  rascunho: RascunhoDoRegistro,
  tema: NomeDoTema = 'claro',
) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(tema === 'escuro' ? 'dark' : 'light');
  await render(
    <ProvedorDeTema>
      <TelaRevisarRegistro
        titulo="Revisar registro"
        rascunho={rascunho}
        hoje="2026-11-20"
        aoGuardar={aoGuardar}
        referencia={createRef()}
      />
    </ProvedorDeTema>,
  );
}

afterEach(() => {
  jest.restoreAllMocks();
  aoGuardar.mockClear();
});

describe.each(['claro', 'escuro'] as const)(
  'Revisar registro, tema %s',
  (tema) => {
    it('mostra o texto, os pilares, as emoções com a intensidade, o prazo, o aviso e o botão', async () => {
      await montar(completo, tema);
      expect(
        screen.getByRole('heading', { name: 'Revisar registro' }),
      ).toBeTruthy();
      for (const texto of [
        'Decidi caminhar no intervalo.',
        'Pilares',
        'Trabalho · Carreira',
        'Lazer · Descanso',
        'Emoções',
        'Calma (média), Cansaço',
        'Retorno',
        'Prazo: 27 de novembro',
        avisoDaRevisao,
      ])
        expect(screen.getByText(texto)).toBeTruthy();
      expect(
        screen.getByRole('button', { name: 'Guardar para sempre' }),
      ).toBeTruthy();
    });
  },
);

describe('conteúdo', () => {
  it('o aviso é o texto corrigido, sem "excluído"', () => {
    expect(avisoDaRevisao).toBe(
      'Depois de guardar, o registro pode ser consultado ou apagado, mas não pode ser editado.',
    );
  });

  it.each(['', '  \n '])(
    'sem anotação (%j), mostra o texto de ausência',
    async (texto) => {
      await montar({ ...completo, texto });
      expect(
        screen.getByText('Nenhuma anotação feita no registro'),
      ).toBeTruthy();
    },
  );

  it('sem escolha, não mostra o retorno', async () => {
    await montar({ ...completo, escolha: false });
    expect(screen.queryByText('Retorno')).toBeNull();
    expect(screen.queryByText(/^Prazo/)).toBeNull();
  });

  it.each([
    ['30_dias', 'Prazo: 20 de dezembro'],
    // Em outro ano, a data leva o ano, como no pedido do diário.
    ['3_meses', 'Prazo: 20 de fevereiro de 2027'],
  ])('prazo %s vira "%s"', async (codigo, prazo) => {
    await montar({ ...completo, prazo_retorno: codigo });
    expect(screen.getByText(prazo)).toBeTruthy();
  });

  it('não oferece nenhum campo para editar', async () => {
    await montar(completo);
    expect(screen.queryByLabelText('Anotação (opcional)')).toBeNull();
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });
});

it('"Guardar para sempre" chama quem grava', async () => {
  await montar(completo);
  await fireEvent.press(
    screen.getByRole('button', { name: 'Guardar para sempre' }),
  );
  expect(aoGuardar).toHaveBeenCalledTimes(1);
});
