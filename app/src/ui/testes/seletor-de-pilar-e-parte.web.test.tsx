import userEvent from '@testing-library/user-event';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { CATALOGO } from '@livre-arbitrio/dominio';
import {
  SeletorDePilarEParte,
  type ParteMarcada,
} from '../seletor-de-pilar-e-parte';
import { ProvedorDeTema } from '../tema';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: HTMLElement;
let react: Root;

beforeEach(() => {
  raiz = document.createElement('div');
  document.body.appendChild(raiz);
  react = createRoot(raiz);
});

afterEach(async () => {
  await act(async () => react.unmount());
  raiz.remove();
});

function Controlado() {
  const [valor, definir] = useState<ParteMarcada[]>([]);
  return <SeletorDePilarEParte valor={valor} aoMudar={definir} />;
}

async function montar() {
  await act(async () => {
    react.render(
      <ProvedorDeTema>
        <Controlado />
      </ProvedorDeTema>,
    );
  });
}

const textoFocado = () =>
  (document.activeElement as HTMLElement | null)?.textContent ?? '';
const atributoFocado = (nome: string) =>
  document.activeElement?.getAttribute(nome);

// O jsdom não faz layout: as linhas dos botões vêm destas posições.
function simularLinhas(linhas: string[][]) {
  const lugar = (elemento: HTMLElement) => {
    const nome = (elemento.textContent ?? '').split(':')[0]!;
    const linha = linhas.findIndex((nomes) => nomes.includes(nome));
    return linha < 0
      ? { topo: 0, esquerda: 0 }
      : { topo: linha * 52, esquerda: linhas[linha]!.indexOf(nome) * 130 };
  };
  const espioes = [
    jest
      .spyOn(HTMLElement.prototype, 'offsetTop', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return lugar(this).topo;
      }),
    jest
      .spyOn(HTMLElement.prototype, 'offsetLeft', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return lugar(this).esquerda;
      }),
  ];
  return () => espioes.forEach((espiao) => espiao.mockRestore());
}

describe('lugar do painel', () => {
  it('entra depois do último pilar da linha do que foi aberto, e o foco fica no pilar', async () => {
    const restaurar = simularLinhas([
      ['Relacionamento', 'Trabalho'],
      ['Estudos', 'Financeiro'],
      ['Saúde', 'Lazer', 'Fé'],
    ]);
    try {
      const usuario = userEvent.setup();
      await montar();
      const ordem = () =>
        Array.from(
          raiz.querySelectorAll('[aria-expanded], [role="group"]'),
        ).map((elemento) =>
          elemento.getAttribute('role') === 'group'
            ? 'painel'
            : elemento.textContent,
        );
      const pilar = (nome: string) =>
        Array.from(raiz.querySelectorAll<HTMLElement>('[aria-expanded]')).find(
          (botao) => botao.textContent === nome,
        )!;
      await act(async () => usuario.click(pilar('Relacionamento')));
      expect(ordem().slice(0, 4)).toEqual([
        'Relacionamento',
        'Trabalho',
        'painel',
        'Estudos',
      ]);
      await act(async () => usuario.click(pilar('Saúde')));
      expect(ordem().slice(-2)).toEqual(['Fé', 'painel']);
      expect(textoFocado()).toBe('Saúde');
      await act(async () => usuario.click(pilar('Estudos')));
      expect(ordem().slice(2, 5)).toEqual(['Estudos', 'Financeiro', 'painel']);
      // A ponta fica sob o pilar aberto: 28 px do começo dele, menos meio lado.
      const ponta = raiz.querySelector<HTMLElement>(
        '[role="group"] > [aria-hidden="true"]',
      )!;
      expect(ponta.style.left).toBe('20px');
    } finally {
      restaurar();
    }
  });
});

describe('teclado na web', () => {
  // Uma linha por pilar: o painel vem logo depois do que foi aberto.
  let restaurar: () => void;
  beforeEach(() => {
    restaurar = simularLinhas(
      CATALOGO.pilares.map((pilarDoCatalogo) => [pilarDoCatalogo.nome]),
    );
  });
  afterEach(() => restaurar());

  it('Tab vai de pilar em pilar; Enter abre; Tab entra nas partes; Espaço marca e desmarca', async () => {
    const usuario = userEvent.setup();
    await montar();
    await act(async () => usuario.tab());
    expect(textoFocado()).toContain('Relacionamento');
    await act(async () => usuario.tab());
    expect(textoFocado()).toContain('Trabalho');
    await act(async () => usuario.keyboard('{Enter}'));
    expect(atributoFocado('aria-expanded')).toBe('true');
    await act(async () => usuario.tab());
    expect(atributoFocado('role')).toBe('checkbox');
    expect(textoFocado()).toContain('Carreira');
    await act(async () => usuario.tab());
    expect(textoFocado()).toContain('Expectativas');
    await act(async () => usuario.keyboard(' '));
    expect(atributoFocado('aria-checked')).toBe('true');
    await act(async () => usuario.keyboard(' '));
    expect(atributoFocado('aria-checked')).toBe('false');
    await act(async () => usuario.tab());
    await act(async () => usuario.tab());
    expect(atributoFocado('role')).toBe('button');
    expect(textoFocado()).toContain('Estudos');
  });

  it('Espaço no cabeçalho do pilar abre e fecha', async () => {
    const usuario = userEvent.setup();
    await montar();
    await act(async () => usuario.tab());
    await act(async () => usuario.keyboard(' '));
    expect(atributoFocado('aria-expanded')).toBe('true');
    expect(raiz.querySelectorAll('[role="checkbox"]').length).toBe(3);
    await act(async () => usuario.keyboard(' '));
    expect(atributoFocado('aria-expanded')).toBe('false');
  });
});
