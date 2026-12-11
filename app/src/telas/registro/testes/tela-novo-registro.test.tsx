import {
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import {
  TelaNovoRegistro,
  type RascunhoDoRegistro,
} from '../tela-novo-registro';
import { ProvedorDeTema } from '../../../ui/tema';
import type { NomeDoTema } from '../../../ui/tokens';

const aoRevisar = jest.fn<void, [RascunhoDoRegistro]>();
const aoContinuar = jest.fn<void, [RascunhoDoRegistro]>();

async function montar(
  nome: NomeDoTema = 'claro',
  inicial?: RascunhoDoRegistro,
) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(nome === 'escuro' ? 'dark' : 'light');
  return await render(
    <ProvedorDeTema>
      <TelaNovoRegistro
        aoRevisar={aoRevisar}
        aoContinuar={aoContinuar}
        rascunhoInicial={inicial}
      />
    </ProvedorDeTema>,
  );
}

afterEach(() => {
  jest.restoreAllMocks();
  aoRevisar.mockClear();
  aoContinuar.mockClear();
});

const botao = (nome: string) => screen.getByRole('button', { name: nome });
const campo = () => screen.getByLabelText('Anotação (opcional)');

async function escolherPilar() {
  await fireEvent.press(botao('Pilar e parte Escolher pilar e parte'));
  await fireEvent.press(screen.getByRole('button', { name: 'Trabalho' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: /Carreira/ }));
  await fireEvent.press(botao('Confirmar'));
}

async function escolherEmocao(nome = 'Calma') {
  await fireEvent.press(botao('Emoções Escolher emoções'));
  await fireEvent.press(screen.getByRole('button', { name: nome }));
  await fireEvent.press(botao('Confirmar'));
}

describe.each(['claro', 'escuro'] as const)(
  'Novo registro, tema %s',
  (tema) => {
    it('traz os campos do guia e o Revisar registro', async () => {
      await montar(tema);
      expect(screen.getByText('Anotação (opcional)')).toBeTruthy();
      expect(screen.getByText('0 / 5.000')).toBeTruthy();
      expect(screen.getByText('Escolher pilar e parte')).toBeTruthy();
      expect(screen.getByText('Escolher emoções')).toBeTruthy();
      expect(
        screen.getByRole('switch', { name: 'É uma escolha' }),
      ).toBeTruthy();
      expect(botao('Revisar registro')).toBeTruthy();
      // Sem emoção, não há o que graduar.
      expect(screen.queryByText('Intensidade (opcional)')).toBeNull();
      expect(screen.queryByText('Prazo de retorno')).toBeNull();
    });
  },
);

describe('anotação', () => {
  it('desliga o corretor e o preenchimento (dado de saúde)', async () => {
    await montar();
    expect(campo().props.spellCheck).toBe(false);
    expect(campo().props.autoComplete).toBe('off');
    expect(campo().props.autoCorrect).toBe(false);
  });

  it('o contador acompanha o texto, contando como a pessoa vê', async () => {
    await montar();
    await fireEvent.changeText(campo(), 'Decidi caminhar no intervalo.');
    expect(screen.getByText('29 / 5.000')).toBeTruthy();
    await fireEvent.changeText(campo(), 'a👨‍👩‍👧b');
    expect(screen.getByText('3 / 5.000')).toBeTruthy();
  });

  it('é opcional: sem texto, o registro segue com texto vazio', async () => {
    await montar();
    await escolherPilar();
    await escolherEmocao();
    await fireEvent.press(botao('Revisar registro'));
    expect(aoRevisar).toHaveBeenCalledTimes(1);
    expect(aoRevisar.mock.calls[0]![0].texto).toBe('');
  });
});

describe('limite de 5.000 caracteres', () => {
  it('só oferece "Continuar em novo registro" ao chegar ao limite', async () => {
    await montar();
    await fireEvent.changeText(campo(), 'a'.repeat(4999));
    expect(screen.queryByText('Continuar em novo registro')).toBeNull();
    await fireEvent.changeText(campo(), 'a'.repeat(5000));
    expect(screen.getByText('5.000 / 5.000 caracteres')).toBeTruthy();
    expect(
      screen.getByText(
        'Os pilares e as emoções já vão marcados no próximo registro.',
      ),
    ).toBeTruthy();
    expect(botao('Continuar em novo registro')).toBeTruthy();
  });

  it('não passa de 5.000 e o aviso some quando o texto diminui', async () => {
    await montar();
    await fireEvent.changeText(campo(), 'a'.repeat(5200));
    expect(screen.getByText('5.000 / 5.000')).toBeTruthy();
    await fireEvent.changeText(campo(), 'a'.repeat(10));
    expect(screen.queryByText('Continuar em novo registro')).toBeNull();
  });

  it('"Continuar" entrega o rascunho, com a mesma exigência de pilar e emoção', async () => {
    await montar();
    await fireEvent.changeText(campo(), 'a'.repeat(5000));
    await fireEvent.press(botao('Continuar em novo registro'));
    expect(aoContinuar).not.toHaveBeenCalled();
    expect(screen.getByText('Escolha ao menos um pilar.')).toBeTruthy();
    await escolherPilar();
    await escolherEmocao();
    await fireEvent.press(botao('Continuar em novo registro'));
    expect(aoContinuar).toHaveBeenCalledTimes(1);
    expect(aoContinuar.mock.calls[0]![0].texto).toHaveLength(5000);
  });
});

describe('pilar e parte', () => {
  it('abre a lista como diálogo e Confirmar guarda; o campo mostra pilar, parte e ajuda', async () => {
    await montar();
    await fireEvent.press(botao('Pilar e parte Escolher pilar e parte'));
    expect(screen.getByText('Marque uma ou mais partes.')).toBeTruthy();
    expect(screen.getByText('0 partes marcadas')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Trabalho' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /Carreira/ }));
    expect(screen.getByText('1 parte marcada')).toBeTruthy();
    await fireEvent.press(botao('Confirmar'));
    expect(screen.queryByText('Marque uma ou mais partes.')).toBeNull();
    expect(screen.getByText('Trabalho · Carreira')).toBeTruthy();
    expect(screen.getByText('Emprego e atuação profissional.')).toBeTruthy();
  });

  it('o X volta sem mudar nada', async () => {
    await montar();
    await fireEvent.press(botao('Pilar e parte Escolher pilar e parte'));
    await fireEvent.press(screen.getByRole('button', { name: 'Trabalho' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /Carreira/ }));
    await fireEvent.press(botao('Fechar sem mudar'));
    expect(screen.getByText('Escolher pilar e parte')).toBeTruthy();
  });

  it('reabrir mostra as marcações de antes, sem repetir instrução nem contador', async () => {
    await montar();
    await escolherPilar();
    await fireEvent.press(
      botao(
        'Pilar e parte Trabalho · Carreira Emprego e atuação profissional.',
      ),
    );
    expect(screen.getAllByText('Marque uma ou mais partes.')).toHaveLength(1);
    expect(screen.getAllByText('1 parte marcada')).toHaveLength(1);
  });
});

describe('emoções e intensidade', () => {
  it('as marcadas viram etiquetas e cada uma ganha a linha de intensidade', async () => {
    await montar();
    await escolherEmocao('Calma');
    expect(screen.getByText('Intensidade (opcional)')).toBeTruthy();
    const grupo = screen.getByLabelText('Intensidade de calma');
    await fireEvent.press(within(grupo).getByRole('button', { name: 'Média' }));
    await escolherPilar();
    await fireEvent.press(botao('Revisar registro'));
    expect(aoRevisar.mock.calls[0]![0].emocoes).toEqual([
      { emocao: 'calma', intensidade: 'media' },
    ]);
  });

  it('a lista diz "Marque uma ou mais emoções." e conta as marcadas', async () => {
    await montar();
    await fireEvent.press(botao('Emoções Escolher emoções'));
    expect(screen.getByText('Marque uma ou mais emoções.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Calma' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cansaço' }));
    expect(screen.getByText('2 emoções marcadas')).toBeTruthy();
  });
});

describe('É uma escolha', () => {
  it('mostra o prazo (7 dias, 30 dias, 3 meses) e entrega o código escolhido', async () => {
    await montar();
    await escolherPilar();
    await escolherEmocao();
    await fireEvent.press(
      screen.getByRole('switch', { name: 'É uma escolha' }),
    );
    const grupo = screen.getByLabelText('Prazo de retorno');
    expect(within(grupo).getAllByRole('radio')).toHaveLength(3);
    expect(within(grupo).getByRole('radio', { name: '7 dias' })).toBeChecked();
    await fireEvent.press(
      within(grupo).getByRole('radio', { name: '3 meses' }),
    );
    await fireEvent.press(botao('Revisar registro'));
    expect(aoRevisar.mock.calls[0]![0]).toMatchObject({
      escolha: true,
      prazo_retorno: '3_meses',
    });
  });

  it('sem a chave ligada, não há prazo', async () => {
    await montar();
    await escolherPilar();
    await escolherEmocao();
    await fireEvent.press(botao('Revisar registro'));
    expect(aoRevisar.mock.calls[0]![0]).toMatchObject({
      escolha: false,
      prazo_retorno: null,
    });
  });
});

describe('Revisar registro', () => {
  it('sem pilar e sem emoção, mostra os dois erros e não entrega nada', async () => {
    await montar();
    expect(botao('Revisar registro').props['aria-disabled']).toBeFalsy();
    await fireEvent.press(botao('Revisar registro'));
    expect(aoRevisar).not.toHaveBeenCalled();
    expect(screen.getByText('Escolha ao menos um pilar.')).toBeTruthy();
    expect(screen.getByText('Escolha ao menos uma emoção.')).toBeTruthy();
  });

  it('a mensagem some quando o campo é preenchido', async () => {
    await montar();
    await fireEvent.press(botao('Revisar registro'));
    await escolherPilar();
    expect(screen.queryByText('Escolha ao menos um pilar.')).toBeNull();
    expect(screen.getByText('Escolha ao menos uma emoção.')).toBeTruthy();
    await escolherEmocao();
    expect(screen.queryByText('Escolha ao menos uma emoção.')).toBeNull();
  });

  it('só falta a emoção: só o erro da emoção aparece', async () => {
    await montar();
    await escolherPilar();
    await fireEvent.press(botao('Revisar registro'));
    expect(screen.queryByText('Escolha ao menos um pilar.')).toBeNull();
    expect(screen.getByText('Escolha ao menos uma emoção.')).toBeTruthy();
  });

  it('entrega o rascunho completo, na ordem do catálogo', async () => {
    await montar();
    await fireEvent.changeText(campo(), 'Decidi caminhar no intervalo.');
    await escolherPilar();
    await escolherEmocao();
    await fireEvent.press(botao('Revisar registro'));
    expect(aoRevisar).toHaveBeenCalledWith({
      texto: 'Decidi caminhar no intervalo.',
      pilares: [{ pilar: 'trabalho', parte: 'trabalho.carreira' }],
      emocoes: [{ emocao: 'calma' }],
      escolha: false,
      prazo_retorno: null,
    });
  });

  it('abre com o rascunho de volta, sem perder nada', async () => {
    await montar('claro', {
      texto: 'Voltei.',
      pilares: [{ pilar: 'lazer', parte: 'lazer.descanso' }],
      emocoes: [{ emocao: 'calma', intensidade: 'alta' }],
      escolha: true,
      prazo_retorno: '30_dias',
    });
    expect(screen.getByText('7 / 5.000')).toBeTruthy();
    expect(screen.getByText('Lazer · Descanso')).toBeTruthy();
    await fireEvent.press(botao('Revisar registro'));
    expect(aoRevisar.mock.calls[0]![0]).toEqual({
      texto: 'Voltei.',
      pilares: [{ pilar: 'lazer', parte: 'lazer.descanso' }],
      emocoes: [{ emocao: 'calma', intensidade: 'alta' }],
      escolha: true,
      prazo_retorno: '30_dias',
    });
  });
});
