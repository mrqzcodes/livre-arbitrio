import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SecaoDeMovimento } from '../catalogo/secao-de-movimento';
import { ProvedorDeTema } from '../tema';
import { duracao } from '../tokens';

// O movimento em si é conferido no navegador (e2e/movimento.prova.mjs). Aqui:
// a Reanimated roda no Jest, e o que fica na tela no começo e no fim.
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

async function montar() {
  await render(
    <ProvedorDeTema>
      <SecaoDeMovimento />
    </ProvedorDeTema>,
  );
}

const apertar = (nome: string) =>
  fireEvent.press(screen.getByRole('button', { name: nome }));

// Um quadro a mais que a duração: o último passo cai depois do fim.
const esperar = (tempo: number) =>
  act(async () => {
    jest.advanceTimersByTime(tempo + 50);
  });

it('a vista antiga fica montada só durante a troca, fora do leitor de tela', async () => {
  await montar();
  await apertar('Trocar vista de demonstração');
  expect(
    screen.getByTestId('movimento-vista-saindo', {
      includeHiddenElements: true,
    }),
  ).toHaveTextContent(/Lista/);
  expect(screen.queryByTestId('movimento-vista-saindo')).toBeNull();
  expect(screen.getByTestId('movimento-vista')).toHaveTextContent(/Calendário/);
  await esperar(duracao.vista);
  expect(
    screen.queryByTestId('movimento-vista-saindo', {
      includeHiddenElements: true,
    }),
  ).toBeNull();
});

it('o leitor de tela recebe o valor final na hora, e o número chega a ele', async () => {
  await montar();
  await apertar('Trocar valor de demonstração');
  expect(screen.getByLabelText('Leve 25% e Pesado 75%')).toBeTruthy();
  await esperar(duracao.valor);
  expect(
    screen.getByText('Leve 25% · Pesado 75%', { includeHiddenElements: true }),
  ).toBeTruthy();
});

it('a folha só sai da tela depois de descer', async () => {
  await montar();
  await apertar('Abrir folha de demonstração');
  await esperar(duracao.folhaAbre);
  expect(screen.getByTestId('movimento-folha')).toBeTruthy();
  await apertar('Fechar folha de demonstração');
  expect(screen.getByTestId('movimento-folha')).toBeTruthy();
  await esperar(duracao.folhaFecha);
  expect(screen.queryByTestId('movimento-folha')).toBeNull();
});
