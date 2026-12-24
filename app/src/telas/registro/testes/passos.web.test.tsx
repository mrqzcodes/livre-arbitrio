import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { act, createRef, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { gravarPreferencia } from '../../../ui/preferencia-de-tema';
import { ProvedorDeTema } from '../../../ui/tema';
import { cores, type NomeDoTema } from '../../../ui/tokens';
import { rascunhoVazio } from '../fluxo-do-registro';
import { PassoEscrever } from '../passo-escrever';
import { PassoMarcar } from '../passo-marcar';
import type { RascunhoDoRegistro } from '../rascunhos';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('../../../ui/movimento', () => ({
  ...jest.requireActual('../../../ui/movimento'),
  useMovimentoReduzido: () => true,
}));

let recipiente: HTMLElement;
let raiz: Root;
let ultimo: RascunhoDoRegistro;
const aoSeguir = jest.fn();
const aoContinuarEmOutro = jest.fn();

beforeEach(() => {
  aoSeguir.mockClear();
  aoContinuarEmOutro.mockClear();
  recipiente = document.body.appendChild(document.createElement('div'));
  raiz = createRoot(recipiente);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  recipiente.remove();
});

function Escrever({ inicial = '' }: { inicial?: string }) {
  const [texto, definirTexto] = useState(inicial);
  return (
    <PassoEscrever
      rotulo="Anotação (opcional)"
      texto={texto}
      aoMudar={definirTexto}
      aoSeguir={aoSeguir}
      aoContinuarEmOutro={aoContinuarEmOutro}
      referencia={createRef()}
    />
  );
}

const referenciaDoGrupo = createRef<never>();
function Marcar({ inicial }: { inicial?: Partial<RascunhoDoRegistro> }) {
  const [rascunho, definirRascunho] = useState({
    ...rascunhoVazio,
    ...inicial,
  });
  ultimo = rascunho;
  return (
    <PassoMarcar
      rascunho={rascunho}
      aoMudar={(mudanca) =>
        definirRascunho((antes) => ({ ...antes, ...mudanca }))
      }
      rotuloDeRevisar="Revisar registro"
      aoSeguir={aoSeguir}
      referencia={referenciaDoGrupo}
    />
  );
}

const montar = (elemento: React.ReactElement) =>
  act(async () =>
    raiz.render(
      <ProvedorDeTema>
        <div role="main">
          <h1>Novo registro</h1>
          {elemento}
        </div>
      </ProvedorDeTema>,
    ),
  );
const controle = (papel: string, nome: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[role="${papel}"]`)).find(
    (elemento) =>
      elemento.getAttribute('aria-label') === nome ||
      elemento.textContent?.startsWith(nome),
  );
const tocar = async (elemento: HTMLElement | undefined) => {
  if (!elemento) throw new Error('elemento não encontrado');
  await act(async () => userEvent.setup().click(elemento));
};
const area = () => document.querySelector('textarea')!;
const escrever = (texto: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      'value',
    )!.set!.call(area(), texto);
    area().dispatchEvent(new Event('input', { bubbles: true }));
  });
const linhas = () => recipiente.textContent ?? '';
const alertas = () =>
  Array.from(document.querySelectorAll('[role="alert"]')).map(
    (alerta) => alerta.textContent,
  );
async function violacoes() {
  const resultado = await axe.run(document.body, {
    rules: {
      'color-contrast': { enabled: false },
      region: { enabled: false },
    },
  });
  return resultado.violations.map(
    (violacao) => `${violacao.id}: ${violacao.nodes.length}`,
  );
}
const comoNoNavegador = (cor: string) => {
  const amostra = document.createElement('span');
  amostra.style.color = cor;
  return amostra.style.color;
};

const partes = [{ pilar: 'lazer', parte: 'lazer.descanso' }];

describe('Escrever', () => {
  it('desliga o corretor e o preenchimento (dado de saúde), com nome e contador ligados ao campo', async () => {
    await montar(<Escrever />);
    expect(area().getAttribute('spellcheck')).toBe('false');
    expect(area().getAttribute('autocomplete')).toBe('off');
    expect(area().getAttribute('autocorrect')).toBe('off');
    expect(area().getAttribute('aria-label')).toBe('Anotação (opcional)');
    expect(
      document.getElementById(area().getAttribute('aria-describedby')!)
        ?.textContent,
    ).toBe('0 / 5.000');
  });

  it('é opcional: Continuar segue com a anotação vazia', async () => {
    await montar(<Escrever />);
    await tocar(controle('button', 'Continuar'));
    expect(aoSeguir).toHaveBeenCalledTimes(1);
  });

  it('o contador conta como a pessoa vê, e o texto não passa de 5.000', async () => {
    await montar(<Escrever />);
    await escrever('Olá 👩‍👩‍👧');
    expect(linhas()).toContain('5 / 5.000');
    await escrever('a'.repeat(5001));
    expect(area().value).toHaveLength(5000);
  });

  it('só oferece "Continuar em novo registro" no limite; o aviso some quando o texto diminui', async () => {
    await montar(<Escrever inicial={'a'.repeat(4999)} />);
    const continuarEmOutro = () =>
      controle('button', 'Continuar em novo registro');
    expect(continuarEmOutro()).toBeUndefined();
    await escrever('a'.repeat(5000));
    expect(linhas()).toContain(
      'Os pilares e as emoções já vão marcados no próximo registro.',
    );
    await tocar(continuarEmOutro());
    expect(aoContinuarEmOutro).toHaveBeenCalledTimes(1);
    expect(aoSeguir).not.toHaveBeenCalled();
    await escrever('a'.repeat(4999));
    expect(continuarEmOutro()).toBeUndefined();
  });

  it('o aviso do limite segue a p. 18: "5.000" em negrito, traço e filetes, que o leitor de tela não recebe', async () => {
    await montar(<Escrever inicial={'a'.repeat(5000)} />);
    const aviso = document.querySelector('[role="status"]')!;
    expect(aviso.textContent).toBe(
      '5.000 / 5.000 caracteres' +
        'Os pilares e as emoções já vão marcados no próximo registro.' +
        'Continuar em novo registro',
    );
    const emNegrito = Array.from(aviso.querySelectorAll('*')).filter(
      (elemento) =>
        elemento.children.length === 0 &&
        !elemento.closest('[role="button"]') &&
        getComputedStyle(elemento).fontWeight === '700',
    );
    expect(emNegrito.map((elemento) => elemento.textContent)).toEqual([
      '5.000',
    ]);
    // As duas linhas: filete em cima, ícone, traço e texto.
    const linhasDoAviso = Array.from(aviso.children).slice(0, 2);
    for (const linhaDoAviso of linhasDoAviso) {
      expect(getComputedStyle(linhaDoAviso).borderTopWidth).toBe('1px');
      const [icone, traco, texto] = Array.from(linhaDoAviso.children);
      expect(icone!.getAttribute('aria-hidden')).toBe('true');
      expect(traco!.getAttribute('aria-hidden')).toBe('true');
      expect(getComputedStyle(traco!).width).toBe('1px');
      expect(texto!.closest('[aria-hidden]')).toBeNull();
    }
  });

  it('o anel de foco aparece para quem chega pelo Tab, não para quem toca', async () => {
    await montar(<Escrever />);
    const caixa = () => area().parentElement!;
    await tocar(area());
    expect(document.activeElement).toBe(area());
    expect(getComputedStyle(caixa()).outlineStyle).not.toBe('solid');
    await act(async () => area().blur());
    await act(async () => userEvent.setup().tab());
    expect(document.activeElement).toBe(area());
    expect(getComputedStyle(caixa()).outlineStyle).toBe('solid');
    await act(async () => area().blur());
    expect(getComputedStyle(caixa()).outlineStyle).not.toBe('solid');
  });
});

describe('Marcar', () => {
  it('traz os grupos na própria página, sem lista nem Confirmar; a intensidade só com emoção marcada', async () => {
    await montar(<Marcar />);
    for (const texto of ['Pilar e parte', 'Emoções leves', 'É uma escolha'])
      expect(linhas()).toContain(texto);
    expect(linhas()).not.toContain('Intensidade');
    expect(controle('button', 'Confirmar')).toBeUndefined();
    await tocar(controle('button', 'Calma'));
    expect(linhas()).toContain('Intensidade (opcional)');
    expect(
      document.querySelector('[aria-label="Intensidade de calma"]'),
    ).not.toBeNull();
  });

  it('"É uma escolha" abre o prazo, em 7 dias; desligar o recolhe e não perde o que foi escolhido', async () => {
    await montar(<Marcar />);
    const chave = () => controle('switch', 'É uma escolha');
    expect(controle('radio', '7 dias')).toBeUndefined();
    await tocar(chave());
    expect(chave()?.getAttribute('aria-checked')).toBe('true');
    expect(controle('radio', '7 dias')?.getAttribute('aria-checked')).toBe(
      'true',
    );
    await tocar(controle('radio', '3 meses'));
    expect(ultimo).toMatchObject({ escolha: true, prazo_retorno: '3_meses' });
    await tocar(chave());
    expect(controle('radio', '3 meses')).toBeUndefined();
    expect(ultimo.escolha).toBe(false);
    await tocar(chave());
    expect(controle('radio', '3 meses')?.getAttribute('aria-checked')).toBe(
      'true',
    );
  });

  it('o botão nunca fica desativado: sem pilar, o foco vai ao grupo, já descrito pela mensagem, em cada tentativa', async () => {
    await montar(<Marcar />);
    const revisar = () => controle('button', 'Revisar registro');
    expect(revisar()?.getAttribute('aria-disabled')).not.toBe('true');
    const grupo = controle('heading', 'Pilar e parte')!;
    const descricoes: (string | null | undefined)[] = [];
    grupo.addEventListener('focus', () =>
      descricoes.push(
        document.getElementById(grupo.getAttribute('aria-describedby') ?? '')
          ?.textContent,
      ),
    );
    await tocar(revisar());
    await act(async () => grupo.blur());
    await tocar(revisar());
    expect(document.activeElement).toBe(grupo);
    expect(descricoes).toEqual([
      'Escolha ao menos um pilar.',
      'Escolha ao menos um pilar.',
    ]);
    expect(alertas()).toEqual(['Escolha ao menos um pilar.']);
    expect(aoSeguir).not.toHaveBeenCalled();
  });

  it('com pilar e sem emoção, o foco vai às emoções; marcada uma, a mensagem some e segue', async () => {
    await montar(<Marcar inicial={{ pilares: partes }} />);
    await tocar(controle('button', 'Revisar registro'));
    expect(document.activeElement?.textContent).toBe('Emoções leves');
    expect(alertas()).toEqual(['Escolha ao menos uma emoção.']);
    await tocar(controle('button', 'Calma'));
    expect(alertas()).toEqual([]);
    await tocar(controle('button', 'Revisar registro'));
    expect(aoSeguir).toHaveBeenCalledTimes(1);
  });
});

describe.each(['claro', 'escuro'] as NomeDoTema[])('no tema %s', (tema) => {
  beforeEach(() => gravarPreferencia(tema));
  afterEach(() => gravarPreferencia('automatico'));

  it('Escrever: tinta do tema, sem caixa, e nada no axe, também com o aviso do limite', async () => {
    await montar(<Escrever />);
    const estilo = getComputedStyle(area());
    expect(estilo.color).toBe(comoNoNavegador(cores[tema].texto));
    expect(estilo.borderTopWidth).toBe('0px');
    expect(await violacoes()).toEqual([]);
    await escrever('a'.repeat(5000));
    expect(await violacoes()).toEqual([]);
  });

  it('Marcar: nada no axe vazio, com erro, com as partes abertas e com o prazo', async () => {
    await montar(<Marcar />);
    expect(await violacoes()).toEqual([]);
    await tocar(controle('button', 'Revisar registro'));
    expect(await violacoes()).toEqual([]);
    await tocar(controle('button', 'Lazer'));
    await tocar(controle('checkbox', 'Descanso'));
    await tocar(controle('button', 'Calma'));
    await tocar(controle('switch', 'É uma escolha'));
    expect(await violacoes()).toEqual([]);
  });
});
