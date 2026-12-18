import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import * as ReactNative from 'react-native';
import {
  chaveDaPreferencia,
  lerPreferencia,
  reiniciarPreferenciaEmMemoria,
} from '../preferencia-de-tema';
import { ProvedorDeTema, useTema } from '../tema';
import { TituloDaArea } from '../titulo-da-area';
import { cores } from '../tokens';

function criarArmazenamento(valorInicial?: string) {
  const dados = new Map<string, string>();
  if (valorInicial !== undefined) dados.set(chaveDaPreferencia, valorInicial);
  return {
    getItem: jest.fn((chave: string) => dados.get(chave) ?? null),
    setItem: jest.fn(
      (chave: string, valor: string) => void dados.set(chave, valor),
    ),
  };
}

function instalarArmazenamento(armazenamento: object) {
  Object.defineProperty(globalThis, 'localStorage', {
    value: armazenamento,
    configurable: true,
    writable: true,
  });
}

function simularAparelho(esquema: 'light' | 'dark') {
  jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(esquema);
}

let temaAtual: ReturnType<typeof useTema>;
// Cada nome renderizado, na ordem: pega um tema errado mostrado por um instante.
let nomes: string[] = [];
function Sonda() {
  temaAtual = useTema();
  nomes.push(temaAtual.nome);
  return <Text>{temaAtual.nome}</Text>;
}

beforeEach(() => {
  nomes = [];
});

afterEach(() => {
  jest.restoreAllMocks();
  reiniciarPreferenciaEmMemoria();
  Reflect.deleteProperty(globalThis, 'localStorage');
});

describe('tema', () => {
  it('sem preferência guardada, segue o aparelho (escuro)', async () => {
    instalarArmazenamento(criarArmazenamento());
    simularAparelho('dark');
    await render(
      <ProvedorDeTema>
        <Sonda />
      </ProvedorDeTema>,
    );
    expect(nomes).toEqual(['escuro']);
    expect(temaAtual.preferencia).toBe('automatico');
    expect(temaAtual.cores).toBe(cores.escuro);
  });

  it('sem preferência guardada, segue o aparelho (claro)', async () => {
    instalarArmazenamento(criarArmazenamento());
    simularAparelho('light');
    await render(
      <ProvedorDeTema>
        <Sonda />
      </ProvedorDeTema>,
    );
    expect(temaAtual.nome).toBe('claro');
  });

  it('a preferência guardada vence o aparelho, já no primeiro desenho', async () => {
    instalarArmazenamento(criarArmazenamento('claro'));
    simularAparelho('dark');
    await render(
      <ProvedorDeTema>
        <Sonda />
      </ProvedorDeTema>,
    );
    expect(nomes).toEqual(['claro']);
    expect(temaAtual.preferencia).toBe('claro');
  });

  it('Escuro guardado vence o aparelho claro, já no primeiro desenho', async () => {
    instalarArmazenamento(criarArmazenamento('escuro'));
    simularAparelho('light');
    await render(
      <ProvedorDeTema>
        <Sonda />
      </ProvedorDeTema>,
    );
    expect(nomes).toEqual(['escuro']);
  });

  it('definirPreferencia troca o tema e guarda no aparelho', async () => {
    const armazenamento = criarArmazenamento();
    instalarArmazenamento(armazenamento);
    simularAparelho('light');
    await render(
      <ProvedorDeTema>
        <Sonda />
      </ProvedorDeTema>,
    );
    await act(async () => temaAtual.definirPreferencia('escuro'));
    expect(temaAtual.nome).toBe('escuro');
    expect(armazenamento.setItem).toHaveBeenCalledWith(
      chaveDaPreferencia,
      'escuro',
    );
    await act(async () => temaAtual.definirPreferencia('automatico'));
    expect(temaAtual.nome).toBe('claro');
  });

  it('valor inválido guardado vale como Automático', async () => {
    instalarArmazenamento(criarArmazenamento('roxo'));
    expect(lerPreferencia()).toBe('automatico');
  });

  it('sem acesso ao localStorage, vale Automático e nada quebra', async () => {
    const quebrado = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('bloqueado');
      },
    };
    instalarArmazenamento(quebrado);
    simularAparelho('dark');
    await render(
      <ProvedorDeTema>
        <Sonda />
      </ProvedorDeTema>,
    );
    expect(temaAtual.preferencia).toBe('automatico');
    expect(temaAtual.nome).toBe('escuro');
    await act(async () => temaAtual.definirPreferencia('claro'));
    expect(temaAtual.nome).toBe('claro');
  });

  it('sem localStorage no ambiente, vale Automático', async () => {
    simularAparelho('light');
    expect(lerPreferencia()).toBe('automatico');
  });

  it('o título usa a cor de texto do tema, nos dois temas', async () => {
    instalarArmazenamento(criarArmazenamento());
    for (const [esquema, nome] of [
      ['light', 'claro'],
      ['dark', 'escuro'],
    ] as const) {
      simularAparelho(esquema);
      const { unmount } = await render(
        <ProvedorDeTema>
          <TituloDaArea titulo="Pilares" />
        </ProvedorDeTema>,
      );
      expect(screen.getByRole('heading', { name: 'Pilares' })).toHaveStyle({
        color: cores[nome].texto,
      });
      unmount();
    }
  });
});
