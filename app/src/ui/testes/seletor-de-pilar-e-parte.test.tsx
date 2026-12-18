import { fireEvent, render, screen } from '@testing-library/react-native';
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
  cores,
  espaco,
  familiaDeFonte,
  seletorDePilar,
  type NomeDoTema,
} from '../tokens';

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

afterEach(() => jest.restoreAllMocks());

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

describe.each(['claro', 'escuro'] as NomeDoTema[])('no tema %s', (tema) => {
  it('mostra os 7 pilares do catálogo fechados, com instrução e contador', async () => {
    await noTema(tema);
    const botoes = screen.getAllByRole('button');
    expect(botoes).toHaveLength(7);
    CATALOGO.pilares.forEach((pilarDoCatalogo, indice) => {
      expect(botoes[indice]).toHaveAccessibleName(pilarDoCatalogo.nome);
      expect(botoes[indice]).not.toBeExpanded();
    });
    expect(screen.getByText('Marque uma ou mais partes.')).toBeTruthy();
    expect(screen.getByText('0 partes marcadas')).toBeTruthy();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('abre o pilar e mostra as 3 partes com o texto de ajuda do catálogo', async () => {
    await noTema(tema);
    const fe = CATALOGO.pilares.find(
      (pilarDoCatalogo) => pilarDoCatalogo.codigo === 'fe',
    )!;
    await fireEvent.press(screen.getByRole('button', { name: 'Fé' }));
    expect(screen.getByRole('button', { name: 'Fé' })).toBeExpanded();
    expect(screen.getAllByRole('checkbox')).toHaveLength(3);
    fe.partes.forEach((parte) => {
      expect(
        screen.getByRole('checkbox', { name: `${parte.nome} ${parte.ajuda}` }),
      ).toBeTruthy();
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Fé' }));
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('marca e desmarca uma parte, com estado acessível e contador', async () => {
    await noTema(tema);
    await fireEvent.press(screen.getByRole('button', { name: 'Trabalho' }));
    const salario = () => screen.getByRole('checkbox', { name: /^Salário/ });
    expect(salario()).not.toBeChecked();
    await fireEvent.press(salario());
    expect(salario()).toBeChecked();
    expect(ultimo).toEqual([{ pilar: 'trabalho', parte: 'trabalho.salario' }]);
    expect(screen.getByText('1 parte marcada')).toBeTruthy();
    expect(screen.getByText('1 marcada')).toBeTruthy();
    await fireEvent.press(salario());
    expect(salario()).not.toBeChecked();
    expect(ultimo).toEqual([]);
    expect(selecaoDePilarValida(ultimo)).toBe(false);
    expect(screen.getByText('0 partes marcadas')).toBeTruthy();
  });

  it('marca várias partes, do mesmo pilar e de pilares diferentes, na ordem do catálogo', async () => {
    await noTema(tema);
    await fireEvent.press(screen.getByRole('button', { name: 'Lazer' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Trabalho' }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /^Descanso/ }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /^Salário/ }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /^Carreira/ }));
    expect(ultimo).toEqual([
      { pilar: 'trabalho', parte: 'trabalho.carreira' },
      { pilar: 'trabalho', parte: 'trabalho.salario' },
      { pilar: 'lazer', parte: 'lazer.descanso' },
    ]);
    expect(selecaoDePilarValida(ultimo)).toBe(true);
    expect(screen.getByText('3 partes marcadas')).toBeTruthy();
    expect(screen.getByText('2 marcadas')).toBeTruthy();
  });

  it('abre os pilares que já têm parte marcada, com o nome acessível do pilar e a contagem', async () => {
    await noTema(tema, [{ pilar: 'fe', parte: 'fe.crencas' }]);
    expect(screen.getByRole('button', { name: 'Fé 1 marcada' })).toBeExpanded();
    expect(screen.getByRole('checkbox', { name: /^Crenças/ })).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: /^Prática/ }),
    ).not.toBeChecked();
  });

  it('caixa marcada usa o Verde de seleção; a vazia, só a borda caixaVazia', async () => {
    await noTema(tema, [{ pilar: 'fe', parte: 'fe.crencas' }]);
    const coresDoTema = cores[tema];
    const caixa = (nome: RegExp) =>
      screen.getByRole('checkbox', { name: nome }).children[0];
    expect(caixa(/^Crenças/)).toHaveStyle({
      backgroundColor: coresDoTema.selecionada,
      borderColor: coresDoTema.selecionada,
      width: seletorDePilar.caixa,
      height: seletorDePilar.caixa,
    });
    expect(caixa(/^Prática/)).toHaveStyle({
      backgroundColor: 'transparent',
      borderColor: coresDoTema.caixaVazia,
    });
  });

  it('usa os tamanhos do D-02 dos tokens', async () => {
    await noTema(tema, [{ pilar: 'fe', parte: 'fe.crencas' }]);
    expect(screen.getByRole('checkbox', { name: /^Crenças/ })).toHaveStyle({
      minHeight: seletorDePilar.alturaDaParte,
    });
    expect(screen.getByRole('button', { name: /^Fé/ })).toHaveStyle({
      minHeight: seletorDePilar.alturaDoPilar,
    });
    expect(screen.getByText('Fé')).toHaveStyle({
      fontSize: seletorDePilar.nomeDoPilar,
    });
    expect(screen.getByText('Crenças')).toHaveStyle({
      fontSize: seletorDePilar.nomeDaParte,
    });
  });

  it('passo entre pilares fechados de 53 ±2 px (D-02), sem espaço entre os blocos', async () => {
    await noTema(tema);
    const coresDoTema = cores[tema];
    const botao = screen.getByRole('button', { name: 'Estudos' });
    const bloco = ReactNative.StyleSheet.flatten(botao.parent!.props.style);
    const estiloBotao = ReactNative.StyleSheet.flatten(botao.props.style);
    const passo =
      (bloco.borderTopWidth ?? 0) +
      (bloco.paddingTop ?? 0) +
      (bloco.marginTop ?? 0) +
      (bloco.marginBottom ?? 0) +
      (estiloBotao.minHeight ?? 0);
    expect(bloco.borderTopColor).toBe(coresDoTema.linha);
    expect(bloco.gap).toBeUndefined();
    expect(passo).toBeGreaterThanOrEqual(51);
    expect(passo).toBeLessThanOrEqual(55);
    const lista = botao.parent!.parent!;
    expect(
      ReactNative.StyleSheet.flatten(lista.props.style)?.gap,
    ).toBeUndefined();
  });

  it('alvos do pilar e da parte com ao menos 44 px, lidos do estilo renderizado; parte com cerca de 60 px', async () => {
    await noTema(tema, [{ pilar: 'fe', parte: 'fe.crencas' }]);
    const pilar = estilo(screen.getByRole('button', { name: /^Fé/ }));
    const parte = estilo(screen.getByRole('checkbox', { name: /^Crenças/ }));
    expect(pilar.minHeight).toBeGreaterThanOrEqual(44);
    expect(parte.minHeight).toBeGreaterThanOrEqual(58);
    expect(parte.minHeight).toBeLessThanOrEqual(62);
  });

  it('a caixa fica centralizada na vertical em relação a nome + ajuda, sem margem própria', async () => {
    await noTema(tema, [{ pilar: 'fe', parte: 'fe.crencas' }]);
    const linha = screen.getByRole('checkbox', { name: /^Crenças/ });
    expect(estilo(linha).alignItems).toBe('center');
    const caixa = estilo(linha.children[0] as unknown as ComEstilo);
    expect(caixa.marginTop).toBeUndefined();
    expect(caixa.marginBottom).toBeUndefined();
  });

  it('ajuda da parte e contadores sem serifa; nomes de pilar e parte com serifa', async () => {
    await noTema(tema, [{ pilar: 'trabalho', parte: 'trabalho.salario' }]);
    const sem = { fontFamily: familiaDeFonte.semSerifa };
    const com = { fontFamily: familiaDeFonte.serifada };
    const salario = CATALOGO.pilares
      .find((pilarDoCatalogo) => pilarDoCatalogo.codigo === 'trabalho')!
      .partes.find(
        (parteDoCatalogo) => parteDoCatalogo.codigo === 'trabalho.salario',
      )!;
    expect(screen.getByText(salario.ajuda)).toHaveStyle({
      ...sem,
      fontSize: 14,
    });
    expect(screen.getByText('1 marcada')).toHaveStyle(sem);
    expect(screen.getByText('1 parte marcada')).toHaveStyle(sem);
    expect(screen.getByText('Salário')).toHaveStyle(com);
    expect(screen.getByText('Trabalho')).toHaveStyle(com);
  });

  it('margens de 8 px: abaixo da instrução e acima do contador', async () => {
    await noTema(tema);
    expect(screen.getByText('Marque uma ou mais partes.')).toHaveStyle({
      marginBottom: espaco.p8,
    });
    expect(screen.getByText('0 partes marcadas')).toHaveStyle({
      marginTop: espaco.p8,
    });
  });

  it('instrução e contador usam textoDeApoio', async () => {
    await noTema(tema);
    const coresDoTema = cores[tema];
    expect(screen.getByText('Marque uma ou mais partes.')).toHaveStyle({
      color: coresDoTema.textoDeApoio,
    });
    expect(screen.getByText('0 partes marcadas')).toHaveStyle({
      color: coresDoTema.textoDeApoio,
    });
  });

  it('não tem estado desabilitado (decisão 13)', async () => {
    await noTema(tema, [{ pilar: 'fe', parte: 'fe.crencas' }]);
    for (const botaoOuCaixa of [
      ...screen.getAllByRole('button'),
      ...screen.getAllByRole('checkbox'),
    ]) {
      expect(botaoOuCaixa).toBeEnabled();
    }
  });

  it('Espaço marca e desmarca; repeat e outra tecla não alternam', async () => {
    await noTema(tema, [{ pilar: 'fe', parte: 'fe.crencas' }]);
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

  it('ordem na árvore: pilares na ordem do catálogo, partes logo depois do pilar aberto', async () => {
    await noTema(tema, [{ pilar: 'trabalho', parte: 'trabalho.carreira' }]);
    const papeis = screen
      .getAllByRole(/button|checkbox/)
      .map((elemento) => (elemento.props.role as string) ?? '');
    expect(papeis).toEqual([
      'button',
      'button',
      'checkbox',
      'checkbox',
      'checkbox',
      'button',
      'button',
      'button',
      'button',
      'button',
    ]);
  });
});
