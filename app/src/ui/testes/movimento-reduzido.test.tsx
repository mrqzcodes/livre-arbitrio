import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Text } from 'react-native';
import { useMovimentoReduzido } from '../movimento';

function Leitura() {
  return <Text>{String(useMovimentoReduzido())}</Text>;
}

// No aparelho, a leitura de "reduzir movimento" é uma promessa.
it('a resposta que chega depois de a tela sair não vale', async () => {
  let responder!: (reduzido: boolean) => void;
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockReturnValueOnce(new Promise((pronto) => (responder = pronto)))
    .mockReturnValue(new Promise(() => {}));
  const primeira = await render(<Leitura />);
  await primeira.unmount();
  await act(async () => responder(true));
  await render(<Leitura />);
  expect(screen.getByText('false')).toBeOnTheScreen();
});
