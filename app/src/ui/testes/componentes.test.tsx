import type { ReactTestInstance } from 'react-test-renderer';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { focoDeveMostrarAnel } from '../interacao';
import { useState } from 'react';
import { Aviso } from '../aviso';
import { Botao, BotaoDeIcone } from '../botao';
import { CampoDeTexto, textoDoContador } from '../campo-de-texto';
import { DialogoDeConfirmacao } from '../dialogo-de-confirmacao';
import { Etiqueta } from '../etiqueta';
import { Interruptor } from '../interruptor';
import { Painel } from '../painel';
import { Pilula, SelecaoSegmentada } from '../selecao';
import { ProvedorDeTema } from '../tema';
import {
  alvoMinimo,
  anelDeFoco,
  campoDeTexto,
  cores,
  estadoDeInteracao,
  familiaDeFonte,
  type NomeDoTema,
  raio,
} from '../tokens';
import { LIMITE_DE_CARACTERES } from '@livre-arbitrio/dominio';
import * as ReactNative from 'react-native';
import { StyleSheet } from 'react-native';

function noTema(nome: NomeDoTema, elemento: React.ReactElement) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(nome === 'escuro' ? 'dark' : 'light');
  return render(<ProvedorDeTema>{elemento}</ProvedorDeTema>);
}

const temas: NomeDoTema[] = ['claro', 'escuro'];

afterEach(() => jest.restoreAllMocks());

it('alvo mínimo é de 44 px', () => {
  expect(alvoMinimo).toBe(44);
});

describe.each(temas)('botões no tema %s', (tema) => {
  const coresDoTema = cores[tema];

  it('principal usa a ação principal e dispara ao pressionar', async () => {
    const aoPressionar = jest.fn();
    await noTema(tema, <Botao rotulo="Salvar" aoPressionar={aoPressionar} />);
    const botao = screen.getByRole('button', { name: 'Salvar' });
    expect(botao).toHaveStyle({
      backgroundColor: coresDoTema.acaoPrincipal,
      minHeight: 50,
    });
    await fireEvent.press(botao);
    expect(aoPressionar).toHaveBeenCalledTimes(1);
  });

  it('secundário tem contorno e fundo transparente', async () => {
    await noTema(
      tema,
      <Botao rotulo="Voltar" variante="secundario" aoPressionar={() => {}} />,
    );
    expect(screen.getByRole('button', { name: 'Voltar' })).toHaveStyle({
      backgroundColor: 'transparent',
      borderColor: coresDoTema.acaoSecundaria,
      borderWidth: 1,
    });
  });

  it('formato do protótipo: padrão de 50 px e raio 12; compacto de 44 e raio 10; rótulo em peso 600', async () => {
    await noTema(
      tema,
      <>
        <Botao rotulo="Padrão" aoPressionar={() => {}} />
        <Botao rotulo="Compacto" tamanho="compacto" aoPressionar={() => {}} />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Padrão' })).toHaveStyle({
      minHeight: 50,
      borderRadius: 12,
      paddingHorizontal: 20,
    });
    expect(screen.getByRole('button', { name: 'Compacto' })).toHaveStyle({
      minHeight: 44,
      borderRadius: 10,
      paddingHorizontal: 14,
    });
    expect(screen.getByText('Padrão')).toHaveStyle({ fontWeight: '600' });
  });

  it('apagar: transparente, com borda de 1 px e texto na cor de apagar', async () => {
    await noTema(
      tema,
      <Botao
        rotulo="Apagar o diário inteiro"
        icone="apagar"
        variante="apagar"
        aoPressionar={() => {}}
      />,
    );
    const botao = screen.getByRole('button', {
      name: 'Apagar o diário inteiro',
    });
    expect(botao).toHaveStyle({
      backgroundColor: 'transparent',
      borderColor: coresDoTema.apagar,
      borderWidth: 1,
    });
    expect(screen.getByText('Apagar o diário inteiro')).toHaveStyle({
      color: coresDoTema.apagar,
    });
  });

  it('apagar: foco sem faixa interna, anel afastado da borda', async () => {
    await noTema(
      tema,
      <Botao
        rotulo="Apagar"
        variante="apagar"
        aoPressionar={() => {}}
        demonstracao="foco"
      />,
    );
    const estilo = ReactNative.StyleSheet.flatten(
      screen.getByRole('button', { name: 'Apagar' }).props.style,
    );
    expect(estilo.outlineOffset).toBe(anelDeFoco.afastamento);
    expect(estilo.boxShadow).toBeUndefined();
  });

  it('apagar desabilitado e pressionado seguem o padrão', async () => {
    await noTema(
      tema,
      <>
        <Botao
          rotulo="Desab"
          variante="apagar"
          aoPressionar={() => {}}
          desabilitado
        />
        <Botao
          rotulo="Press"
          variante="apagar"
          aoPressionar={() => {}}
          demonstracao="pressionado"
        />
      </>,
    );
    expect(screen.getByRole('button', { name: 'Desab' })).toHaveStyle({
      opacity: estadoDeInteracao.opacidadeDesabilitado,
    });
    expect(screen.getByRole('button', { name: 'Press' })).toHaveStyle({
      opacity: estadoDeInteracao.opacidadePressionado,
    });
  });

  it('desabilitado não dispara e é anunciado como desabilitado', async () => {
    const aoPressionar = jest.fn();
    await noTema(
      tema,
      <Botao rotulo="Salvar" aoPressionar={aoPressionar} desabilitado />,
    );
    const botao = screen.getByRole('button', { name: 'Salvar' });
    await fireEvent.press(botao);
    expect(aoPressionar).not.toHaveBeenCalled();
    expect(botao).toBeDisabled();
  });

  it('foco mostra o anel com a cor do tema; botão colorido ganha a faixa', async () => {
    await noTema(tema, <Botao rotulo="Salvar" aoPressionar={() => {}} />);
    const botao = screen.getByRole('button', { name: 'Salvar' });
    expect(botao).not.toHaveStyle({ outlineWidth: 2 });
    await fireEvent(botao, 'focus');
    expect(botao).toHaveStyle({
      outlineWidth: 2,
      outlineOffset: anelDeFoco.afastamento,
      outlineColor: coresDoTema.anelDeFoco,
      boxShadow: `0 0 0 2px ${coresDoTema.fundo}`,
    });
    await fireEvent(botao, 'blur');
    expect(botao).not.toHaveStyle({ outlineWidth: 2 });
  });

  it('foco no secundário não tem a faixa interna', async () => {
    await noTema(
      tema,
      <Botao
        rotulo="Voltar"
        variante="secundario"
        aoPressionar={() => {}}
        demonstracao="foco"
      />,
    );
    const estilo = ReactNative.StyleSheet.flatten(
      screen.getByRole('button', { name: 'Voltar' }).props.style,
    );
    expect(estilo.outlineColor).toBe(coresDoTema.anelDeFoco);
    expect(estilo.outlineOffset).toBe(anelDeFoco.afastamento);
    expect(estilo.boxShadow).toBeUndefined();
  });

  it('pressionado muda a aparência', async () => {
    await noTema(tema, <Botao rotulo="Salvar" aoPressionar={() => {}} />);
    const botao = screen.getByRole('button', { name: 'Salvar' });
    await fireEvent(botao, 'pressIn');
    expect(botao).toHaveStyle({
      opacity: estadoDeInteracao.opacidadePressionado,
    });
    await fireEvent(botao, 'pressOut');
    expect(botao).toHaveStyle({ opacity: 1 });
  });

  it('só de ícone tem nome acessível e alvo de 44 px', async () => {
    const aoPressionar = jest.fn();
    await noTema(
      tema,
      <BotaoDeIcone
        icone="fechar"
        nome="Fechar aviso"
        aoPressionar={aoPressionar}
      />,
    );
    const botao = screen.getByRole('button', { name: 'Fechar aviso' });
    expect(botao).toHaveStyle({ width: 44, height: 44, borderWidth: 0 });
    await fireEvent.press(botao);
    expect(aoPressionar).toHaveBeenCalled();
  });
});

describe('textoDoContador', () => {
  it.each([
    [0, '0 / 5.000'],
    [999, '999 / 5.000'],
    [1000, '1.000 / 5.000'],
    [5000, '5.000 / 5.000'],
    [5001, '5.001 / 5.000'],
    [1234567, '1.234.567 / 5.000'],
  ])('%i', (quantidade, esperado) => {
    expect(textoDoContador(quantidade, 5000)).toBe(esperado);
  });
});

describe.each(temas)('campo de texto no tema %s', (tema) => {
  function Campo({
    comLimite,
    inicial = 'abc',
  }: {
    comLimite?: boolean;
    inicial?: string;
  }) {
    const [valor, definir] = useState(inicial);
    return (
      <CampoDeTexto
        rotulo="Descrição"
        valor={valor}
        aoMudar={definir}
        comLimite={comLimite}
      />
    );
  }

  // A caixa com borda, fundo e anel de foco é a mãe do campo.
  const caixaDoCampo = () => {
    const caixa = screen.getByLabelText('Descrição').parent;
    if (!caixa) throw new Error('campo sem caixa');
    return caixa;
  };
  const estilo = (no: { props: { style?: unknown } }) =>
    StyleSheet.flatten(no.props.style as never) as Record<string, number>;

  it('mantém o rótulo visível com o campo preenchido e mostra o contador', async () => {
    await noTema(tema, <Campo comLimite />);
    expect(screen.getByText('Descrição')).toBeTruthy();
    expect(screen.getByLabelText('Descrição')).toBeTruthy();
    expect(screen.getByText('3 / 5.000')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('Descrição'), 'abcde');
    expect(screen.getByText('5 / 5.000')).toBeTruthy();
    expect(screen.getByText('Descrição')).toBeTruthy();
  });

  it('conta como a pessoa vê: um emoji vale 1', async () => {
    await noTema(tema, <Campo comLimite inicial="" />);
    await fireEvent.changeText(screen.getByLabelText('Descrição'), '👨‍👩‍👧‍👦a');
    expect(screen.getByText('2 / 5.000')).toBeTruthy();
  });

  it('corta no limite sem partir um emoji ao meio', async () => {
    await noTema(tema, <Campo comLimite inicial="" />);
    const emoji = '👨‍👩‍👧‍👦';
    await fireEvent.changeText(
      screen.getByLabelText('Descrição'),
      emoji.repeat(LIMITE_DE_CARACTERES + 3),
    );
    expect(screen.getByText('5.000 / 5.000')).toBeTruthy();
    expect(screen.getByLabelText('Descrição').props.value).toBe(
      emoji.repeat(LIMITE_DE_CARACTERES),
    );
    expect(screen.getByLabelText('Descrição').props.maxLength).toBeUndefined();
  });

  it.each([
    ['sem erro', undefined, campoDeTexto.borda],
    ['com erro', 'Erro', campoDeTexto.bordaDeErro],
  ])(
    'uma linha %s: o campo ocupa a caixa de 48 px (alvo de 44 px)',
    async (_nome, erro, borda) => {
      await noTema(
        tema,
        <CampoDeTexto
          rotulo="Descrição"
          valor=""
          aoMudar={() => {}}
          erro={erro}
        />,
      );
      const estilo = StyleSheet.flatten(
        screen.getByLabelText('Descrição').props.style,
      );
      // 46 sem erro (borda de 1 px) e 44 com erro (borda de 2 px).
      expect(estilo.minHeight).toBe(campoDeTexto.alturaMinima - 2 * borda);
      expect(estilo.minHeight).toBeGreaterThanOrEqual(alvoMinimo);
    },
  );

  it('sem props, desliga corretor, preenchimento e autocorreção', async () => {
    await noTema(
      tema,
      <CampoDeTexto rotulo="Descrição" valor="" aoMudar={() => {}} />,
    );
    const campo = screen.getByLabelText('Descrição');
    expect(campo.props.spellCheck).toBe(false);
    expect(campo.props.autoComplete).toBe('off');
    expect(campo.props.autoCorrect).toBe(false);
  });

  it('repassa spellCheck e autoComplete', async () => {
    await noTema(
      tema,
      <CampoDeTexto
        rotulo="Descrição"
        valor=""
        aoMudar={() => {}}
        spellCheck
        autoComplete="name"
      />,
    );
    const campo = screen.getByLabelText('Descrição');
    expect(campo.props.spellCheck).toBe(true);
    expect(campo.props.autoComplete).toBe('name');
  });

  it('mostra o contador como 29 / 5.000, ligado ao campo por aria-describedby', async () => {
    await noTema(tema, <Campo comLimite inicial={'a'.repeat(29)} />);
    const contador = screen.getByText('29 / 5.000');
    const campo = screen.getByLabelText('Descrição');
    expect(campo.props['aria-describedby']).toContain(contador.props.id);
  });

  it('tem 48 px de altura, borda de 1 px e fundo do token', async () => {
    await noTema(tema, <Campo />);
    expect(caixaDoCampo()).toHaveStyle({
      minHeight: 48,
      borderWidth: 1,
      borderColor: cores[tema].bordaDoCampo,
      backgroundColor: cores[tema].fundoDoCampo,
      borderRadius: 8,
    });
    expect(screen.getByLabelText('Descrição')).toHaveStyle({ borderWidth: 0 });
  });

  it('o rótulo tem peso regular', async () => {
    await noTema(tema, <Campo />);
    expect(screen.getByText('Descrição')).toHaveStyle({ fontWeight: '400' });
  });

  it('o campo de várias linhas tem a altura exata: borda, 2 linhas e contador', async () => {
    await noTema(
      tema,
      <CampoDeTexto
        rotulo="Descrição"
        valor=""
        aoMudar={() => {}}
        linhas={2}
        comLimite
      />,
    );
    const { alturaDeLinha, borda, paddingVertical, reservaDoContador } =
      campoDeTexto;
    const esperada =
      2 * borda + paddingVertical + 2 * alturaDeLinha + reservaDoContador;
    expect(estilo(caixaDoCampo()).minHeight).toBe(esperada);
    // D-04: caixa de cerca de 83 px com duas linhas e contador.
    expect(Math.abs(esperada - 83)).toBeLessThanOrEqual(2);
    expect(esperada).toBeGreaterThanOrEqual(2 * alturaDeLinha);
  });

  it('o contador não cobre o texto: fica no fluxo, fora da área do campo', async () => {
    const aoMudar = () => {};
    // Várias linhas: o campo e a faixa do contador somam a altura da caixa.
    const { unmount } = await noTema(
      tema,
      <CampoDeTexto
        rotulo="Descrição"
        valor={'a '.repeat(500)}
        aoMudar={aoMudar}
        linhas={2}
        comLimite
      />,
    );
    const caixa = caixaDoCampo();
    const campo = estilo(screen.getByLabelText('Descrição'));
    const contador = screen.getByText(/ \/ 5\.000$/);
    const faixa = contador.parent as { props: { style?: unknown } };
    expect(estilo(contador).position).toBeUndefined();
    expect(estilo(faixa).position).toBeUndefined();
    expect(2 * campoDeTexto.borda + campo.height! + estilo(faixa).height!).toBe(
      estilo(caixa).minHeight,
    );
    // A área do campo termina onde a faixa do contador começa.
    expect(campo.paddingBottom).toBe(0);
    await unmount();
    // Uma linha: o contador é irmão do campo, que ocupa só o espaço que sobra.
    await noTema(
      tema,
      <CampoDeTexto
        rotulo="Descrição"
        valor={'a'.repeat(500)}
        aoMudar={aoMudar}
        comLimite
      />,
    );
    const contador1 = screen.getByText(/ \/ 5\.000$/);
    expect(estilo(contador1).position).toBeUndefined();
    expect(estilo(caixaDoCampo()).flexDirection).toBe('row');
    expect(estilo(screen.getByLabelText('Descrição')).flex).toBe(1);
    expect(contador1.parent?.parent).toBe(caixaDoCampo());
  });

  it('borda mais preenchimento somam o mesmo com e sem erro', async () => {
    const soma = (erro?: string) => {
      const estiloDaCaixa = estilo(caixaDoCampo());
      const estiloDoCampo = estilo(screen.getByLabelText('Descrição'));
      return {
        horizontal:
          estiloDaCaixa.borderWidth! + estiloDoCampo.paddingHorizontal!,
        topo: estiloDaCaixa.borderWidth! + estiloDoCampo.paddingTop!,
        altura: estiloDaCaixa.minHeight,
        erro,
      };
    };
    const { unmount } = await noTema(
      tema,
      <CampoDeTexto
        rotulo="Descrição"
        valor=""
        aoMudar={() => {}}
        comLimite
        linhas={2}
      />,
    );
    const sem = soma();
    await unmount();
    await noTema(
      tema,
      <CampoDeTexto
        rotulo="Descrição"
        valor=""
        aoMudar={() => {}}
        comLimite
        linhas={2}
        erro="Erro."
      />,
    );
    const com = soma('Erro.');
    expect(com.horizontal).toBe(sem.horizontal);
    expect(com.topo).toBe(sem.topo);
    expect(com.altura).toBe(sem.altura);
  });

  it('a família do texto digitado é sem serifa por padrão e serifada pela prop; o resto não muda', async () => {
    const { unmount } = await noTema(
      tema,
      <CampoDeTexto
        rotulo="Descrição"
        valor="x"
        aoMudar={() => {}}
        ajuda="Ajuda"
        comLimite
        erro="Erro."
      />,
    );
    expect(screen.getByLabelText('Descrição')).toHaveStyle({
      fontFamily: familiaDeFonte.semSerifa,
    });
    await unmount();
    await noTema(
      tema,
      <CampoDeTexto
        rotulo="Descrição"
        valor="x"
        aoMudar={() => {}}
        familiaDoTexto="serifada"
        ajuda="Ajuda"
        comLimite
        erro="Erro."
      />,
    );
    expect(screen.getByLabelText('Descrição')).toHaveStyle({
      fontFamily: familiaDeFonte.serifada,
    });
    expect(screen.getByText('Ajuda')).toHaveStyle({
      fontFamily: familiaDeFonte.semSerifa,
    });
    expect(screen.getByText('1 / 5.000')).toHaveStyle({
      fontFamily: familiaDeFonte.semSerifa,
    });
    expect(screen.getByText('Erro.')).toHaveStyle({
      fontFamily: familiaDeFonte.semSerifa,
    });
  });

  it('a mensagem de erro tem 16 px', async () => {
    await noTema(
      tema,
      <CampoDeTexto
        rotulo="Descrição"
        valor=""
        aoMudar={() => {}}
        erro="Erro."
      />,
    );
    expect(screen.getByText('Erro.')).toHaveStyle({ fontSize: 16 });
  });

  it('ícone do erro: na cor do erro e escondido do leitor de tela', async () => {
    const { toJSON } = await noTema(
      tema,
      <CampoDeTexto
        rotulo="Descrição"
        valor=""
        aoMudar={() => {}}
        erro="Erro."
      />,
    );
    const json = JSON.stringify(toJSON());
    expect(json).toContain(cores[tema].erro);
    expect(json).toContain('RNSVGSvgView');
  });

  it('ajuda sem serifa', async () => {
    await noTema(
      tema,
      <CampoDeTexto
        rotulo="Descrição"
        valor=""
        aoMudar={() => {}}
        ajuda="Ajuda"
      />,
    );
    expect(screen.getByText('Ajuda')).toHaveStyle({
      fontFamily: familiaDeFonte.semSerifa,
    });
  });

  it('com erro: borda de 2 px na cor do erro, ícone, mensagem e aria', async () => {
    await noTema(
      tema,
      <CampoDeTexto
        rotulo="Descrição"
        valor=""
        aoMudar={() => {}}
        ajuda="Ajuda"
        erro="Mensagem de erro."
      />,
    );
    const campo = screen.getByLabelText('Descrição');
    expect(caixaDoCampo()).toHaveStyle({
      borderWidth: 2,
      borderColor: cores[tema].erro,
      minHeight: 48,
    });
    expect(campo.props['aria-invalid']).toBe(true);
    const mensagem = screen.getByText('Mensagem de erro.');
    expect(mensagem).toHaveStyle({ color: cores[tema].erro });
    // Ícone ao lado da mensagem: o erro não aparece só pela cor.
    expect(mensagem.parent?.children.length).toBe(2);
    const id = mensagem.parent?.props.id;
    expect(id).toBeTruthy();
    expect(campo.props['aria-describedby']).toContain(id);
  });

  it('sem erro, não marca aria-invalid', async () => {
    await noTema(tema, <Campo />);
    expect(screen.getByLabelText('Descrição').props['aria-invalid']).toBe(
      false,
    );
  });

  it('aria-describedby lista ajuda, contador e erro, nessa ordem, com ids existentes', async () => {
    await noTema(
      tema,
      <CampoDeTexto
        rotulo="Descrição"
        valor="a"
        aoMudar={() => {}}
        ajuda="Ajuda"
        comLimite
        erro="Erro."
      />,
    );
    const ids = (
      screen.getByLabelText('Descrição').props['aria-describedby'] as string
    ).split(' ');
    expect(ids).toHaveLength(3);
    expect(screen.getByText('Ajuda').props.id).toBe(ids[0]);
    expect(screen.getByText('1 / 5.000').props.id).toBe(ids[1]);
    expect(screen.getByText('Erro.').parent?.props.id).toBe(ids[2]);
  });

  it('sem ajuda, contador nem erro, não tem aria-describedby', async () => {
    await noTema(tema, <Campo />);
    expect(
      screen.getByLabelText('Descrição').props['aria-describedby'],
    ).toBeUndefined();
  });

  it('sem limite não mostra contador', async () => {
    await noTema(tema, <Campo />);
    expect(screen.queryByText('3 / 5.000')).toBeNull();
  });

  it('desabilitado não é editável', async () => {
    await noTema(
      tema,
      <CampoDeTexto
        rotulo="Descrição"
        valor=""
        aoMudar={() => {}}
        desabilitado
      />,
    );
    expect(screen.getByLabelText('Descrição').props.editable).toBe(false);
  });

  it('foco mostra o anel', async () => {
    await noTema(tema, <Campo />);
    await fireEvent(screen.getByLabelText('Descrição'), 'focus');
    expect(caixaDoCampo()).toHaveStyle({
      outlineColor: cores[tema].anelDeFoco,
    });
  });
});

describe.each(temas)('seleção no tema %s', (tema) => {
  const opcoes = [
    { valor: 'a', rotulo: 'Semana' },
    { valor: 'b', rotulo: 'Mês' },
  ];

  it('segmentada: a selecionada tem Verde de seleção, sinal de marcado e estado', async () => {
    const aoMudar = jest.fn();
    await noTema(
      tema,
      <SelecaoSegmentada
        nome="Período"
        opcoes={opcoes}
        valor="a"
        aoMudar={aoMudar}
      />,
    );
    const radioSemana = screen.getByRole('radio', { name: 'Semana' });
    const radioMes = screen.getByRole('radio', { name: 'Mês' });
    expect(radioSemana).toBeChecked();
    expect(radioMes).not.toBeChecked();
    expect(radioSemana).toHaveStyle({
      backgroundColor: cores[tema].selecionada,
    });
    expect(radioSemana).toHaveStyle({ minHeight: alvoMinimo });
    await fireEvent.press(radioMes);
    expect(aoMudar).toHaveBeenCalledWith('b');
  });

  it('pílula alterna e anuncia o estado', async () => {
    const aoAlternar = jest.fn();
    await noTema(
      tema,
      <Pilula rotulo="Trabalho" selecionada={false} aoAlternar={aoAlternar} />,
    );
    const pilula = screen.getByRole('checkbox', { name: 'Trabalho' });
    expect(pilula).not.toBeChecked();
    await fireEvent.press(pilula);
    expect(aoAlternar).toHaveBeenCalledWith(true);
  });

  it('pílula selecionada e desabilitada', async () => {
    const aoAlternar = jest.fn();
    await noTema(
      tema,
      <>
        <Pilula rotulo="Marcada" selecionada aoAlternar={aoAlternar} />
        <Pilula
          rotulo="Bloqueada"
          selecionada={false}
          aoAlternar={aoAlternar}
          desabilitada
        />
      </>,
    );
    expect(screen.getByRole('checkbox', { name: 'Marcada' })).toBeChecked();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Bloqueada' }));
    expect(aoAlternar).not.toHaveBeenCalled();
  });

  it('não selecionada: 44 px, borda de 1,5 px de 3:1, fundo da página e peso 400', async () => {
    await noTema(
      tema,
      <>
        <Pilula rotulo="Livre" selecionada={false} aoAlternar={() => {}} />
        <SelecaoSegmentada
          nome="Período"
          opcoes={opcoes}
          valor="a"
          aoMudar={() => {}}
        />
      </>,
    );
    const coresDoTema = cores[tema];
    for (const opcao of [
      screen.getByRole('checkbox', { name: 'Livre' }),
      screen.getByRole('radio', { name: 'Mês' }),
    ]) {
      expect(opcao).toHaveStyle({
        minHeight: 44,
        borderRadius: raio.pilula,
        borderWidth: 1.5,
        borderColor: coresDoTema.bordaDaOpcao,
        backgroundColor: coresDoTema.fundo,
      });
    }
    expect(screen.getByText('Livre')).toHaveStyle({
      color: coresDoTema.texto,
      fontWeight: '400',
    });
  });

  it('segmento: opções de mesma largura (flex 1, base 0) e selecionado com raio, borda e peso', async () => {
    await noTema(
      tema,
      <SelecaoSegmentada
        nome="Intensidade"
        opcoes={[
          { valor: 'b', rotulo: 'Baixa' },
          { valor: 'm', rotulo: 'Média' },
          { valor: 'a', rotulo: 'Alta' },
        ]}
        valor="m"
        aoMudar={() => {}}
      />,
    );
    const coresDoTema = cores[tema];
    for (const nome of ['Baixa', 'Média', 'Alta']) {
      expect(screen.getByRole('radio', { name: nome })).toHaveStyle({
        flexGrow: 1,
        flexShrink: 1,
        flexBasis: 0,
      });
    }
    expect(screen.getByRole('radio', { name: 'Média' })).toHaveStyle({
      borderRadius: raio.pilula,
      borderWidth: 1.5,
      borderColor: coresDoTema.selecionada,
      backgroundColor: coresDoTema.selecionada,
    });
    expect(screen.getByText('Média')).toHaveStyle({ fontWeight: '400' });
  });

  it('pílula não ocupa largura repartida', async () => {
    await noTema(
      tema,
      <Pilula rotulo="Livre" selecionada={false} aoAlternar={() => {}} />,
    );
    expect(
      StyleSheet.flatten(
        screen.getByRole('checkbox', { name: 'Livre' }).props.style,
      ),
    ).not.toHaveProperty('flexGrow');
  });

  it('sinal de marcado de 16 px só na selecionada (pílula e segmento)', async () => {
    await noTema(
      tema,
      <>
        <Pilula rotulo="Marcada" selecionada aoAlternar={() => {}} />
        <Pilula rotulo="Livre" selecionada={false} aoAlternar={() => {}} />
        <SelecaoSegmentada
          nome="Período"
          opcoes={opcoes}
          valor="a"
          aoMudar={() => {}}
        />
      </>,
    );
    type No = {
      type: string;
      props: Record<string, unknown>;
      children?: No[] | null;
    };
    // Svgs dentro da opção de nome dado, lidos da árvore renderizada.
    const svgsDe = (nome: string) => {
      const achados: No[] = [];
      let dentro = false;
      const andar = (no: No) => {
        const proprio = no.props?.accessibilityLabel === nome;
        if (proprio) dentro = true;
        if (dentro && /svg/i.test(no.type) && no.props.width !== undefined)
          achados.push(no);
        (no.children ?? []).forEach(
          (filho) => typeof filho === 'object' && andar(filho),
        );
        if (proprio) dentro = false;
      };
      andar(screen.toJSON() as No);
      return achados;
    };
    expect(svgsDe('Marcada')[0]?.props).toMatchObject({
      width: 16,
      height: 16,
    });
    expect(svgsDe('Semana')[0]?.props).toMatchObject({
      width: 16,
      height: 16,
    });
    expect(svgsDe('Livre')).toHaveLength(0);
    expect(svgsDe('Mês')).toHaveLength(0);
  });

  it('emoção pesada marcada usa a terracota; desmarcada, é igual às outras', async () => {
    await noTema(
      tema,
      <>
        <Pilula rotulo="Raiva" pesada selecionada aoAlternar={() => {}} />
        <Pilula
          rotulo="Medo"
          pesada
          selecionada={false}
          aoAlternar={() => {}}
        />
      </>,
    );
    expect(screen.getByRole('checkbox', { name: 'Raiva' })).toHaveStyle({
      borderColor: cores[tema].selecionadaPesada,
      backgroundColor: cores[tema].selecionadaPesada,
    });
    expect(screen.getByText('Raiva')).toHaveStyle({
      color: cores[tema].textoSobreSelecionada,
    });
    expect(screen.getByRole('checkbox', { name: 'Medo' })).toHaveStyle({
      borderColor: cores[tema].bordaDaOpcao,
      backgroundColor: cores[tema].fundo,
    });
  });

  it('selecionada: Verde de seleção, texto no peso 400 e sinal de marcado de 16 px', async () => {
    await noTema(
      tema,
      <Pilula rotulo="Marcada" selecionada aoAlternar={() => {}} />,
    );
    const coresDoTema = cores[tema];
    expect(screen.getByRole('checkbox', { name: 'Marcada' })).toHaveStyle({
      minHeight: 44,
      borderWidth: 1.5,
      borderColor: coresDoTema.selecionada,
      backgroundColor: coresDoTema.selecionada,
    });
    expect(screen.getByText('Marcada')).toHaveStyle({
      color: coresDoTema.textoSobreSelecionada,
      fontWeight: '400',
    });
  });

  it('foco numa opção selecionada ganha anel duplo', async () => {
    await noTema(
      tema,
      <Pilula
        rotulo="Marcada"
        selecionada
        aoAlternar={() => {}}
        demonstracao="foco"
      />,
    );
    expect(screen.getByRole('checkbox', { name: 'Marcada' })).toHaveStyle({
      outlineColor: cores[tema].anelDeFoco,
      boxShadow: `0 0 0 2px ${cores[tema].fundo}`,
    });
  });
});

describe.each(temas)('interruptor no tema %s', (tema) => {
  it.each([true, false])(
    'trilha com borda de 2 px, botão branco, ligado=%s',
    async (ligado) => {
      await noTema(
        tema,
        <Interruptor
          rotulo="Lembrete"
          ligado={ligado}
          aoAlternar={jest.fn()}
        />,
      );
      const chave = screen.getByRole('switch', { name: 'Lembrete' });
      // A chave vem antes do rótulo, como no protótipo.
      const elementoDaTrilha = chave
        .children[0] as unknown as ReactTestInstance;
      const trilha = StyleSheet.flatten(elementoDaTrilha.props.style);
      expect(trilha).toMatchObject({
        width: 52,
        height: 32,
        borderWidth: 2,
        borderColor: cores[tema].bordaDoInterruptor,
        backgroundColor: ligado
          ? cores[tema].selecionada
          : cores[tema].trilhaDoInterruptorDesligado,
      });
      const botao = StyleSheet.flatten(
        (elementoDaTrilha.children[0] as ReactTestInstance).props.style,
      );
      expect(botao).toMatchObject({
        backgroundColor: cores[tema].botaoDoInterruptor,
      });
    },
  );

  it('alterna e anuncia o estado', async () => {
    const aoAlternar = jest.fn();
    await noTema(
      tema,
      <Interruptor rotulo="Lembrete" ligado={false} aoAlternar={aoAlternar} />,
    );
    const chave = screen.getByRole('switch', { name: 'Lembrete' });
    expect(chave).not.toBeChecked();
    expect(chave).toHaveStyle({ minHeight: alvoMinimo });
    await fireEvent.press(chave);
    expect(aoAlternar).toHaveBeenCalledWith(true);
  });

  it('sem rótulo visível: o nome fica só para o leitor de tela', async () => {
    await noTema(
      tema,
      <Interruptor
        rotulo="Lembrete"
        rotuloVisivel={false}
        ligado
        aoAlternar={jest.fn()}
      />,
    );
    expect(screen.getByRole('switch', { name: 'Lembrete' })).toBeChecked();
    expect(screen.queryByText('Lembrete')).toBeNull();
  });

  it('desabilitado não dispara', async () => {
    const aoAlternar = jest.fn();
    await noTema(
      tema,
      <Interruptor
        rotulo="Lembrete"
        ligado
        aoAlternar={aoAlternar}
        desabilitado
      />,
    );
    await fireEvent.press(screen.getByRole('switch', { name: 'Lembrete' }));
    expect(aoAlternar).not.toHaveBeenCalled();
  });
});

type NoJson = {
  type: string;
  props: Record<string, unknown>;
  children?: NoJson[] | null;
};

function acharNo(no: unknown, tipo: string): NoJson | undefined {
  const lista = Array.isArray(no) ? no : [no];
  for (const item of lista as NoJson[]) {
    if (!item || typeof item !== 'object') continue;
    if (item.type === tipo) return item;
    const filho = acharNo(item.children ?? [], tipo);
    if (filho) return filho;
  }
  return undefined;
}

describe.each(temas)('etiqueta, painel e aviso no tema %s', (tema) => {
  const TEXTO_DO_AVISO =
    'O Livre Arbítrio não é terapia e não substitui um psicólogo.';

  it('etiqueta: sem serifa, 16 px, 30 px de altura, borda de 1 px (D-02)', async () => {
    await noTema(tema, <Etiqueta rotulo="Leve" testID="caixa" />);
    expect(screen.getByText('Leve')).toHaveStyle({
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: 16,
      lineHeight: 20,
      color: cores[tema].texto,
    });
    const caixa = StyleSheet.flatten(screen.getByTestId('caixa').props.style);
    expect(caixa).toMatchObject({
      borderWidth: 1,
      borderRadius: raio.pilula,
      paddingVertical: 4,
      paddingHorizontal: 12,
      borderColor: cores[tema].etiquetaBorda,
      backgroundColor: cores[tema].etiqueta,
    });
    // Altura de uma linha, somada dos estilos renderizados (D-02: 28 a 30 px).
    const texto = StyleSheet.flatten(screen.getByText('Leve').props.style);
    const altura =
      2 * caixa.borderWidth + 2 * caixa.paddingVertical + texto.lineHeight;
    expect(altura).toBeGreaterThanOrEqual(28);
    expect(altura).toBeLessThanOrEqual(32);
  });

  it('painel: título em seminegrito e raio de 12 px (D-06)', async () => {
    await noTema(
      tema,
      <Painel titulo="Resumo" testID="caixa">
        <ReactNative.Text>conteúdo</ReactNative.Text>
      </Painel>,
    );
    expect(screen.getByRole('heading', { name: 'Resumo' })).toHaveStyle({
      fontFamily: familiaDeFonte.serifada,
      fontWeight: '600',
      color: cores[tema].texto,
    });
    expect(screen.getByTestId('caixa')).toHaveStyle({
      borderRadius: 12,
      padding: 16,
      gap: 8,
      backgroundColor: cores[tema].painel,
    });
  });

  it('aviso de frase única: sem título, texto sem serifa e medidas do D-06', async () => {
    await noTema(tema, <Aviso texto={TEXTO_DO_AVISO} testID="caixa" />);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByText(TEXTO_DO_AVISO)).toHaveStyle({
      fontFamily: familiaDeFonte.semSerifa,
      fontSize: 16,
      lineHeight: 23,
      color: cores[tema].texto,
    });
    const caixa = StyleSheet.flatten(screen.getByTestId('caixa').props.style);
    expect(caixa).toMatchObject({
      borderRadius: 12,
      paddingVertical: 12,
      paddingHorizontal: 16,
      gap: 12,
      backgroundColor: cores[tema].painel,
    });
    // Duas linhas, somadas dos estilos renderizados (D-06: 69 px).
    const texto = StyleSheet.flatten(
      screen.getByText(TEXTO_DO_AVISO).props.style,
    );
    const altura = 2 * caixa.paddingVertical + 2 * texto.lineHeight;
    expect(altura).toBeGreaterThanOrEqual(67);
    expect(altura).toBeLessThanOrEqual(71);
    // Ícone de 24 px, oculto do leitor de tela.
    const svg = acharNo(screen.toJSON(), 'RNSVGSvgView');
    expect(svg).toBeDefined();
    expect(svg?.props).toMatchObject({
      width: 24,
      height: 24,
      'aria-hidden': true,
      stroke: cores[tema].texto,
    });
  });

  it('aviso com título mantém o cabeçalho, o texto e a ação', async () => {
    const aoPressionar = jest.fn();
    await noTema(
      tema,
      <Aviso
        titulo="Título"
        texto="Texto"
        acao={<Botao rotulo="Entendi" aoPressionar={aoPressionar} />}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Título' })).toBeTruthy();
    expect(screen.getByText('Texto')).toHaveStyle({
      fontFamily: familiaDeFonte.semSerifa,
      color: cores[tema].textoDeApoio,
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Entendi' }));
    expect(aoPressionar).toHaveBeenCalled();
  });
});

describe.each(temas)('diálogo de confirmação no tema %s', (tema) => {
  async function montar(visivel: boolean) {
    const aoConfirmar = jest.fn();
    const aoCancelar = jest.fn();
    await noTema(
      tema,
      <DialogoDeConfirmacao
        visivel={visivel}
        titulo="Título"
        texto="Texto"
        rotuloDeConfirmar="Apagar"
        rotuloDeCancelar="Cancelar"
        varianteDeConfirmar="apagar"
        aoConfirmar={aoConfirmar}
        aoCancelar={aoCancelar}
      />,
    );
    return { aoConfirmar, aoCancelar };
  }

  it('fechado não mostra nada', async () => {
    await montar(false);
    expect(screen.queryByText('Título')).toBeNull();
  });

  it('aberto mostra os dois botões: Cancelar cheio, apagar só com contorno', async () => {
    const { aoConfirmar, aoCancelar } = await montar(true);
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveStyle({
      backgroundColor: cores[tema].acaoPrincipal,
    });
    expect(screen.getByRole('button', { name: 'Apagar' })).toHaveStyle({
      backgroundColor: 'transparent',
      borderColor: cores[tema].apagar,
    });
    expect(screen.getByTestId('caixa-do-dialogo')).toHaveStyle({
      backgroundColor: cores[tema].fundo,
      borderRadius: 20,
      padding: 24,
      gap: 14,
    });
    expect(screen.getByTestId('veu-do-dialogo')).toHaveStyle({
      backgroundColor: cores[tema].veuDoDialogo,
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Cancelar' }));
    expect(aoCancelar).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Apagar' }));
    expect(aoConfirmar).toHaveBeenCalledTimes(1);
  });
});

describe('focoDeveMostrarAnel', () => {
  const alvo = (resultadoDoMatches: boolean | 'erro') => ({
    target: {
      matches: () => {
        if (resultadoDoMatches === 'erro') throw new Error('sem suporte');
        return resultadoDoMatches;
      },
    },
  });

  it('na web segue :focus-visible', () => {
    expect(focoDeveMostrarAnel(alvo(true), 'web')).toBe(true);
    expect(focoDeveMostrarAnel(alvo(false), 'web')).toBe(false);
  });

  it('na web, sem matches ou sem suporte, mostra o anel', () => {
    expect(focoDeveMostrarAnel(undefined, 'web')).toBe(true);
    expect(focoDeveMostrarAnel({ target: {} }, 'web')).toBe(true);
    expect(focoDeveMostrarAnel(alvo('erro'), 'web')).toBe(true);
  });

  it('fora da web mantém o comportamento atual', () => {
    expect(focoDeveMostrarAnel(alvo(false), 'ios')).toBe(true);
  });
});
