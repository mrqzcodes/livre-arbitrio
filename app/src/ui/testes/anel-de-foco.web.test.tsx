import userEvent from '@testing-library/user-event';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { AbasDoDiario } from '../abas-do-diario';
import { Botao } from '../botao';
import { CampoDeTexto } from '../campo-de-texto';
import { EstruturaDeNavegacao } from '../estrutura-de-navegacao';
import { Interruptor } from '../interruptor';
import { ListaDeAreas } from '../lista-de-areas';
import { Pilula, SelecaoSegmentada } from '../selecao';
import { ProvedorDeTema } from '../tema';
import { simularFocoVisivel } from './modalidade-de-entrada';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// O roteador não roda no jsdom: Link e usePathname são trocados por versões
// simples. O que está em teste é o anel de foco, não a navegação.
const mockLargura = jest.fn<number, []>();
jest.mock('../largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura(),
}));

let mockCaminhoAtual = '/pilares';
jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  return {
    usePathname: () => mockCaminhoAtual,
    Link: ({
      href,
      children,
    }: {
      href: string;
      children: React.ReactElement<{ onPress?: () => void }>;
    }) =>
      React.cloneElement(children, {
        href,
        onPress: () => {
          mockCaminhoAtual = href;
          children.props.onPress?.();
        },
      }),
  };
});

let raiz: HTMLElement;
let react: Root;
let restaurar: () => void;

beforeEach(() => {
  mockCaminhoAtual = '/pilares';
  restaurar = simularFocoVisivel();
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});

afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
  restaurar();
});

async function montar(elemento: React.ReactElement) {
  await act(async () => {
    react.render(<ProvedorDeTema>{elemento}</ProvedorDeTema>);
  });
}

// No campo de texto o anel fica na caixa que tem a borda, em volta do campo.
const temAnel = (elemento: Element | null) => {
  const alvo = elemento?.matches('input, textarea')
    ? elemento.parentElement
    : elemento;
  return getComputedStyle(alvo as HTMLElement).outlineWidth === '2px';
};
const porRotulo = (nome: string) =>
  document.querySelector<HTMLElement>(`[aria-label="${nome}"]`) as HTMLElement;
const porTexto = (papel: string, texto: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[role="${papel}"]`)).find(
    (elemento) => elemento.textContent === texto,
  ) as HTMLElement;

type Alvo = {
  nome: string;
  achar: () => HTMLElement;
  // Campo de texto é a exceção: no clique o navegador mostra o anel (decisão
  // do Eli), então ele tem caso próprio abaixo.
  semAnelNoClique: boolean;
};

const alvos: Alvo[] = [
  { nome: 'botão', achar: () => porRotulo('Um'), semAnelNoClique: true },
  {
    nome: 'campo de texto',
    achar: () => document.querySelector('input, textarea') as HTMLElement,
    semAnelNoClique: false,
  },
  {
    nome: 'interruptor',
    achar: () => porRotulo('Dois'),
    semAnelNoClique: true,
  },
  { nome: 'pílula', achar: () => porRotulo('Três'), semAnelNoClique: true },
  {
    // Só a opção marcada entra no Tab; as setas levam às outras.
    nome: 'seleção segmentada',
    achar: () => porRotulo('A'),
    semAnelNoClique: true,
  },
  {
    nome: 'aba do diário',
    achar: () => porTexto('link', 'Calendário'),
    semAnelNoClique: true,
  },
  {
    nome: 'item do menu lateral',
    achar: () => porTexto('link', 'Leituras'),
    semAnelNoClique: true,
  },
];

function Tudo() {
  return (
    <>
      <Botao rotulo="Um" aoPressionar={() => {}} />
      <CampoDeTexto rotulo="Campo" valor="" aoMudar={() => {}} />
      <Interruptor rotulo="Dois" ligado={false} aoAlternar={() => {}} />
      <Pilula rotulo="Três" selecionada={false} aoAlternar={() => {}} />
      <SelecaoSegmentada
        nome="Grupo"
        opcoes={[
          { valor: 'a', rotulo: 'A' },
          { valor: 'b', rotulo: 'B' },
        ]}
        valor="a"
        aoMudar={() => {}}
      />
      <AbasDoDiario />
      <ListaDeAreas />
    </>
  );
}

describe('anel de foco na web: clique sem anel', () => {
  it.each(alvos.filter((alvo) => alvo.semAnelNoClique))(
    '$nome: clicar foca e não mostra o anel',
    async ({ achar }) => {
      const usuario = userEvent.setup();
      await montar(<Tudo />);
      const alvo = achar();
      await act(async () => usuario.click(alvo));
      expect(document.activeElement).toBe(alvo);
      expect(temAnel(alvo)).toBe(false);
    },
  );

  it('campo de texto: clicar foca e mostra o anel', async () => {
    const usuario = userEvent.setup();
    await montar(<Tudo />);
    const campo = alvos[1]?.achar() as HTMLElement;
    await act(async () => usuario.click(campo));
    expect(document.activeElement).toBe(campo);
    expect(temAnel(campo)).toBe(true);
  });
});

it('campo de texto: só a caixa tem anel; o campo tira o do navegador', async () => {
  await montar(<Tudo />);
  const campo = alvos[1]?.achar() as HTMLElement;
  await act(async () => campo.focus());
  expect(temAnel(campo)).toBe(true);
  // Largura zero não basta: o anel do navegador ("auto") ignora a largura.
  expect(campo.style.outlineStyle).toBe('none');
});

describe('anel de foco na web: Tab e Shift+Tab com anel', () => {
  it('depois do clique, Tab e Shift+Tab mostram o anel em todos os alvos', async () => {
    const usuario = userEvent.setup();
    await montar(<Tudo />);
    const botao = alvos[0]?.achar() as HTMLElement;
    await act(async () => usuario.click(botao));
    expect(temAnel(botao)).toBe(false);

    const ida: HTMLElement[] = [];
    for (let indice = 0; indice < 40; indice++) {
      await act(async () => usuario.tab());
      const ativo = document.activeElement as HTMLElement;
      if (ativo === document.body || ida.includes(ativo)) break;
      ida.push(ativo);
      expect(temAnel(ativo)).toBe(true);
    }
    for (const alvo of alvos.slice(1)) {
      expect(ida).toContain(alvo.achar());
    }

    // Volta pelo mesmo caminho, a partir do último alvo.
    await act(async () => (ida[ida.length - 1] as HTMLElement).focus());
    for (let indice = ida.length - 2; indice >= 0; indice--) {
      await act(async () => usuario.tab({ shift: true }));
      expect(document.activeElement).toBe(ida[indice]);
      expect(temAnel(ida[indice] ?? null)).toBe(true);
    }
  });

  it('Tab depois de um clique no meio da lista volta o anel', async () => {
    const usuario = userEvent.setup();
    await montar(<Tudo />);
    const interruptor = porRotulo('Dois');
    await act(async () => usuario.click(interruptor));
    expect(temAnel(interruptor)).toBe(false);
    await act(async () => usuario.tab());
    expect(document.activeElement).toBe(porRotulo('Três'));
    expect(temAnel(porRotulo('Três'))).toBe(true);
    await act(async () => usuario.tab({ shift: true }));
    expect(document.activeElement).toBe(interruptor);
    expect(temAnel(interruptor)).toBe(true);
  });
});

describe('anel de foco do menu do celular na web', () => {
  const botao = () =>
    document.querySelector<HTMLElement>('[aria-expanded]') as HTMLElement;
  const itens = () => Array.from(document.querySelectorAll<HTMLElement>('a'));

  async function montarCelular() {
    mockLargura.mockReturnValue(320);
    await montar(
      <EstruturaDeNavegacao>
        <h1>Pilares</h1>
      </EstruturaDeNavegacao>,
    );
  }

  it('botão do menu: o clique mantém o foco no botão sem anel; aberto, o primeiro item fica sem anel e Tab mostra o anel', async () => {
    const usuario = userEvent.setup();
    await montarCelular();
    await act(async () =>
      usuario.pointer({ keys: '[MouseLeft>]', target: botao() }),
    );
    expect(document.activeElement).toBe(botao());
    expect(temAnel(botao())).toBe(false);
    await act(async () => usuario.pointer({ keys: '[/MouseLeft]' }));
    expect(botao().getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(itens()[0]);
    expect(temAnel(itens()[0] as HTMLElement)).toBe(false);
    await act(async () => usuario.tab());
    expect(document.activeElement).toBe(itens()[1]);
    expect(temAnel(itens()[1] as HTMLElement)).toBe(true);
  });

  it('item do menu: clicar foca e não mostra o anel', async () => {
    const usuario = userEvent.setup();
    await montarCelular();
    await act(async () => usuario.click(botao()));
    const ultimo = itens()[itens().length - 1] as HTMLElement;
    await act(async () =>
      usuario.pointer({ keys: '[MouseLeft>]', target: ultimo }),
    );
    expect(document.activeElement).toBe(ultimo);
    expect(temAnel(ultimo)).toBe(false);
    await act(async () => usuario.pointer({ keys: '[/MouseLeft]' }));
  });

  it('Tab e Shift+Tab percorrem o botão e os itens, todos com anel', async () => {
    const usuario = userEvent.setup();
    await montarCelular();
    await act(async () => usuario.click(botao()));
    for (let indice = 0; indice < itens().length; indice++) {
      await act(async () => usuario.tab());
      expect(temAnel(document.activeElement)).toBe(true);
    }
    expect(document.activeElement).toBe(botao());
    for (let indice = 0; indice < itens().length; indice++) {
      await act(async () => usuario.tab({ shift: true }));
      expect(temAnel(document.activeElement)).toBe(true);
    }
  });

  it('aberto com o teclado: primeiro item com anel', async () => {
    const usuario = userEvent.setup();
    await montarCelular();
    await act(async () => botao().focus());
    await act(async () => usuario.keyboard('{Enter}'));
    expect(document.activeElement).toBe(itens()[0]);
    expect(temAnel(itens()[0] as HTMLElement)).toBe(true);
  });

  it('fechar com clique no item devolve o foco ao botão sem anel', async () => {
    const usuario = userEvent.setup();
    await montarCelular();
    await act(async () => usuario.click(botao()));
    await act(async () => usuario.click(itens()[2] as HTMLElement));
    expect(botao().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(botao());
    expect(temAnel(botao())).toBe(false);
  });

  it('fechar com clique no botão mantém o botão sem anel', async () => {
    const usuario = userEvent.setup();
    await montarCelular();
    await act(async () => usuario.click(botao()));
    await act(async () => usuario.click(botao()));
    expect(botao().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(botao());
    expect(temAnel(botao())).toBe(false);
  });

  it('fechar com Esc devolve o foco ao botão com anel', async () => {
    const usuario = userEvent.setup();
    await montarCelular();
    await act(async () => usuario.click(botao()));
    await act(async () => usuario.keyboard('{Escape}'));
    expect(botao().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(botao());
    expect(temAnel(botao())).toBe(true);
  });
});

describe('anel de foco do menu lateral (computador) na web', () => {
  it('clicar num item não mostra o anel; Tab e Shift+Tab mostram', async () => {
    const usuario = userEvent.setup();
    mockLargura.mockReturnValue(1280);
    await montar(
      <EstruturaDeNavegacao>
        <h1>Pilares</h1>
      </EstruturaDeNavegacao>,
    );
    expect(document.querySelector('[aria-expanded]')).toBeNull();
    const itens = Array.from(
      document.querySelectorAll<HTMLElement>('[role="navigation"] a'),
    );
    expect(itens).toHaveLength(6);
    await act(async () => usuario.click(itens[1] as HTMLElement));
    expect(document.activeElement).toBe(itens[1]);
    expect(temAnel(itens[1] as HTMLElement)).toBe(false);
    await act(async () => usuario.tab());
    expect(document.activeElement).toBe(itens[2]);
    expect(temAnel(itens[2] as HTMLElement)).toBe(true);
    await act(async () => usuario.tab({ shift: true }));
    expect(document.activeElement).toBe(itens[1]);
    expect(temAnel(itens[1] as HTMLElement)).toBe(true);
  });
});
