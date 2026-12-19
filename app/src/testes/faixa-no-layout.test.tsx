import { act } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter, screen } from 'expo-router/testing-library';

// VF-20: no celular a faixa das baterias e a área entram juntas, quando a
// primeira leitura do diário chega. Aqui roda o layout real das áreas; só o
// repositório é de mentira, para a leitura chegar, falhar ou nunca chegar.
const mockObservarRegistros = jest.fn();
jest.mock('../dados/repositorio-do-app', () => ({
  repositorioDoApp: {
    observarRegistros: (...argumentos: unknown[]) =>
      mockObservarRegistros(...argumentos),
  },
}));

const mockLargura = jest.fn<number, []>();
jest.mock('../ui/largura-da-janela', () => ({
  useLarguraDaJanela: () => mockLargura(),
}));

jest.setTimeout(300000);

const pastaDasRotas = './src/app';

type Ouvinte = (registros: never[]) => void;

// Leitura que o teste solta quando quiser: guarda quem assinou e emite "sem
// registros" a todos de uma vez.
let soltarALeitura: () => void = () => {};
function leituraQueOTesteSolta() {
  const ouvintes: Ouvinte[] = [];
  mockObservarRegistros.mockImplementation((ouvinte: Ouvinte) => {
    ouvintes.push(ouvinte);
    return () => {};
  });
  soltarALeitura = () => ouvintes.forEach((ouvinte) => ouvinte([]));
}

// Nunca emite: a leitura fica travada.
function leituraTravada() {
  mockObservarRegistros.mockImplementation(() => () => {});
}

// A primeira assinatura (a do layout) recebe "sem registros" depois do
// primeiro desenho; as seguintes nunca emitem, então o que a segunda área
// mostra vem do que o layout já tinha.
function leituraSoNaPrimeiraAssinatura() {
  let assinaturas = 0;
  mockObservarRegistros.mockImplementation((ouvinte: Ouvinte) => {
    assinaturas += 1;
    if (assinaturas > 1) return () => {};
    let ativo = true;
    void Promise.resolve().then(() => ativo && ouvinte([]));
    return () => {
      ativo = false;
    };
  });
}

function leituraQueFalha() {
  mockObservarRegistros.mockImplementation(
    (_ouvinte: Ouvinte, aoFalhar?: (erro: unknown) => void) => {
      let ativo = true;
      void Promise.resolve().then(
        () =>
          ativo && aoFalhar?.(new Error('falha simulada na leitura do diário')),
      );
      return () => {
        ativo = false;
      };
    },
  );
}

const titulo = (nome: string) => screen.queryByRole('heading', { name: nome });
const faixa = () => screen.queryByRole('img', { name: /^Leve/ });

beforeEach(() => {
  mockObservarRegistros.mockReset();
});

describe('layout das áreas, celular', () => {
  beforeEach(() => mockLargura.mockReturnValue(320));

  it('a área e a faixa aparecem juntas, só com a primeira leitura', async () => {
    leituraQueOTesteSolta();
    await renderRouter(pastaDasRotas, { initialUrl: '/privacidade-e-dados' });
    expect(titulo('Privacidade e dados')).toBeNull();
    expect(faixa()).toBeNull();
    await act(async () => soltarALeitura());
    expect(titulo('Privacidade e dados')).not.toBeNull();
    expect(faixa()).not.toBeNull();
  });

  it('com a leitura falha, a área aparece sem a faixa', async () => {
    leituraQueFalha();
    await renderRouter(pastaDasRotas, { initialUrl: '/privacidade-e-dados' });
    expect(
      await screen.findByRole('heading', { name: 'Privacidade e dados' }),
    ).toBeTruthy();
    expect(faixa()).toBeNull();
  });

  it('Meu diário não espera a faixa: a área aparece com a leitura travada', async () => {
    leituraTravada();
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    expect(titulo('Meu diário')).not.toBeNull();
    expect(faixa()).toBeNull();
  });

  it('ao trocar de área a segunda já abre com a faixa', async () => {
    leituraSoNaPrimeiraAssinatura();
    await renderRouter(pastaDasRotas, { initialUrl: '/privacidade-e-dados' });
    expect(
      await screen.findByRole('heading', { name: 'Privacidade e dados' }),
    ).toBeTruthy();
    await act(async () => router.push('/pilares'));
    expect(titulo('Pilares')).not.toBeNull();
    expect(faixa()).not.toBeNull();
  });

  // VF-22: a rota escolhida durante a leitura não se perde.
  it.each([
    ['/meu-diario', '/novo-registro', 'Novo registro'],
    ['/privacidade-e-dados', '/leituras', 'Leituras'],
  ])(
    'de %s para %s com a leitura travada: solta, abre o destino com a faixa',
    async (origem, destino, nome) => {
      leituraQueOTesteSolta();
      await renderRouter(pastaDasRotas, { initialUrl: origem });
      await act(async () => router.push(destino));
      expect(titulo(nome)).toBeNull();
      expect(faixa()).toBeNull();
      await act(async () => soltarALeitura());
      expect(screen).toHavePathname(destino);
      expect(titulo(nome)).not.toBeNull();
      expect(faixa()).not.toBeNull();
    },
  );
});

describe('layout das áreas, computador', () => {
  it('a área aparece com a leitura travada, sem esperar pelo layout', async () => {
    mockLargura.mockReturnValue(1200);
    leituraTravada();
    await renderRouter(pastaDasRotas, { initialUrl: '/privacidade-e-dados' });
    expect(
      await screen.findByRole('heading', { name: 'Privacidade e dados' }),
    ).toBeTruthy();
  });

  it('Pilares: com a leitura travada não há tela nem faixa; solta, aparecem juntas', async () => {
    mockLargura.mockReturnValue(1200);
    leituraQueOTesteSolta();
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    expect(titulo('Pilares')).toBeNull();
    expect(faixa()).toBeNull();
    await act(async () => soltarALeitura());
    expect(titulo('Pilares')).not.toBeNull();
    expect(faixa()).not.toBeNull();
  });

  it('Pilares: com a leitura que falha, a tela aparece sem a faixa', async () => {
    mockLargura.mockReturnValue(1200);
    leituraQueFalha();
    await renderRouter(pastaDasRotas, { initialUrl: '/pilares' });
    expect(
      await screen.findByRole('heading', { name: 'Pilares' }),
    ).toBeTruthy();
    expect(faixa()).toBeNull();
  });
});
