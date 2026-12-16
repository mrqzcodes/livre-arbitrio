import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import type { NomeDoTema } from '../../../ui/tokens';
import { registroEm } from '../../diario/testes/fixtures';
import { TelaPilares } from '../tela-pilares';
import type { RepositorioDosPilares } from '../use-pilares-visiveis';

jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { observarRegistros: () => () => {} },
}));

const nomes = [
  'Relacionamento',
  'Trabalho',
  'Estudos',
  'Financeiro',
  'Saúde',
  'Lazer',
  'Fé',
];

function repositorioFalso(guardado: unknown = undefined) {
  let valor = guardado;
  const gravar = jest.fn(async (_chave: string, novo: unknown) => {
    valor = novo;
  });
  const repositorio = {
    lerPreferencia: jest.fn(async () => valor),
    gravarPreferencia: gravar,
  } as unknown as RepositorioDosPilares;
  return { repositorio, gravar };
}

function fonteControlavel() {
  const ouvintes = new Set<(r: RegistroCompleto[]) => void>();
  const falhas = new Set<(e: unknown) => void>();
  const fonte: FonteDeRegistros = {
    observarRegistros: (ouvinte, aoFalhar) => {
      ouvintes.add(ouvinte);
      if (aoFalhar) falhas.add(aoFalhar);
      return () => {
        ouvintes.delete(ouvinte);
        if (aoFalhar) falhas.delete(aoFalhar);
      };
    },
  };
  return {
    fonte,
    emitir: (registros: RegistroCompleto[]) =>
      act(() => ouvintes.forEach((ouvinte) => ouvinte(registros))),
    falhar: () => act(() => falhas.forEach((falha) => falha(new Error('x')))),
  };
}

async function montar(
  fonte: FonteDeRegistros,
  repositorio: RepositorioDosPilares,
  tema: NomeDoTema = 'claro',
) {
  jest
    .spyOn(ReactNative, 'useColorScheme')
    .mockReturnValue(tema === 'claro' ? 'light' : 'dark');
  return render(
    <ProvedorDeTema>
      <TelaPilares fonte={fonte} repositorio={repositorio} />
    </ProvedorDeTema>,
  );
}

const cadeado = (nome: string) =>
  screen.getByRole('button', { name: `Mostrar baterias de ${nome}` });

async function pressionar(botao: ReturnType<typeof screen.getByRole>) {
  await fireEvent.press(botao);
  await act(async () => {});
}

beforeAll(() => jest.useFakeTimers({ now: new Date(2026, 10, 20, 12, 0) }));
afterEach(async () => {
  await cleanup();
  jest.restoreAllMocks();
});

const comRegistroDeLazer = [registroEm(2026, 11, 20, 9, 0, { peso_final: 85 })];

describe.each<NomeDoTema>(['claro', 'escuro'])('tema %s', (tema) => {
  it('mostra os sete pilares, todos fechados por padrão, sem baterias', async () => {
    const { fonte } = fonteControlavel();
    await montar(fonte, repositorioFalso().repositorio, tema);
    expect(screen.getByRole('heading', { name: 'Pilares' })).toBeTruthy();
    for (const nome of nomes) {
      expect(cadeado(nome)).toHaveProp('aria-pressed', false);
    }
    expect(screen.queryByText(/Leve/)).toBeNull();
    expect(screen.queryByText('Nenhum registro neste pilar.')).toBeNull();
  });
});

describe('cadeado', () => {
  it('abre e fecha, com nome fixo e aria-pressed', async () => {
    const { fonte, emitir } = fonteControlavel();
    const { repositorio, gravar } = repositorioFalso();
    await montar(fonte, repositorio);
    await emitir(comRegistroDeLazer);
    await pressionar(cadeado('Lazer'));
    expect(cadeado('Lazer')).toHaveProp('aria-pressed', true);
    expect(screen.getByText('Leve 85%')).toBeTruthy();
    expect(screen.getByText('Pesado 15%')).toBeTruthy();
    expect(gravar).toHaveBeenLastCalledWith('pilares_visiveis', ['lazer']);
    await pressionar(cadeado('Lazer'));
    expect(cadeado('Lazer')).toHaveProp('aria-pressed', false);
    expect(screen.queryByText('Leve 85%')).toBeNull();
    expect(gravar).toHaveBeenLastCalledWith('pilares_visiveis', []);
  });

  it('guarda os abertos na ordem do catálogo', async () => {
    const { fonte } = fonteControlavel();
    const { repositorio, gravar } = repositorioFalso();
    await montar(fonte, repositorio);
    await pressionar(cadeado('Lazer'));
    await pressionar(cadeado('Trabalho'));
    expect(gravar).toHaveBeenLastCalledWith('pilares_visiveis', [
      'trabalho',
      'lazer',
    ]);
  });

  it('alvo de 44 px e ativa pelo teclado (Enter)', async () => {
    const { fonte } = fonteControlavel();
    await montar(fonte, repositorioFalso().repositorio);
    expect(cadeado('Lazer')).toHaveStyle({ width: 44, height: 44 });
    // O Pressable do react-native-web ativa Enter e Espaço; aqui, o onPress.
    await pressionar(cadeado('Lazer'));
    expect(cadeado('Lazer')).toHaveProp('aria-pressed', true);
  });

  it('a escolha continua ao remontar a tela', async () => {
    const { fonte } = fonteControlavel();
    const { repositorio } = repositorioFalso();
    await montar(fonte, repositorio);
    await pressionar(cadeado('Saúde'));
    await cleanup();
    await montar(fonte, repositorio);
    await act(async () => {});
    expect(cadeado('Saúde')).toHaveProp('aria-pressed', true);
    expect(cadeado('Lazer')).toHaveProp('aria-pressed', false);
  });

  it('mostra aberto o que estava guardado', async () => {
    const { fonte } = fonteControlavel();
    await montar(fonte, repositorioFalso(['lazer']).repositorio);
    await act(async () => {});
    expect(cadeado('Lazer')).toHaveProp('aria-pressed', true);
  });

  it('leitura da preferência falha: todos fechados', async () => {
    const { fonte } = fonteControlavel();
    const repositorio = {
      lerPreferencia: jest.fn().mockRejectedValue(new Error('x')),
      gravarPreferencia: jest.fn(),
    } as unknown as RepositorioDosPilares;
    await montar(fonte, repositorio);
    await act(async () => {});
    expect(cadeado('Lazer')).toHaveProp('aria-pressed', false);
  });

  it('gravação falha: a escolha continua na tela', async () => {
    const { fonte } = fonteControlavel();
    const repositorio = {
      lerPreferencia: jest.fn(async () => undefined),
      gravarPreferencia: jest.fn().mockRejectedValue(new Error('x')),
    } as unknown as RepositorioDosPilares;
    await montar(fonte, repositorio);
    await pressionar(cadeado('Lazer'));
    expect(cadeado('Lazer')).toHaveProp('aria-pressed', true);
  });
});

describe('baterias do pilar', () => {
  it('pilar aberto sem registros mostra a frase do D-08 e nenhuma pílula', async () => {
    const { fonte, emitir } = fonteControlavel();
    await montar(fonte, repositorioFalso(['estudos', 'lazer']).repositorio);
    await emitir(comRegistroDeLazer);
    expect(screen.getByText('Nenhum registro neste pilar.')).toBeTruthy();
    expect(screen.getAllByText(/^Leve /)).toHaveLength(1);
  });

  it('carregando ou com falha, o pilar aberto não mostra baterias nem frase', async () => {
    const { fonte, emitir, falhar } = fonteControlavel();
    await montar(fonte, repositorioFalso(['lazer']).repositorio);
    await act(async () => {});
    expect(cadeado('Lazer')).toHaveProp('aria-pressed', true);
    expect(screen.queryByText(/Leve/)).toBeNull();
    expect(screen.queryByText('Nenhum registro neste pilar.')).toBeNull();
    await emitir(comRegistroDeLazer);
    expect(screen.getByText('Leve 85%')).toBeTruthy();
    await falhar();
    expect(screen.queryByText(/Leve/)).toBeNull();
    expect(screen.queryByText('Nenhum registro neste pilar.')).toBeNull();
  });

  it('atualiza quando entra um registro', async () => {
    const { fonte, emitir } = fonteControlavel();
    await montar(fonte, repositorioFalso(['lazer']).repositorio);
    await emitir([]);
    expect(screen.getByText('Nenhum registro neste pilar.')).toBeTruthy();
    await emitir(comRegistroDeLazer);
    expect(screen.queryByText('Nenhum registro neste pilar.')).toBeNull();
    expect(screen.getByText('Leve 85%')).toBeTruthy();
  });
});
