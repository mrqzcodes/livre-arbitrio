import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import * as ReactNative from 'react-native';
import { CATALOGO } from '../../../../pacotes/dominio/src/catalogo';
import {
  SeletorDePilarEParte,
  selecaoDePilarValida,
  type ParteMarcada,
} from '../seletor-de-pilar-e-parte';
import { ProvedorDeTema } from '../tema';
import { cores, type NomeDoTema } from '../tokens';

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
    CATALOGO.pilares.forEach((p, i) => {
      expect(botoes[i]).toHaveAccessibleName(p.nome);
      expect(botoes[i]).not.toBeExpanded();
    });
    expect(screen.getByText('Marque uma ou mais partes.')).toBeTruthy();
    expect(screen.getByText('0 partes marcadas')).toBeTruthy();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  it('abre o pilar e mostra as 3 partes com o texto de ajuda do catálogo', async () => {
    await noTema(tema);
    const fe = CATALOGO.pilares.find((p) => p.codigo === 'fe')!;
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
    expect(salario()).toHaveStyle({ minHeight: 56 });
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

  it('parte marcada usa o Verde de seleção; a borda da caixa usa o texto', async () => {
    await noTema(tema, [{ pilar: 'fe', parte: 'fe.crencas' }]);
    const c = cores[tema];
    const caixa = (nome: RegExp) =>
      screen.getByRole('checkbox', { name: nome }).children[0];
    expect(screen.getByRole('checkbox', { name: /^Crenças/ })).toBeChecked();
    // o primeiro filho da linha é a caixa; verifica pelo JSON renderizado
    const json = JSON.stringify(screen.toJSON());
    expect(json).toContain(c.selecionada);
    expect(json).toContain(c.texto);
    expect(caixa(/^Prática/)).toBeTruthy();
  });

  it('o foco segue a ordem: pilares na ordem do catálogo, partes logo depois do pilar aberto', async () => {
    await noTema(tema, [{ pilar: 'trabalho', parte: 'trabalho.carreira' }]);
    const papeis = screen
      .getAllByRole(/button|checkbox/)
      .map((n) => (n.props.role as string) ?? '');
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
