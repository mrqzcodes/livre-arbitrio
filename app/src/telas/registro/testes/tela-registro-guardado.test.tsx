import { fireEvent, render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { diaPorExtenso } from '../tela-revisar-registro';
import { TelaRegistroGuardado } from '../tela-registro-guardado';
import { ProvedorDeTema } from '../../../ui/tema';
import type { NomeDoTema } from '../../../ui/tokens';

const aoVoltarAoDiario = jest.fn();

function registro(
  extras: Partial<RegistroCompleto['registro']> = {},
): RegistroCompleto {
  return {
    registro: {
      id: 'r1',
      texto: 'Decidi caminhar no intervalo.',
      peso_final: 85,
      data_retorno: '2026-11-27',
      ...extras,
    },
    pilares: [{ registro_id: 'r1', pilar: 'lazer', parte: 'lazer.descanso' }],
    emocoes: [{ registro_id: 'r1', emocao: 'calma', intensidade: 'media' }],
  } as unknown as RegistroCompleto;
}

async function montar(
  registroCompleto: RegistroCompleto,
  tema: NomeDoTema = 'claro',
) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(tema === 'escuro' ? 'dark' : 'light');
  await render(
    <ProvedorDeTema>
      <TelaRegistroGuardado
        registro={registroCompleto}
        aoVoltarAoDiario={aoVoltarAoDiario}
      />
    </ProvedorDeTema>,
  );
}

afterEach(() => {
  jest.restoreAllMocks();
  aoVoltarAoDiario.mockClear();
});

describe.each(['claro', 'escuro'] as const)(
  'Registro guardado, tema %s',
  (tema) => {
    it('mostra o que foi guardado, o peso e a data do retorno', async () => {
      await montar(registro(), tema);
      expect(screen.getByText('Salvo neste aparelho')).toBeTruthy();
      expect(screen.getByText('Decidi caminhar no intervalo.')).toBeTruthy();
      expect(screen.getByText('Lazer · Descanso')).toBeTruthy();
      expect(screen.getByText('Calma · Média')).toBeTruthy();
      expect(screen.getByText('Peso deste registro')).toBeTruthy();
      expect(screen.getByText('Leve 85%')).toBeTruthy();
      expect(screen.getByText('Pesado 15%')).toBeTruthy();
      expect(screen.getByText('Retorno em 27 de novembro')).toBeTruthy();
      expect(
        screen.getByRole('button', { name: 'Voltar ao diário' }),
      ).toBeTruthy();
    });
  },
);

describe('conteúdo', () => {
  it('sem data de retorno, não mostra a linha', async () => {
    await montar(registro({ data_retorno: null }));
    expect(screen.queryByText(/Retorno em/)).toBeNull();
  });

  it('sem anotação, mostra o texto de ausência', async () => {
    await montar(registro({ texto: '' }));
    expect(screen.getByText('Nenhuma anotação feita no registro')).toBeTruthy();
  });

  it('não há seção de descrição da IA na 1a', async () => {
    await montar(registro());
    expect(screen.queryByText('Descrição')).toBeNull();
  });

  it('o peso mostrado soma 100', async () => {
    await montar(registro({ peso_final: 62.4 }));
    expect(screen.getByText('Leve 62%')).toBeTruthy();
    expect(screen.getByText('Pesado 38%')).toBeTruthy();
  });

  it('"Voltar ao diário" chama a navegação', async () => {
    await montar(registro());
    await fireEvent.press(
      screen.getByRole('button', { name: 'Voltar ao diário' }),
    );
    expect(aoVoltarAoDiario).toHaveBeenCalledTimes(1);
  });

  it('com alerta_apoio, mostra o aviso com os dois links, sem mudar o peso', async () => {
    await montar(registro({ peso_final: 62.4, alerta_apoio: true }));
    expect(
      screen.getByRole('heading', { name: 'Apoio emocional' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Ligar para o CVV, 188' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('link', {
        name: 'Site do CVV, cvv.org.br, abre em outra aba',
      }),
    ).toBeTruthy();
    expect(screen.getByText('Leve 62%')).toBeTruthy();
    expect(screen.getByText('Pesado 38%')).toBeTruthy();
  });

  it.each([
    ['alerta_apoio falso', { alerta_apoio: false }],
    ['marca ausente', {}],
    ['sem anotação', { alerta_apoio: true, texto: '' }],
    ['anotação só com espaços', { alerta_apoio: true, texto: '   ' }],
    [
      'anotação só com espaços e quebra de linha',
      { alerta_apoio: true, texto: '  \n \t\n  ' },
    ],
  ])('sem aviso: %s', async (_nome, extras) => {
    await montar(registro(extras));
    expect(screen.queryByText('Apoio emocional')).toBeNull();
  });

  it('a data por extenso sai de AAAA-MM-DD', () => {
    expect(diaPorExtenso('2026-12-03')).toBe('3 de dezembro');
  });
});
