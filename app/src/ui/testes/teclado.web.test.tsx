import userEvent from '@testing-library/user-event';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Botao } from '../botao';
import { CampoDeTexto } from '../campo-de-texto';
import { DialogoDeConfirmacao } from '../dialogo-de-confirmacao';
import { Interruptor } from '../interruptor';
import { Pilula, SelecaoSegmentada } from '../selecao';
import { ProvedorDeTema } from '../tema';
import { simularFocoVisivel } from './modalidade-de-entrada';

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

async function montar(elemento: React.ReactElement) {
  await act(async () => {
    react.render(<ProvedorDeTema>{elemento}</ProvedorDeTema>);
  });
}

function porNome(papel: string, nome: string) {
  return Array.from(document.querySelectorAll(`[role="${papel}"]`)).find(
    (e) => e.getAttribute('aria-label') === nome,
  ) as HTMLElement;
}

function focado() {
  return (document.activeElement as HTMLElement | null)?.getAttribute(
    'aria-label',
  );
}

describe('teclado na web', () => {
  it('Tab percorre os controles na ordem e pula o desabilitado', async () => {
    const usuario = userEvent.setup();
    await montar(
      <>
        <Botao rotulo="Um" aoPressionar={() => {}} />
        <Botao rotulo="Desabilitado" aoPressionar={() => {}} desabilitado />
        <Interruptor rotulo="Dois" ligado={false} aoAlternar={() => {}} />
        <Pilula rotulo="Três" selecionada={false} aoAlternar={() => {}} />
      </>,
    );
    const ordem: (string | null | undefined)[] = [];
    for (let i = 0; i < 3; i++) {
      await act(async () => usuario.tab());
      ordem.push(focado());
    }
    expect(ordem).toEqual(['Um', 'Dois', 'Três']);
    expect(
      porNome('button', 'Desabilitado').getAttribute('aria-disabled'),
    ).toBe('true');
  });

  it.each(['{Enter}', ' '])(
    'a tecla %j ativa botão, pílula, opção e interruptor uma vez',
    async (tecla) => {
      const usuario = userEvent.setup();
      const aoBotao = jest.fn();
      const aoPilula = jest.fn();
      const aoOpcao = jest.fn();
      const aoChave = jest.fn();
      await montar(
        <>
          <Botao rotulo="Um" aoPressionar={aoBotao} />
          <Pilula rotulo="Três" selecionada={false} aoAlternar={aoPilula} />
          <SelecaoSegmentada
            nome="Grupo"
            opcoes={[
              { valor: 'a', rotulo: 'A' },
              { valor: 'b', rotulo: 'B' },
            ]}
            valor="a"
            aoMudar={aoOpcao}
          />
          <Interruptor rotulo="Dois" ligado={false} aoAlternar={aoChave} />
        </>,
      );
      const alvos = [
        porNome('button', 'Um'),
        porNome('checkbox', 'Três'),
        porNome('radio', 'B'),
        porNome('switch', 'Dois'),
      ];
      for (const alvo of alvos) {
        await act(async () => alvo.focus());
        await act(async () => usuario.keyboard(tecla));
      }
      expect(aoBotao).toHaveBeenCalledTimes(1);
      expect(aoPilula).toHaveBeenCalledTimes(1);
      expect(aoPilula).toHaveBeenCalledWith(true);
      expect(aoOpcao).toHaveBeenCalledTimes(1);
      expect(aoOpcao).toHaveBeenCalledWith('b');
      expect(aoChave).toHaveBeenCalledTimes(1);
      expect(aoChave).toHaveBeenCalledWith(true);
    },
  );

  it('o foco aparece ao focar e some ao sair', async () => {
    await montar(<Botao rotulo="Um" aoPressionar={() => {}} />);
    const botao = porNome('button', 'Um');
    await act(async () => botao.focus());
    expect(getComputedStyle(botao).outlineWidth).toBe('2px');
    await act(async () => botao.blur());
    expect(getComputedStyle(botao).outlineWidth).not.toBe('2px');
  });
});

describe('anel de foco na web: só com foco visível', () => {
  async function comFocoVisivel(visivel: boolean, acao: () => void) {
    const original = Element.prototype.matches;
    const espiao = jest
      .spyOn(Element.prototype, 'matches')
      .mockImplementation(function (this: Element, seletor: string) {
        return seletor === ':focus-visible'
          ? visivel
          : original.call(this, seletor);
      } as never);
    try {
      await act(async () => acao());
    } finally {
      espiao.mockRestore();
    }
  }

  it('foco por clique ou toque não mostra o anel', async () => {
    await montar(<Botao rotulo="Um" aoPressionar={() => {}} />);
    const botao = porNome('button', 'Um');
    await comFocoVisivel(false, () => botao.focus());
    expect(document.activeElement).toBe(botao);
    expect(getComputedStyle(botao).outlineWidth).not.toBe('2px');
  });

  it('foco por teclado mostra o anel, inclusive o programático depois dele', async () => {
    await montar(<Botao rotulo="Um" aoPressionar={() => {}} />);
    const botao = porNome('button', 'Um');
    await comFocoVisivel(true, () => botao.focus());
    expect(getComputedStyle(botao).outlineWidth).toBe('2px');
  });
});

describe('anel de foco na web: clique sem anel, Tab com anel', () => {
  let restaurar: () => void;
  beforeEach(() => {
    restaurar = simularFocoVisivel();
  });
  afterEach(() => restaurar());

  const temAnel = (e: HTMLElement) =>
    getComputedStyle(e).outlineWidth === '2px';
  const porRotulo = (nome: string) =>
    document.querySelector(`[aria-label="${nome}"]`) as HTMLElement;

  it('botão, campo, interruptor e pílula: clique sem anel; Tab depois, com anel', async () => {
    const usuario = userEvent.setup();
    await montar(
      <>
        <Botao rotulo="Um" aoPressionar={() => {}} />
        <CampoDeTexto rotulo="Campo" valor="" aoMudar={() => {}} />
        <Interruptor rotulo="Dois" ligado={false} aoAlternar={() => {}} />
        <Pilula rotulo="Três" selecionada={false} aoAlternar={() => {}} />
      </>,
    );
    const botao = porRotulo('Um');
    const campo = document.querySelector('input, textarea') as HTMLElement;
    for (const alvo of [botao, campo, porRotulo('Dois'), porRotulo('Três')]) {
      await act(async () => usuario.click(alvo));
      expect(document.activeElement).toBe(alvo);
      expect(temAnel(alvo)).toBe(false);
    }
    await act(async () => usuario.click(botao));
    expect(temAnel(botao)).toBe(false);
    await act(async () => usuario.tab());
    expect(temAnel(document.activeElement as HTMLElement)).toBe(true);
    await act(async () => usuario.tab({ shift: true }));
    expect(document.activeElement).toBe(botao);
    expect(temAnel(botao)).toBe(true);
  });
});

describe('diálogo de confirmação na web', () => {
  function ComAbertura({ aoCancelar }: { aoCancelar: () => void }) {
    const [aberto, definirAberto] = useState(false);
    return (
      <>
        <Botao rotulo="Abrir" aoPressionar={() => definirAberto(true)} />
        <DialogoDeConfirmacao
          visivel={aberto}
          titulo="Título"
          texto="Texto"
          rotuloDeConfirmar="Apagar"
          rotuloDeCancelar="Cancelar"
          varianteDeConfirmar="apagar"
          aoConfirmar={() => definirAberto(false)}
          aoCancelar={() => {
            aoCancelar();
            definirAberto(false);
          }}
        />
      </>
    );
  }

  it('foco inicia em Cancelar, fica preso e volta ao controle que abriu', async () => {
    const usuario = userEvent.setup();
    await montar(<ComAbertura aoCancelar={() => {}} />);
    const abrir = porNome('button', 'Abrir');
    await act(async () => abrir.focus());
    await act(async () => usuario.keyboard('{Enter}'));

    const dialogo = document.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialogo.getAttribute('aria-label')).toBe('Título');
    expect(focado()).toBe('Cancelar');

    for (let i = 0; i < 5; i++) {
      await act(async () => usuario.tab());
      expect(dialogo.contains(document.activeElement)).toBe(true);
    }
    for (let i = 0; i < 5; i++) {
      await act(async () => usuario.tab({ shift: true }));
      expect(dialogo.contains(document.activeElement)).toBe(true);
    }

    await act(async () => usuario.keyboard('{Escape}'));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(abrir);
  });

  it('Esc cancela uma vez', async () => {
    const usuario = userEvent.setup();
    const aoCancelar = jest.fn();
    await montar(<ComAbertura aoCancelar={aoCancelar} />);
    await act(async () => porNome('button', 'Abrir').focus());
    await act(async () => usuario.keyboard('{Enter}'));
    await act(async () => usuario.keyboard('{Escape}'));
    expect(aoCancelar).toHaveBeenCalledTimes(1);
  });
});

describe('campo de texto na web', () => {
  it('sem props, o DOM sai com spellcheck e autocomplete desligados', async () => {
    await montar(
      <CampoDeTexto rotulo="Descrição" valor="" aoMudar={() => {}} />,
    );
    const campo = document.querySelector('input, textarea') as HTMLElement;
    expect(campo.getAttribute('spellcheck')).toBe('false');
    expect(campo.getAttribute('autocomplete')).toBe('off');
    expect(campo.getAttribute('autocorrect')).toBe('off');
  });
});
