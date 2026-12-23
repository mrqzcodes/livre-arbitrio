import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import * as ReactNative from 'react-native';
import { CATALOGO } from '@livre-arbitrio/dominio';
import {
  SeletorDePilarEParte,
  iconeDoPilar,
  selecaoDePilarValida,
  type ParteMarcada,
} from '../seletor-de-pilar-e-parte';
import { ProvedorDeTema } from '../tema';
import {
  alvoMinimo,
  cores,
  duracao,
  familiaDeFonte,
  seletorDePilar,
  type NomeDoTema,
} from '../tokens';

let mockReduzido = true;
jest.mock('../movimento', () => ({
  ...jest.requireActual('../movimento'),
  useMovimentoReduzido: () => mockReduzido,
}));

type ComEstilo = { props: { style?: unknown } };
const estilo = (no: ComEstilo): ReactNative.ViewStyle =>
  ReactNative.StyleSheet.flatten(
    no.props.style as ReactNative.StyleProp<ReactNative.ViewStyle>,
  ) ?? {};

let ultimo: ParteMarcada[] = [];

function Controlado({ inicial = [] }: { inicial?: ParteMarcada[] }) {
  const [valor, definir] = useState<ParteMarcada[]>(inicial);
  ultimo = valor;
  return <SeletorDePilarEParte valor={valor} aoMudar={definir} />;
}

function noTema(nome: NomeDoTema, inicial?: ParteMarcada[]) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(nome === 'escuro' ? 'dark' : 'light');
  return render(
    <ProvedorDeTema>
      <Controlado inicial={inicial} />
    </ProvedorDeTema>,
  );
}

beforeEach(() => {
  mockReduzido = true;
});
afterEach(() => jest.restoreAllMocks());

const pilar = (nome: string | RegExp) =>
  screen.getByRole('button', { name: nome });

it('cada pilar do catálogo tem ícone próprio', () => {
  expect(Object.keys(iconeDoPilar).sort()).toEqual(
    CATALOGO.pilares.map((pilarDoCatalogo) => pilarDoCatalogo.codigo).sort(),
  );
  expect(new Set(Object.values(iconeDoPilar)).size).toBe(7);
});

it('com valor fixo, avisa a mudança sem alterar o valor', async () => {
  const aoMudar = jest.fn();
  await render(
    <ProvedorDeTema>
      <SeletorDePilarEParte
        valor={[{ pilar: 'fe', parte: 'fe.crencas' }]}
        aoMudar={aoMudar}
      />
    </ProvedorDeTema>,
  );
  await fireEvent.press(pilar('Fé: Crenças'));
  await fireEvent.press(screen.getByRole('checkbox', { name: /^Prática/ }));
  expect(aoMudar).toHaveBeenCalledWith([
    { pilar: 'fe', parte: 'fe.crencas' },
    { pilar: 'fe', parte: 'fe.pratica' },
  ]);
  expect(screen.getByRole('checkbox', { name: /^Prática/ })).not.toBeChecked();
});

it('seleção vazia é inválida; com uma parte é válida', () => {
  expect(selecaoDePilarValida([])).toBe(false);
  expect(selecaoDePilarValida([{ pilar: 'fe', parte: 'fe.pratica' }])).toBe(
    true,
  );
});

it('fechando, as partes ficam na tela até o painel recolher, e então saem', async () => {
  mockReduzido = false;
  jest.useFakeTimers();
  try {
    await noTema('claro');
    await fireEvent.press(pilar('Fé'));
    await fireEvent.press(pilar('Fé'));
    expect(screen.queryByText('Partes de Fé')).not.toBeNull();
    // A duração (360 ms) e a curva estão em app/e2e/folha-do-registro.spec.mjs.
    await act(async () => {
      jest.advanceTimersByTime(duracao.abreNoLugar + 50);
    });
    expect(screen.queryByText('Partes de Fé')).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});

describe.each(['claro', 'escuro'] as NomeDoTema[])('no tema %s', (tema) => {
  it('mostra os 7 pilares do catálogo fechados, sem partes', async () => {
    await noTema(tema);
    const botoes = screen.getAllByRole('button');
    expect(botoes).toHaveLength(7);
    CATALOGO.pilares.forEach((pilarDoCatalogo, indice) => {
      expect(botoes[indice]).toHaveAccessibleName(pilarDoCatalogo.nome);
      expect(botoes[indice]).not.toBeExpanded();
    });
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('abre o painel com o título, a instrução e as 3 partes com a ajuda do catálogo; tocar de novo fecha', async () => {
    await noTema(tema);
    const fe = CATALOGO.pilares.find(
      (pilarDoCatalogo) => pilarDoCatalogo.codigo === 'fe',
    )!;
    await fireEvent.press(pilar('Fé'));
    expect(pilar('Fé')).toBeExpanded();
    expect(screen.getByRole('heading', { name: 'Partes de Fé' })).toBeTruthy();
    expect(screen.getByText('Marque uma ou mais partes.')).toBeTruthy();
    expect(screen.getAllByRole('checkbox')).toHaveLength(3);
    fe.partes.forEach((parte) => {
      expect(
        screen.getByRole('checkbox', { name: `${parte.nome} ${parte.ajuda}` }),
      ).toBeTruthy();
    });
    await fireEvent.press(pilar('Fé'));
    expect(pilar('Fé')).not.toBeExpanded();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('só um pilar fica aberto por vez', async () => {
    await noTema(tema);
    await fireEvent.press(pilar('Fé'));
    await fireEvent.press(pilar('Trabalho'));
    expect(pilar('Fé')).not.toBeExpanded();
    expect(pilar('Trabalho')).toBeExpanded();
    expect(screen.queryByText('Partes de Fé')).toBeNull();
    expect(screen.getByText('Partes de Trabalho')).toBeTruthy();
    expect(screen.getAllByRole('checkbox')).toHaveLength(3);
  });

  it('marca e desmarca uma parte; o botão só mostra a parte depois de fechar', async () => {
    await noTema(tema);
    await fireEvent.press(pilar('Trabalho'));
    const salario = () => screen.getByRole('checkbox', { name: /^Salário/ });
    expect(salario()).not.toBeChecked();
    await fireEvent.press(salario());
    expect(salario()).toBeChecked();
    expect(ultimo).toEqual([{ pilar: 'trabalho', parte: 'trabalho.salario' }]);
    // Aberto, o nome não muda: os botões não saem do lugar.
    expect(pilar('Trabalho')).toBeExpanded();
    await fireEvent.press(pilar('Trabalho'));
    expect(pilar('Trabalho: Salário')).toBeTruthy();
    await fireEvent.press(pilar('Trabalho: Salário'));
    await fireEvent.press(salario());
    expect(salario()).not.toBeChecked();
    expect(ultimo).toEqual([]);
    expect(selecaoDePilarValida(ultimo)).toBe(false);
  });

  it('marca várias partes, do mesmo pilar e de pilares diferentes, na ordem do catálogo', async () => {
    await noTema(tema);
    await fireEvent.press(pilar('Lazer'));
    await fireEvent.press(screen.getByRole('checkbox', { name: /^Descanso/ }));
    await fireEvent.press(pilar('Trabalho'));
    await fireEvent.press(screen.getByRole('checkbox', { name: /^Salário/ }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /^Carreira/ }));
    await fireEvent.press(pilar('Trabalho'));
    expect(ultimo).toEqual([
      { pilar: 'trabalho', parte: 'trabalho.carreira' },
      { pilar: 'trabalho', parte: 'trabalho.salario' },
      { pilar: 'lazer', parte: 'lazer.descanso' },
    ]);
    expect(selecaoDePilarValida(ultimo)).toBe(true);
    expect(pilar('Trabalho: Carreira, Salário')).toBeTruthy();
    expect(pilar('Lazer: Descanso')).toBeTruthy();
  });

  it('o pilar aberto tem contorno mais forte, na cor do texto, sem mudar de largura', async () => {
    await noTema(tema);
    const fechado = estilo(pilar('Fé'));
    expect(fechado).toMatchObject({
      minHeight: alvoMinimo,
      borderWidth: seletorDePilar.borda,
      borderColor: cores[tema].bordaDaOpcao,
    });
    await fireEvent.press(pilar('Fé'));
    const aberto = estilo(pilar('Fé'));
    expect(aberto).toMatchObject({
      borderWidth: seletorDePilar.bordaDoAberto,
      borderColor: cores[tema].texto,
    });
    expect(aberto.borderWidth! + Number(aberto.paddingHorizontal)).toBe(
      fechado.borderWidth! + Number(fechado.paddingHorizontal),
    );
  });

  it('painel na cor do painel; caixa marcada no Verde de seleção, a vazia no fundo com borda caixaVazia', async () => {
    await noTema(tema, [{ pilar: 'fe', parte: 'fe.crencas' }]);
    await fireEvent.press(pilar('Fé: Crenças'));
    const coresDoTema = cores[tema];
    expect(
      screen.getByRole('heading', { name: 'Partes de Fé' }).parent,
    ).toHaveStyle({ backgroundColor: coresDoTema.painel });
    const caixa = (nome: RegExp) =>
      screen.getByRole('checkbox', { name: nome }).children[0];
    expect(caixa(/^Crenças/)).toHaveStyle({
      backgroundColor: coresDoTema.selecionada,
      borderColor: coresDoTema.selecionada,
      width: seletorDePilar.parte.caixa,
      height: seletorDePilar.parte.caixa,
    });
    expect(caixa(/^Prática/)).toHaveStyle({
      backgroundColor: coresDoTema.fundo,
      borderColor: coresDoTema.caixaVazia,
    });
  });

  it('partes com alvo de 44 px ou mais; nome e ajuda na fonte da interface, título na serifada', async () => {
    await noTema(tema);
    await fireEvent.press(pilar('Trabalho'));
    const parte = screen.getByRole('checkbox', { name: /^Salário/ });
    expect(estilo(parte).minHeight).toBeGreaterThanOrEqual(alvoMinimo);
    const semSerifa = { fontFamily: familiaDeFonte.semSerifa };
    const salario = CATALOGO.pilares
      .find((pilarDoCatalogo) => pilarDoCatalogo.codigo === 'trabalho')!
      .partes.find(
        (parteDoCatalogo) => parteDoCatalogo.codigo === 'trabalho.salario',
      )!;
    expect(screen.getByText('Salário')).toHaveStyle(semSerifa);
    expect(screen.getByText(salario.ajuda)).toHaveStyle({
      ...semSerifa,
      color: cores[tema].textoDeApoio,
    });
    expect(screen.getByText('Partes de Trabalho')).toHaveStyle({
      fontFamily: familiaDeFonte.serifada,
    });
  });

  it('não tem estado desabilitado (decisão 13)', async () => {
    await noTema(tema);
    await fireEvent.press(pilar('Fé'));
    for (const botaoOuCaixa of [
      ...screen.getAllByRole('button'),
      ...screen.getAllByRole('checkbox'),
    ]) {
      expect(botaoOuCaixa).toBeEnabled();
    }
  });

  it('Espaço marca e desmarca; repeat e outra tecla não alternam', async () => {
    await noTema(tema);
    await fireEvent.press(pilar('Fé'));
    const parte = () => screen.getByRole('checkbox', { name: /^Prática/ });
    const preventDefault = jest.fn();
    await fireEvent(parte(), 'keyDown', { key: ' ', preventDefault });
    expect(preventDefault).toHaveBeenCalled();
    expect(parte()).toBeChecked();
    await fireEvent(parte(), 'keyDown', {
      key: ' ',
      repeat: true,
      preventDefault,
    });
    expect(parte()).toBeChecked();
    await fireEvent(parte(), 'keyDown', { key: 'a', preventDefault });
    expect(parte()).toBeChecked();
    await fireEvent(parte(), 'keyDown', { key: ' ', preventDefault });
    expect(parte()).not.toBeChecked();
  });
});
