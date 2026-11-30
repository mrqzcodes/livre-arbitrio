import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Botao } from '../botao';
import { DialogoDeConfirmacao } from '../dialogo-de-confirmacao';
import { Interruptor } from '../interruptor';
import { Pilula, SelecaoSegmentada } from '../selecao';
import { ProvedorDeTema } from '../tema';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

async function montar(elemento: React.ReactElement) {
  const raiz = document.createElement('div');
  document.body.appendChild(raiz);
  const react = createRoot(raiz);
  await act(async () => {
    react.render(<ProvedorDeTema>{elemento}</ProvedorDeTema>);
  });
  return () => act(async () => react.unmount());
}

function porNome(papel: string, nome: string) {
  return Array.from(document.querySelectorAll(`[role="${papel}"]`)).find(
    (e) => e.getAttribute('aria-label') === nome,
  ) as HTMLElement;
}

// O clique é o que o leitor de tela e o teclado entregam ao controle. A tecla
// Enter em si é tratada pelo Pressable do react-native-web, que o jsdom não
// reproduz fielmente; aqui se confere que o controle é alcançável e ativável.
async function ativar(alvo: HTMLElement) {
  await act(async () => {
    alvo.focus();
    alvo.click();
  });
}

describe('teclado na web', () => {
  it('controles entram na ordem do teclado', async () => {
    const desmontar = await montar(
      <>
        <Botao rotulo="Um" aoPressionar={() => {}} />
        <Botao rotulo="Desabilitado" aoPressionar={() => {}} desabilitado />
        <Interruptor rotulo="Dois" ligado={false} aoAlternar={() => {}} />
        <Pilula rotulo="Três" selecionada={false} aoAlternar={() => {}} />
      </>,
    );
    expect(porNome('button', 'Um').getAttribute('tabindex')).toBe('0');
    expect(porNome('switch', 'Dois').getAttribute('tabindex')).toBe('0');
    expect(porNome('checkbox', 'Três').getAttribute('tabindex')).toBe('0');
    expect(
      porNome('button', 'Desabilitado').getAttribute('aria-disabled'),
    ).toBe('true');
    await desmontar();
  });

  it('botão, pílula, opção e interruptor ativam', async () => {
    const aoBotao = jest.fn();
    const aoPilula = jest.fn();
    const aoOpcao = jest.fn();
    const aoChave = jest.fn();
    const desmontar = await montar(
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
    await ativar(porNome('button', 'Um'));
    await ativar(porNome('checkbox', 'Três'));
    await ativar(porNome('radio', 'B'));
    await ativar(porNome('switch', 'Dois'));
    expect(aoBotao).toHaveBeenCalledTimes(1);
    expect(aoPilula).toHaveBeenCalledWith(true);
    expect(aoOpcao).toHaveBeenCalledWith('b');
    expect(aoChave).toHaveBeenCalledWith(true);
    await desmontar();
  });

  it('o foco aparece ao focar e some ao sair', async () => {
    const desmontar = await montar(
      <Botao rotulo="Um" aoPressionar={() => {}} />,
    );
    const botao = porNome('button', 'Um');
    await act(async () => botao.focus());
    expect(getComputedStyle(botao).outlineWidth).toBe('2px');
    await act(async () => botao.blur());
    expect(getComputedStyle(botao).outlineWidth).not.toBe('2px');
    await desmontar();
  });

  it('diálogo: tem nome e Esc cancela', async () => {
    const aoCancelar = jest.fn();
    const desmontar = await montar(
      <DialogoDeConfirmacao
        visivel
        titulo="Título"
        texto="Texto"
        rotuloDeConfirmar="Apagar"
        rotuloDeCancelar="Cancelar"
        varianteDeConfirmar="apagar"
        aoConfirmar={() => {}}
        aoCancelar={aoCancelar}
      />,
    );
    const dialogo = document.querySelector('[role="dialog"]');
    expect(dialogo?.getAttribute('aria-label')).toBe('Título');
    await act(async () => {
      document.dispatchEvent(
        new KeyboardEvent('keyup', { key: 'Escape', bubbles: true }),
      );
    });
    expect(aoCancelar).toHaveBeenCalledTimes(1);
    await desmontar();
  });
});
