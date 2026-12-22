import { act } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter, screen } from 'expo-router/testing-library';

// VF-20 previa a faixa das baterias no celular, entrando junto com a área.
// Desde o redesenho (18/12/2026) nenhuma área do celular tem a faixa: a área
// não espera a leitura do diário. Aqui roda o layout real das áreas; só o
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

  it('a área aparece com a leitura travada, sem a faixa', async () => {
    leituraTravada();
    await renderRouter(pastaDasRotas, { initialUrl: '/privacidade-e-dados' });
    expect(titulo('Privacidade e dados')).not.toBeNull();
    expect(faixa()).toBeNull();
  });

  it('a leitura chega e a faixa continua fora', async () => {
    leituraQueOTesteSolta();
    await renderRouter(pastaDasRotas, { initialUrl: '/escolhas-e-retornos' });
    await act(async () => soltarALeitura());
    expect(titulo('Escolhas e retornos')).not.toBeNull();
    expect(faixa()).toBeNull();
  });

  it('com a leitura falha, a área aparece sem a faixa', async () => {
    leituraQueFalha();
    await renderRouter(pastaDasRotas, { initialUrl: '/privacidade-e-dados' });
    expect(
      await screen.findByRole('heading', { name: 'Privacidade e dados' }),
    ).toBeTruthy();
    expect(faixa()).toBeNull();
  });

  it('Meu diário não espera a leitura: a área aparece com ela travada', async () => {
    leituraTravada();
    await renderRouter(pastaDasRotas, { initialUrl: '/meu-diario' });
    expect(titulo('Meu diário')).not.toBeNull();
    expect(faixa()).toBeNull();
  });

  // VF-22: a rota escolhida com a leitura em curso não se perde.
  it.each([
    ['/meu-diario', '/novo-registro', 'Novo registro'],
    ['/privacidade-e-dados', '/leituras', 'Leituras'],
    ['/meu-diario', '/evolucao', 'Evolução'],
  ])(
    'de %s para %s com a leitura travada: o destino abre na hora',
    async (origem, destino, nome) => {
      leituraTravada();
      await renderRouter(pastaDasRotas, { initialUrl: origem });
      await act(async () => router.push(destino));
      expect(screen).toHavePathname(destino);
      expect(titulo(nome)).not.toBeNull();
      expect(faixa()).toBeNull();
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
