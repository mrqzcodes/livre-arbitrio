import {
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react-native';
import { useState } from 'react';
import * as ReactNative from 'react-native';
import { CATALOGO } from '@livre-arbitrio/dominio';
import {
  IntensidadeDasEmocoes,
  SeletorDeEmocoes,
  mensagemSemEmocao,
  selecaoDeEmocoesValida,
  type EmocaoMarcada,
} from '../seletor-de-emocoes';
import { ProvedorDeTema } from '../tema';
import {
  alvoMinimo,
  cores,
  espaco,
  familiaDeFonte,
  seletorDeEmocoes,
  type NomeDoTema,
} from '../tokens';

let ultimo: EmocaoMarcada[] = [];

function Controlado({ inicial = [] }: { inicial?: EmocaoMarcada[] }) {
  const [valor, definir] = useState<EmocaoMarcada[]>(inicial);
  ultimo = valor;
  return (
    <>
      <SeletorDeEmocoes valor={valor} aoMudar={definir} />
      <IntensidadeDasEmocoes valor={valor} aoMudar={definir} />
    </>
  );
}

function noTema(nome: NomeDoTema, inicial?: EmocaoMarcada[]) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(nome === 'escuro' ? 'dark' : 'light');
  return render(
    <ProvedorDeTema>
      <Controlado inicial={inicial} />
    </ProvedorDeTema>,
  );
}

afterEach(() => jest.restoreAllMocks());

const maiuscula = (texto: string) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);
const emocao = (codigo: string) =>
  maiuscula(
    CATALOGO.emocoes.find(
      (emocaoDoCatalogo) => emocaoDoCatalogo.codigo === codigo,
    )!.nome,
  );
const pilula = (codigo: string) =>
  screen.getByRole('button', { name: emocao(codigo) });

it('seleção vazia é inválida; com uma emoção é válida; mensagem do D-02', () => {
  expect(selecaoDeEmocoesValida([])).toBe(false);
  expect(selecaoDeEmocoesValida([{ emocao: 'calma' }])).toBe(true);
  expect(mensagemSemEmocao).toBe('Escolha ao menos uma emoção.');
});

it('com valor fixo, avisa a mudança sem alterar o valor', async () => {
  const aoMudar = jest.fn();
  await render(
    <ProvedorDeTema>
      <SeletorDeEmocoes
        valor={[{ emocao: 'calma', intensidade: 'alta' }]}
        aoMudar={aoMudar}
      />
    </ProvedorDeTema>,
  );
  await fireEvent.press(pilula('alegria'));
  expect(aoMudar).toHaveBeenCalledWith([
    { emocao: 'alegria' },
    { emocao: 'calma', intensidade: 'alta' },
  ]);
  expect(pilula('alegria')).toHaveProp('aria-pressed', false);
});

it('sem valor, não mostra linhas de intensidade', async () => {
  await render(
    <ProvedorDeTema>
      <IntensidadeDasEmocoes valor={[]} aoMudar={() => {}} />
    </ProvedorDeTema>,
  );
  expect(screen.queryByLabelText(/^Intensidade de/)).toBe(null);
});

describe.each(['claro', 'escuro'] as NomeDoTema[])('no tema %s', (tema) => {
  it('mostra as 22 emoções do catálogo em Leves, Pesadas e Neutra, na ordem', async () => {
    await noTema(tema);
    const botoes = screen.getAllByRole('button');
    expect(botoes).toHaveLength(22);
    botoes.forEach((botao, indice) =>
      expect(botao).toHaveAccessibleName(
        maiuscula(CATALOGO.emocoes[indice]!.nome),
      ),
    );
    for (const [grupo, quantas] of [
      ['Leves', 10],
      ['Pesadas', 11],
      ['Neutra', 1],
    ] as const) {
      const elementoDoGrupo = screen.getByLabelText(grupo);
      expect(elementoDoGrupo).toHaveProp('role', 'group');
      expect(within(elementoDoGrupo).getAllByRole('button')).toHaveLength(
        quantas,
      );
      expect(within(elementoDoGrupo).getByText(grupo)).toBeTruthy();
    }
    expect(screen.getByText('Marque uma ou mais emoções.')).toBeTruthy();
    expect(screen.getByText('0 emoções marcadas')).toBeTruthy();
  });

  it('marca e desmarca, com estado acessível (aria-pressed) e contador', async () => {
    await noTema(tema);
    expect(pilula('calma')).not.toHaveProp('aria-pressed', true);
    await fireEvent.press(pilula('calma'));
    expect(pilula('calma')).toHaveProp('aria-pressed', true);
    expect(ultimo).toEqual([{ emocao: 'calma' }]);
    expect(screen.getByText('1 emoção marcada')).toBeTruthy();
    await fireEvent.press(pilula('calma'));
    expect(pilula('calma')).toHaveProp('aria-pressed', false);
    expect(ultimo).toEqual([]);
    expect(selecaoDeEmocoesValida(ultimo)).toBe(false);
    expect(screen.getByText('0 emoções marcadas')).toBeTruthy();
  });

  it('marca várias, de grupos diferentes, na ordem do catálogo', async () => {
    await noTema(tema);
    await fireEvent.press(pilula('cansaco'));
    await fireEvent.press(pilula('neutro'));
    await fireEvent.press(pilula('calma'));
    expect(ultimo).toEqual([
      { emocao: 'calma' },
      { emocao: 'cansaco' },
      { emocao: 'neutro' },
    ]);
    expect(selecaoDeEmocoesValida(ultimo)).toBe(true);
    expect(screen.getByText('3 emoções marcadas')).toBeTruthy();
  });

  it('marcada usa o Verde de seleção; a vazia, o fundo da página', async () => {
    await noTema(tema, [{ emocao: 'calma' }]);
    const coresDoTema = cores[tema];
    expect(pilula('calma')).toHaveStyle({
      backgroundColor: coresDoTema.selecionada,
      borderColor: coresDoTema.selecionada,
    });
    expect(pilula('alegria')).toHaveStyle({
      backgroundColor: coresDoTema.fundo,
      borderColor: coresDoTema.bordaDaOpcao,
    });
  });

  it('uma linha de intensidade por emoção marcada, com grupo nomeado e três botões', async () => {
    await noTema(tema, [{ emocao: 'calma' }, { emocao: 'cansaco' }]);
    expect(screen.getAllByText('Calma')).toHaveLength(2);
    for (const nome of ['calma', 'cansaço']) {
      const grupo = screen.getByLabelText(`Intensidade de ${nome}`);
      expect(grupo).toHaveProp('role', 'group');
      expect(grupo.children).toHaveLength(3);
    }
    expect(screen.getAllByRole('button', { name: 'Baixa' }).length).toBe(2);
    expect(screen.getAllByRole('button', { name: 'Média' }).length).toBe(2);
    expect(screen.getAllByRole('button', { name: 'Alta' }).length).toBe(2);
  });

  it('intensidade é opcional: sem toque, fica em branco; toque marca; novo toque limpa', async () => {
    await noTema(tema, [{ emocao: 'calma' }]);
    const media = () => screen.getByRole('button', { name: 'Média' });
    expect(media()).toHaveProp('aria-pressed', false);
    expect(ultimo).toEqual([{ emocao: 'calma' }]);
    await fireEvent.press(media());
    expect(media()).toHaveProp('aria-pressed', true);
    expect(ultimo).toEqual([{ emocao: 'calma', intensidade: 'media' }]);
    await fireEvent.press(screen.getByRole('button', { name: 'Alta' }));
    expect(ultimo).toEqual([{ emocao: 'calma', intensidade: 'alta' }]);
    expect(media()).toHaveProp('aria-pressed', false);
    await fireEvent.press(screen.getByRole('button', { name: 'Alta' }));
    expect(ultimo).toEqual([{ emocao: 'calma' }]);
  });

  it('cada emoção tem a sua intensidade, e desmarcar a emoção tira a linha e a intensidade', async () => {
    await noTema(tema, [{ emocao: 'calma' }, { emocao: 'cansaco' }]);
    const grupo = (nomeDaEmocao: string) =>
      screen.getByLabelText(`Intensidade de ${nomeDaEmocao}`);
    await fireEvent.press(
      within(grupo('calma')).getByRole('button', { name: 'Baixa' }),
    );
    await fireEvent.press(
      within(grupo('cansaço')).getByRole('button', { name: 'Alta' }),
    );
    expect(ultimo).toEqual([
      { emocao: 'calma', intensidade: 'baixa' },
      { emocao: 'cansaco', intensidade: 'alta' },
    ]);
    await fireEvent.press(pilula('calma'));
    expect(ultimo).toEqual([{ emocao: 'cansaco', intensidade: 'alta' }]);
    expect(screen.queryByLabelText('Intensidade de calma')).toBe(null);
    await fireEvent.press(pilula('calma'));
    expect(ultimo[0]).toEqual({ emocao: 'calma' });
  });

  it('alvos de 44 px, tamanhos e fontes do D-02', async () => {
    await noTema(tema, [{ emocao: 'calma' }]);
    expect(pilula('calma')).toHaveStyle({ minHeight: alvoMinimo });
    expect(screen.getByRole('button', { name: 'Baixa' })).toHaveStyle({
      minHeight: alvoMinimo,
    });
    expect(screen.getByText('Leves')).toHaveStyle({
      fontFamily: familiaDeFonte.serifada,
      fontSize: seletorDeEmocoes.tituloDoGrupo,
    });
    expect(screen.getByText('Alegria')).toHaveStyle({
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: 16,
    });
    expect(screen.getByText('Marque uma ou mais emoções.')).toHaveStyle({
      fontFamily: familiaDeFonte.semSerifa,
      color: cores[tema].textoDeApoio,
      marginBottom: espaco.p8,
    });
    expect(screen.getByText('1 emoção marcada')).toHaveStyle({
      fontFamily: familiaDeFonte.semSerifa,
      color: cores[tema].textoDeApoio,
    });
  });

  it('marcadas: verde nas leves e na neutra, terracota nas pesadas (V3)', async () => {
    await noTema(tema, [
      { emocao: 'calma' },
      { emocao: 'neutro' },
      { emocao: 'raiva' },
    ]);
    for (const [emocao, cor] of [
      ['calma', cores[tema].selecionada],
      ['neutro', cores[tema].selecionada],
      ['raiva', cores[tema].selecionadaPesada],
      ['alegria', cores[tema].fundo],
      ['medo', cores[tema].fundo],
    ] as const)
      expect(pilula(emocao)).toHaveStyle({ backgroundColor: cor });
  });

  it('Espaço marca e desmarca; repeat e outra tecla não alternam', async () => {
    await noTema(tema);
    const preventDefault = jest.fn();
    await fireEvent(pilula('raiva'), 'keyDown', { key: ' ', preventDefault });
    expect(preventDefault).toHaveBeenCalled();
    expect(pilula('raiva')).toHaveProp('aria-pressed', true);
    await fireEvent(pilula('raiva'), 'keyDown', {
      key: ' ',
      repeat: true,
      preventDefault,
    });
    await fireEvent(pilula('raiva'), 'keyDown', { key: 'a', preventDefault });
    expect(pilula('raiva')).toHaveProp('aria-pressed', true);
    await fireEvent(pilula('raiva'), 'keyDown', { key: ' ', preventDefault });
    expect(pilula('raiva')).toHaveProp('aria-pressed', false);
  });

  it('nenhum controle fica desabilitado', async () => {
    await noTema(tema, [{ emocao: 'calma' }]);
    for (const botao of screen.getAllByRole('button'))
      expect(botao).toBeEnabled();
  });
});
