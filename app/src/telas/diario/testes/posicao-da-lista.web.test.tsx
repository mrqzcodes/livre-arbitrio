import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { FlatList, Pressable, Text } from 'react-native';
import { useVoltaAPosicao } from '../posicao-da-lista';
import { abrirJanela, alturaDaLinha, medir } from './janela-de-mentira';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// Segurar Tab numa lista de verdade está em app/e2e/lista-e-registro.spec.mjs.
const quantas = 200;
beforeAll(() => abrirJanela({ lista: 'lista', linha: 'button' }));

function Lista() {
  const { daLista } = useVoltaAPosicao({
    rota: null,
    pronto: true,
    quantosItens: quantas,
    alturaMinimaDaLinha: alturaDaLinha,
  });
  return (
    <FlatList
      {...daLista}
      testID="lista"
      data={Array.from({ length: quantas }, (_vazio, ordem) => `${ordem}`)}
      keyExtractor={(numero) => numero}
      renderItem={({ item: numero }) => (
        <Pressable role="button">
          <Text>{numero}</Text>
        </Pressable>
      )}
    />
  );
}

let recipiente: HTMLElement;
let raiz: Root;
beforeEach(() => {
  jest.useFakeTimers();
  recipiente = document.body.appendChild(document.createElement('div'));
  raiz = createRoot(recipiente);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  recipiente.remove();
  jest.useRealTimers();
});

const linhas = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role="button"]'));

it('o Tab sempre tem uma linha seguinte, até o fim, sem desenhar a lista toda', async () => {
  await act(async () => raiz.render(<Lista />));
  await medir();
  await medir();
  const ultima = () => linhas().at(-1)!;
  // Só o foco anda, sem rolagem nem tempo: é o pior caso de quem segura Tab.
  while (ultima().textContent !== `${quantas - 1}`) {
    const antes = Number(ultima().textContent);
    act(() => ultima().focus());
    expect(Number(ultima().textContent)).toBeGreaterThan(antes);
    expect(linhas().length).toBeLessThan(50);
  }
  // Na volta também há uma linha anterior.
  const indiceDaFocada = linhas().indexOf(
    document.activeElement as HTMLElement,
  );
  const numeroDaFocada = Number(document.activeElement!.textContent);
  expect(linhas()[indiceDaFocada - 1]!.textContent).toBe(
    `${numeroDaFocada - 1}`,
  );
});
