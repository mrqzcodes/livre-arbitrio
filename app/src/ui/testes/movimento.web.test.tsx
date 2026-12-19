import userEvent from '@testing-library/user-event';
import { act, useState, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Botao, BotaoDeIcone } from '../botao';
import { BotaoVoltar } from '../botao-voltar';
import { DialogoDeConfirmacao } from '../dialogo-de-confirmacao';
import { Interruptor } from '../interruptor';
import { useMovimentoReduzido } from '../movimento';
import { Pilula, SelecaoSegmentada } from '../selecao';
import { ProvedorDeTema } from '../tema';
import { cores, duracao } from '../tokens';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// "Reduzir movimento" do aparelho, que o teste liga e desliga com a tela aberta.
let reduzido = false;
const ouvintes = new Set<() => void>();
const original = window.matchMedia;
const semAcao = () => {};

let recipiente: HTMLElement;
let raiz: Root;

beforeEach(() => {
  mouse = userEvent.setup();
  reduzido = false;
  window.matchMedia = ((consulta: string) => {
    const doMovimento = consulta.includes('reduced-motion');
    return {
      get matches() {
        return doMovimento && reduzido;
      },
      media: consulta,
      addListener: semAcao,
      removeListener: semAcao,
      addEventListener: (_tipo: string, ouvinte: () => void) => {
        if (doMovimento) ouvintes.add(ouvinte);
      },
      removeEventListener: (_tipo: string, ouvinte: () => void) =>
        ouvintes.delete(ouvinte),
    };
  }) as unknown as typeof window.matchMedia;
  recipiente = document.body.appendChild(document.createElement('div'));
  raiz = createRoot(recipiente);
});

afterEach(async () => {
  await act(async () => raiz.unmount());
  recipiente.remove();
  expect(ouvintes.size).toBe(0);
  window.matchMedia = original;
});

const montar = (elemento: ReactElement) =>
  act(async () => raiz.render(<ProvedorDeTema>{elemento}</ProvedorDeTema>));
const mudarNoAparelho = (valor: boolean) =>
  act(async () => {
    reduzido = valor;
    for (const avisar of [...ouvintes]) avisar();
  });
const esperar = (ms: number) =>
  act(async () => {
    await new Promise((pronto) => setTimeout(pronto, ms));
  });
// Espera o resultado, não um tempo fixo: a máquina de teste pode estar lenta.
const ate = async (pronto: () => boolean) => {
  for (let vez = 0; vez < 100 && !pronto(); vez++) await esperar(20);
  expect(pronto()).toBe(true);
};
const porNome = (nome: string) =>
  document.querySelector<HTMLElement>(`[aria-label="${nome}"]`)!;
const porId = (id: string) =>
  document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
const escala = (elemento: HTMLElement) =>
  Number(/scale\(([\d.]+)\)/.exec(elemento.style.transform)?.[1] ?? 1);
let mouse = userEvent.setup();
const apertar = (elemento: HTMLElement) =>
  act(async () => mouse.pointer({ keys: '[MouseLeft>]', target: elemento }));
const soltar = () => act(async () => mouse.pointer({ keys: '[/MouseLeft]' }));

it('"reduzir movimento" muda com o app aberto, e o ouvinte sai no fim', async () => {
  function Leitura() {
    return <div id="leitura">{String(useMovimentoReduzido())}</div>;
  }
  await montar(<Leitura />);
  const lido = () => document.getElementById('leitura')!.textContent;
  expect(lido()).toBe('false');
  await mudarNoAparelho(true);
  expect(lido()).toBe('true');
  await mudarNoAparelho(false);
  expect(lido()).toBe('false');
});

describe('encolher ao toque', () => {
  const controles: [string, ReactElement][] = [
    ['Botão', <Botao key="b" rotulo="Botão" aoPressionar={semAcao} />],
    [
      'Ícone',
      <BotaoDeIcone
        key="i"
        icone="fechar"
        nome="Ícone"
        aoPressionar={semAcao}
      />,
    ],
    ['Voltar', <BotaoVoltar key="v" aoPressionar={semAcao} />],
    [
      'Opção',
      <Pilula
        key="o"
        rotulo="Opção"
        selecionada={false}
        aoAlternar={semAcao}
      />,
    ],
  ];

  it.each(controles)('%s vai a 0,94 e volta', async (nome, elemento) => {
    await montar(elemento);
    expect(escala(porNome(nome))).toBe(1);
    await apertar(porNome(nome));
    await ate(() => escala(porNome(nome)) === 0.94);
    await soltar();
    await ate(() => escala(porNome(nome)) === 1);
  });

  it('com "reduzir movimento" ligado depois de abrir, nada encolhe', async () => {
    await montar(controles.map(([, elemento]) => elemento) as never);
    await mudarNoAparelho(true);
    for (const [nome] of controles) {
      await apertar(porNome(nome));
      await esperar(80);
      expect(escala(porNome(nome))).toBe(1);
      // O toque ainda responde, sem deslocar nada.
      expect(getComputedStyle(porNome(nome)).opacity).toBe(
        nome === 'Voltar' ? '' : '0.8',
      );
      await soltar();
      expect(escala(porNome(nome))).toBe(1);
    }
  });

  it('ocupado não encolhe', async () => {
    await montar(<Botao rotulo="Ocupado" ocupado aoPressionar={semAcao} />);
    await apertar(porNome('Ocupado'));
    await esperar(duracao.toque + 100);
    expect(escala(porNome('Ocupado'))).toBe(1);
    await soltar();
  });
});

describe('mudança de estado', () => {
  function ComEstado() {
    const [ligado, definirLigado] = useState(false);
    const [marcada, definirMarcada] = useState(false);
    return (
      <>
        <Interruptor
          rotulo="Chave"
          ligado={ligado}
          aoAlternar={definirLigado}
        />
        <Pilula
          rotulo="Emoção"
          papel="botao"
          pesada
          selecionada={marcada}
          aoAlternar={definirMarcada}
        />
      </>
    );
  }
  const trilha = () => porNome('Chave').children[1] as HTMLElement;
  const botaoDaChave = () => trilha().children[0] as HTMLElement;
  // A cor como o navegador a escreve.
  const escrita = (cor: string) => {
    const elemento = document.createElement('div');
    elemento.style.color = cor;
    return elemento.style.color;
  };

  it('o interruptor e a emoção chegam à cor e à posição novas, e a emoção pulsa', async () => {
    await montar(<ComEstado />);
    expect(botaoDaChave().style.transform).toBe('translateX(0px)');
    await act(async () => porNome('Chave').click());
    await act(async () => porNome('Emoção').click());
    const escalas: number[] = [];
    for (let vez = 0; vez < 12; vez++) {
      await esperar(40);
      escalas.push(escala(porNome('Emoção')));
    }
    expect(Math.max(...escalas)).toBeGreaterThan(1.02);
    expect(escalas.at(-1)).toBe(1);
    expect(trilha().style.backgroundColor).toBe(
      escrita(cores.claro.selecionada),
    );
    expect(botaoDaChave().style.transform).toBe('translateX(24px)');
    expect(porNome('Emoção').style.backgroundColor).toBe(
      escrita(cores.claro.selecionadaPesada),
    );
  });

  it('desmarcar a emoção não pulsa', async () => {
    await montar(<ComEstado />);
    await act(async () => porNome('Emoção').click());
    await esperar(duracao.pulso + 100);
    await act(async () => porNome('Emoção').click());
    for (let vez = 0; vez < 6; vez++) {
      await esperar(40);
      expect(escala(porNome('Emoção'))).toBe(1);
    }
    expect(porNome('Emoção').getAttribute('aria-pressed')).toBe('false');
  });

  it('com "reduzir movimento", o estado final aparece na hora', async () => {
    reduzido = true;
    await montar(<ComEstado />);
    await act(async () => porNome('Chave').click());
    await act(async () => porNome('Emoção').click());
    expect(trilha().style.backgroundColor).toBe(
      escrita(cores.claro.selecionada),
    );
    expect(botaoDaChave().style.transform).toBe('translateX(24px)');
    expect(escala(porNome('Emoção'))).toBe(1);
    expect(porNome('Emoção').style.backgroundColor).toBe(
      escrita(cores.claro.selecionadaPesada),
    );
  });
});

describe('diálogo', () => {
  const aoConfirmar = jest.fn();
  beforeEach(() => aoConfirmar.mockClear());

  function ComDialogo() {
    const [aberto, definirAberto] = useState(false);
    return (
      <>
        <Botao rotulo="Abrir" aoPressionar={() => definirAberto(true)} />
        <DialogoDeConfirmacao
          visivel={aberto}
          titulo="Título"
          texto="Texto"
          rotuloDeConfirmar="Confirmar"
          rotuloDeCancelar="Cancelar"
          aoConfirmar={() => {
            aoConfirmar();
            definirAberto(false);
          }}
          aoCancelar={() => definirAberto(false)}
        />
      </>
    );
  }
  const abrir = async () => {
    await act(async () => porNome('Abrir').focus());
    await act(async () => porNome('Abrir').click());
  };

  it('cresce de 0,86 enquanto o véu aparece', async () => {
    await montar(<ComDialogo />);
    await abrir();
    expect(escala(porId('caixa-do-dialogo')!)).toBeLessThan(0.95);
    expect(Number(porId('veu-do-dialogo')!.style.opacity)).toBeLessThan(0.5);
    await ate(() => escala(porId('caixa-do-dialogo')!) === 1);
    expect(porId('veu-do-dialogo')!.style.opacity).toBe('1');
  });

  it('na saída não responde a nada, sai em 150 ms e devolve o foco', async () => {
    await montar(<ComDialogo />);
    await abrir();
    await esperar(duracao.dialogo + 100);
    await act(async () => porNome('Confirmar').click());
    expect(aoConfirmar).toHaveBeenCalledTimes(1);
    expect(porId('veu-do-dialogo')!.hasAttribute('inert')).toBe(true);
    const usuario = userEvent.setup();
    await act(async () => usuario.keyboard('{Escape}'));
    await ate(() => porId('veu-do-dialogo') === null);
    expect(document.activeElement).toBe(porNome('Abrir'));
  });

  it('reabrir no meio da saída mantém o diálogo aberto', async () => {
    await montar(<ComDialogo />);
    await abrir();
    await act(async () => porNome('Cancelar').click());
    await act(async () => porNome('Abrir').click());
    await esperar(duracao.dialogo + 100);
    expect(porId('veu-do-dialogo')!.hasAttribute('inert')).toBe(false);
    expect(porId('veu-do-dialogo')!.style.opacity).toBe('1');
  });

  it('com "reduzir movimento", abre pronto e some na hora', async () => {
    reduzido = true;
    await montar(<ComDialogo />);
    await abrir();
    expect(escala(porId('caixa-do-dialogo')!)).toBe(1);
    expect(porId('veu-do-dialogo')!.style.opacity).toBe('1');
    await act(async () => porNome('Cancelar').click());
    expect(porId('veu-do-dialogo')).toBeNull();
    expect(document.activeElement).toBe(porNome('Abrir'));
  });
});

describe('mouse por cima', () => {
  const pairar = (elemento: HTMLElement, pointerType: string) =>
    act(async () => {
      const evento = new MouseEvent('pointerover', { bubbles: true });
      Object.defineProperty(evento, 'pointerType', { value: pointerType });
      elemento.dispatchEvent(evento);
    });
  const borda = (elemento: HTMLElement) =>
    getComputedStyle(elemento).borderTopColor;

  it('muda a borda com o mouse, não com o dedo nem no desabilitado', async () => {
    await montar(
      <>
        <Botao rotulo="Com mouse" aoPressionar={semAcao} />
        <Botao rotulo="Com dedo" aoPressionar={semAcao} />
        <Botao rotulo="Parado" desabilitado aoPressionar={semAcao} />
      </>,
    );
    const semMouse = borda(porNome('Com mouse'));
    for (const nome of ['Com mouse', 'Parado'])
      await pairar(porNome(nome), 'mouse');
    await pairar(porNome('Com dedo'), 'touch');
    expect(borda(porNome('Com mouse'))).not.toBe(semMouse);
    expect(borda(porNome('Com dedo'))).toBe(semMouse);
    expect(borda(porNome('Parado'))).toBe(semMouse);
  });
});

describe('setas na escolha única', () => {
  const opcoes = [
    { valor: 'a', rotulo: 'A' },
    { valor: 'b', rotulo: 'B', desabilitada: true },
    { valor: 'c', rotulo: 'C' },
  ];
  function Grupo({ inicial }: { inicial: string }) {
    const [valor, definirValor] = useState(inicial);
    return (
      <SelecaoSegmentada
        nome="Grupo"
        opcoes={opcoes}
        valor={valor}
        aoMudar={definirValor}
      />
    );
  }
  const focada = () => document.activeElement?.getAttribute('aria-label');
  const marcada = () =>
    document
      .querySelector('[role="radio"][aria-checked="true"]')
      ?.getAttribute('aria-label');

  it('uma parada de Tab; a seta troca a opção, pula a desabilitada e dá a volta', async () => {
    const usuario = userEvent.setup();
    await montar(
      <>
        <Grupo inicial="a" />
        <Botao rotulo="Depois" aoPressionar={semAcao} />
      </>,
    );
    await act(async () => usuario.tab());
    expect(focada()).toBe('A');
    for (const [tecla, esperada] of [
      ['{ArrowRight}', 'C'],
      ['{ArrowDown}', 'A'],
      ['{ArrowLeft}', 'C'],
      ['{ArrowUp}', 'A'],
    ] as const) {
      await act(async () => usuario.keyboard(tecla));
      expect([focada(), marcada()]).toEqual([esperada, esperada]);
    }
    await act(async () => usuario.tab());
    expect(focada()).toBe('Depois');
  });

  it('sem opção marcada, o Tab para na primeira e o Espaço a marca', async () => {
    const usuario = userEvent.setup();
    await montar(<Grupo inicial="" />);
    await act(async () => usuario.tab());
    expect([focada(), marcada()]).toEqual(['A', undefined]);
    await act(async () => usuario.keyboard(' '));
    expect(marcada()).toBe('A');
  });
});
