import { diaDoCalendario } from '@livre-arbitrio/dominio';
import { act, render, screen, within } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { ProvedorDeTema } from '../../../ui/tema';
import {
  AvisoDeApagado,
  definirAvisoDeApagado,
  limparAvisoDeApagado,
} from '../aviso-de-apagado';
import { RegistroNaLinha, trechoDoRegistro } from '../registro-na-linha';
import { guardarPosicaoDaLista, posicaoDaLista } from '../posicao-da-lista';
import { registroEm } from './fixtures';

jest.mock('expo-router', () => {
  const { cloneElement } = jest.requireActual('react');
  return {
    Link: ({ children, href }: { children: never; href: unknown }) =>
      cloneElement(children, { href }),
  };
});

beforeEach(() => {
  jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
  jest
    .spyOn(ReactNative, 'useWindowDimensions')
    .mockReturnValue({ width: 390, height: 800, scale: 1, fontScale: 1 });
});
afterEach(() => {
  limparAvisoDeApagado();
  jest.restoreAllMocks();
});

describe('registro na lista', () => {
  it('é um link para o registro, só com o id e a origem na rota', async () => {
    const dados = registroEm(2026, 11, 20, 9, 20, {
      id: 'abc',
      texto: 'Texto sigiloso do registro.',
    });
    await render(
      <ProvedorDeTema>
        <RegistroNaLinha dados={dados} origem="/meu-diario/linha-do-tempo" />
      </ProvedorDeTema>,
    );
    const link = screen.getByRole('link');
    expect(link.props.href).toEqual({
      pathname: '/registro',
      params: { id: 'abc', origem: '/meu-diario/linha-do-tempo' },
    });
    expect(JSON.stringify(link.props.href)).not.toContain('sigiloso');
    expect(screen.getByText('Texto sigiloso do registro.')).toBeTruthy();
  });

  it('o nome acessível começa por "Tipo · hora", segue com a anotação e termina com o peso', async () => {
    const dados = registroEm(2026, 11, 20, 9, 20, {
      id: 'abc',
      tipo: 'escolha',
      texto: 'Decidi caminhar.',
    });
    await render(
      <ProvedorDeTema>
        <RegistroNaLinha dados={dados} origem="/meu-diario" />
      </ProvedorDeTema>,
    );
    expect(
      screen.getByRole('link', {
        name: 'Escolha · 09h20. Decidi caminhar. Descanso · Calma. Leve 80%, Pesado 20%',
      }),
    ).toBeTruthy();
  });

  it('sem anotação, o nome traz a frase de sem anotação', async () => {
    const dados = registroEm(2026, 11, 20, 9, 20, { id: 'abc', texto: '' });
    await render(
      <ProvedorDeTema>
        <RegistroNaLinha dados={dados} origem="/meu-diario" />
      </ProvedorDeTema>,
    );
    expect(
      screen.getByRole('link', {
        name: 'Vivência · 09h20. Nenhuma anotação feita no registro. Descanso · Calma. Leve 80%, Pesado 20%',
      }),
    ).toBeTruthy();
  });

  // O percentual exibido decide: 99,6 aparece como 100, e 99,4 como 99.
  it.each([
    [0, 'Leve 0%, Pesado 100%', '100%\u00a0Pesado'],
    [0.4, 'Leve 0%, Pesado 100%', '100%\u00a0Pesado'],
    [0.5, 'Leve 1%, Pesado 99%', null],
    [60, 'Leve 60%, Pesado 40%', null],
    [99.4, 'Leve 99%, Pesado 1%', null],
    [99.6, 'Leve 100%, Pesado 0%', '100%\u00a0Leve'],
    [100, 'Leve 100%, Pesado 0%', '100%\u00a0Leve'],
  ])(
    'com peso %s, o nome termina com "%s", como o do dia no Calendário, e a tela mostra %s',
    async (pesoFinal, pesoLido, umLadoSo) => {
      const dados = registroEm(2026, 11, 20, 9, 20, { peso_final: pesoFinal });
      await render(
        <ProvedorDeTema>
          <RegistroNaLinha dados={dados} origem="/meu-diario" />
        </ProvedorDeTema>,
      );
      const nome = screen.getByRole('link').props.accessibilityLabel as string;
      const apoio = ['Descanso', 'Calma', umLadoSo].filter(Boolean).join(' · ');
      expect(nome.endsWith(` ${apoio}. ${pesoLido}`)).toBe(true);
      const { nome_acessivel: nomeDoDia } = diaDoCalendario(
        [
          {
            ...dados.registro,
            peso_final: pesoFinal,
            pilares: [],
            emocoes: [],
          },
        ],
        '2026-11-20',
      );
      expect(nomeDoDia).toBe(`20 de novembro: ${pesoLido}`);
      // Na tela, o peso é o filete e, com um lado só, também o texto (Eli, #280).
      expect(screen.getByText(apoio)).toBeTruthy();
      expect(screen.queryAllByText(/Leve|Pesado/)).toHaveLength(
        umLadoSo ? 1 : 0,
      );
    },
  );

  it('retorno: a ligação aparece antes da anotação e abre o nome, no lugar do tipo', async () => {
    const ligacao = 'Retorno da escolha de 22 de novembro';
    await render(
      <ProvedorDeTema>
        <RegistroNaLinha
          dados={registroEm(2026, 11, 29, 18, 10, {
            tipo: 'retorno',
            texto: 'Deu certo.',
            peso_final: 100,
          })}
          ligacao={ligacao}
          origem="/meu-diario"
        />
      </ProvedorDeTema>,
    );
    // Texto dentro do link do registro: não há um segundo link.
    const link = screen.getByRole('link');
    expect(link.props.accessibilityLabel).toBe(
      `${ligacao} · 18h10. Deu certo. Descanso · Calma · 100%\u00a0Leve. Leve 100%, Pesado 0%`,
    );
    expect(
      within(link)
        .getAllByText(/./)
        .map((texto) => texto.props.children),
    ).toEqual([ligacao, 'Deu certo.', 'Descanso · Calma · 100%\u00a0Leve']);
  });

  it('registro sem peso: o nome para nas emoções', async () => {
    await render(
      <ProvedorDeTema>
        <RegistroNaLinha
          dados={registroEm(2026, 11, 20, 9, 20, { peso_final: null })}
          origem="/meu-diario"
        />
      </ProvedorDeTema>,
    );
    expect(screen.getByRole('link').props.accessibilityLabel).toMatch(
      /Descanso · Calma\.$/,
    );
  });
});

describe('painel de apagado', () => {
  it('aparece como status com o texto e some quando a pessoa sai da tela', async () => {
    await render(
      <ProvedorDeTema>
        <AvisoDeApagado />
      </ProvedorDeTema>,
    );
    expect(screen.queryByRole('status')).toBeNull();
    await act(async () => definirAvisoDeApagado('Escolha e retorno apagados.'));
    expect(screen.getByRole('status')).toBeTruthy();
    expect(screen.getByText('Escolha e retorno apagados.')).toBeTruthy();
    await screen.unmount();
    await render(
      <ProvedorDeTema>
        <AvisoDeApagado />
      </ProvedorDeTema>,
    );
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('posição da lista', () => {
  it('guarda e devolve por rota; sem registro, zero', () => {
    expect(posicaoDaLista('/meu-diario/calendario')).toBe(0);
    guardarPosicaoDaLista('/meu-diario/calendario', 420);
    expect(posicaoDaLista('/meu-diario/calendario')).toBe(420);
  });
});

describe('trecho do registro', () => {
  const palavras = 'Uma tarde de caminhada longa. '.repeat(10);

  it('texto que cabe fica inteiro; o que passa é cortado entre palavras', () => {
    expect(trechoDoRegistro('Texto curto.')).toBe('Texto curto.');
    const noLimite = palavras.slice(0, 150);
    expect(trechoDoRegistro(noLimite)).toBe(noLimite);
    const trecho = trechoDoRegistro(palavras);
    expect(trecho.length).toBeLessThanOrEqual(151);
    expect(trecho).toMatch(/\S…$/);
    expect(palavras.startsWith(`${trecho.slice(0, -1)} `)).toBe(true);
  });

  it('uma palavra só, maior que o limite, é cortada nela mesma', () => {
    expect(trechoDoRegistro('a'.repeat(400))).toBe(`${'a'.repeat(151)}…`);
  });
});
