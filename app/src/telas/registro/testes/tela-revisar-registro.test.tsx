import { render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { fireEvent } from '@testing-library/react-native';
import {
  avisoDaRevisao,
  dataPorExtenso,
  TelaRevisarRegistro,
} from '../tela-revisar-registro';
import type { RascunhoDoRegistro } from '../tela-novo-registro';
import { ProvedorDeTema } from '../../../ui/tema';
import type { NomeDoTema } from '../../../ui/tokens';

const aoVoltar = jest.fn();
const aoGuardar = jest.fn();

const completo: RascunhoDoRegistro = {
  texto: 'Decidi caminhar no intervalo.',
  pilares: [{ pilar: 'lazer', parte: 'lazer.descanso' }],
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
        rascunho={rascunho}
        data={new Date(2026, 10, 20)}
        aoVoltar={aoVoltar}
        aoGuardar={aoGuardar}
      />
    </ProvedorDeTema>,
  );
}

afterEach(() => {
  jest.restoreAllMocks();
  aoVoltar.mockClear();
  aoGuardar.mockClear();
});

describe.each(['claro', 'escuro'] as const)(
  'Revisar registro, tema %s',
  (tema) => {
    it('mostra data, texto, escolhas, aviso e os dois botões', async () => {
      await montar(completo, tema);
      expect(screen.getByText('20 de novembro')).toBeTruthy();
      expect(screen.getByText('Decidi caminhar no intervalo.')).toBeTruthy();
      expect(screen.getByText('Lazer · Descanso')).toBeTruthy();
      expect(screen.getByText('Calma · Média')).toBeTruthy();
      expect(screen.getByText('Cansaço')).toBeTruthy();
      expect(screen.getByText('Escolha com retorno em 7 dias')).toBeTruthy();
      expect(screen.getByText(avisoDaRevisao)).toBeTruthy();
      expect(
        screen.getByRole('button', { name: 'Guardar para sempre' }),
      ).toBeTruthy();
      expect(
        screen.getByRole('button', { name: 'Voltar ao registro' }),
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

  it('sem anotação mostra o texto de ausência', async () => {
    await montar({ ...completo, texto: '' });
    expect(screen.getByText('Nenhuma anotação feita no registro')).toBeTruthy();
  });

  it('só espaços também conta como sem anotação', async () => {
    await montar({ ...completo, texto: '  \n ' });
    expect(screen.getByText('Nenhuma anotação feita no registro')).toBeTruthy();
  });

  it('sem escolha, não mostra prazo; com 30 dias e 3 meses, mostra o prazo', async () => {
    await montar({ ...completo, escolha: false, prazo_retorno: null });
    expect(screen.queryByText(/Escolha com retorno/)).toBeNull();
  });

  it.each([
    ['30_dias', '30 dias'],
    ['3_meses', '3 meses'],
  ])('prazo %s vira "%s"', async (codigo, rotulo) => {
    await montar({ ...completo, prazo_retorno: codigo });
    expect(screen.getByText(`Escolha com retorno em ${rotulo}`)).toBeTruthy();
  });

  it('não oferece nenhum campo para editar', async () => {
    await montar(completo);
    expect(screen.queryByLabelText('Anotação (opcional)')).toBeNull();
    expect(screen.queryByRole('switch')).toBeNull();
  });

  it('a data sai por extenso, sem depender do ICU', () => {
    expect(dataPorExtenso(new Date(2026, 2, 5))).toBe('5 de março');
  });
});

describe('botões', () => {
  it('"Voltar ao registro" e "Guardar para sempre" chamam os callbacks', async () => {
    await montar(completo);
    await fireEvent.press(
      screen.getByRole('button', { name: 'Voltar ao registro' }),
    );
    expect(aoVoltar).toHaveBeenCalledTimes(1);
    expect(aoGuardar).not.toHaveBeenCalled();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Guardar para sempre' }),
    );
    expect(aoGuardar).toHaveBeenCalledWith(completo);
  });
});
