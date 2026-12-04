import { act, render, screen } from '@testing-library/react-native';
import {
  calcularBateriaPrincipal,
  type FonteDeRegistros,
} from '../../dados/bateria-principal';
import { diaLocalDe } from '../../dados/dia-local';
import type { RegistroCompleto } from '../../dados/repositorio';
import { FaixaLigada, faixaApareceNaRota } from '../faixa-ligada';
import { ProvedorDeTema, TemaFixo } from '../tema';

let mockCaminho = '/pilares';
jest.mock('expo-router', () => ({ usePathname: () => mockCaminho }));
jest.mock('../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

type Ouvinte = (r: RegistroCompleto[]) => void;

function registro(peso_final: number) {
  return {
    registro: { dia_local: diaLocalDe(new Date()), peso_final },
    pilares: [],
    emocoes: [],
  } as unknown as RegistroCompleto;
}

function fonteFalsa() {
  let ouvinte: Ouvinte = () => {};
  let falhar: (e: unknown) => void = () => {};
  const fonte: FonteDeRegistros = {
    observarRegistros: (o, f) => {
      ouvinte = o;
      falhar = f ?? (() => {});
      return () => {};
    },
  };
  return {
    fonte,
    emitir: (r: RegistroCompleto[]) => act(() => ouvinte(r)),
    falhar: () => act(() => falhar(new Error('texto do registro'))),
  };
}

function montar(fonte: FonteDeRegistros, tema: 'claro' | 'escuro' = 'claro') {
  return render(
    <ProvedorDeTema>
      <TemaFixo nome={tema}>
        <FaixaLigada fonte={fonte} />
      </TemaFixo>
    </ProvedorDeTema>,
  );
}

function esperado(registros: RegistroCompleto[]) {
  const valor = calcularBateriaPrincipal(registros, diaLocalDe(new Date()));
  if (valor === 'sem-valor') throw new Error('esperava valor');
  return valor;
}

const nomeLeve = (n: number) => ({ name: `Leve ${n}%` });

beforeEach(() => {
  mockCaminho = '/pilares';
});

describe('faixa ligada aos dados', () => {
  it('mostra os percentuais das regras da R-04 para os mesmos registros', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    const registros = [registro(100), registro(40), registro(20)];
    await emitir(registros);
    const { leve, pesado } = esperado(registros);
    expect(screen.getByRole('img', nomeLeve(leve))).toBeTruthy();
    expect(screen.getByRole('img', { name: `Pesado ${pesado}%` })).toBeTruthy();
  });

  it.each(['claro', 'escuro'] as const)(
    'atualiza quando a fonte emite de novo, no tema %s',
    async (tema) => {
      const { fonte, emitir } = fonteFalsa();
      await montar(fonte, tema);
      const antes = [registro(100)];
      const depois = [registro(100), registro(0), registro(0)];
      await emitir(antes);
      expect(
        screen.getByRole('img', nomeLeve(esperado(antes).leve)),
      ).toBeTruthy();
      await emitir(depois);
      expect(esperado(depois).leve).not.toBe(esperado(antes).leve);
      expect(
        screen.getByRole('img', nomeLeve(esperado(depois).leve)),
      ).toBeTruthy();
      expect(
        screen.queryByRole('img', nomeLeve(esperado(antes).leve)),
      ).toBeNull();
    },
  );

  it('sem registros mostra o estado sem valor', async () => {
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir([]);
    expect(screen.getByRole('img', { name: /^Leve/ })).toBeTruthy();
    expect(screen.getByRole('img', { name: /^Pesado/ })).toBeTruthy();
    expect(screen.queryByRole('img', { name: /%/ })).toBeNull();
  });

  it('carregando: nada aparece', async () => {
    const { fonte } = fonteFalsa();
    await montar(fonte);
    expect(screen.queryAllByRole('img')).toHaveLength(0);
  });

  it('falha: nada aparece e nada vai ao console', async () => {
    const espioes = (['log', 'warn', 'error', 'info', 'debug'] as const).map(
      (m) => jest.spyOn(console, m).mockImplementation(() => {}),
    );
    const { fonte, falhar } = fonteFalsa();
    await montar(fonte);
    await falhar();
    expect(screen.queryAllByRole('img')).toHaveLength(0);
    for (const e of espioes) expect(e).not.toHaveBeenCalled();
    espioes.forEach((e) => e.mockRestore());
  });

  it.each([
    ['/meu-diario', false],
    ['/meu-diario/calendario', false],
    ['/meu-diario/evolucao', false],
    ['/meu-diario/linha-do-tempo', false],
    ['/pilares', true],
    ['/escolhas-e-retornos', true],
    ['/leituras', true],
    ['/modo-vitrine', true],
    ['/privacidade-e-dados', true],
  ])('faixaApareceNaRota(%s) = %s', (caminho, aparece) => {
    expect(faixaApareceNaRota(caminho)).toBe(aparece);
  });

  it.each([
    ['/meu-diario', false],
    ['/meu-diario/calendario', false],
    ['/pilares', true],
    ['/leituras', true],
  ])('em %s a faixa aparece: %s', async (caminho, aparece) => {
    mockCaminho = caminho;
    const { fonte, emitir } = fonteFalsa();
    await montar(fonte);
    await emitir([registro(100)]);
    expect(screen.queryAllByRole('img').length > 0).toBe(aparece);
  });
});
