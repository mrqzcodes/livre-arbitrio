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

  it('o cadeado tem alvo de 44 px e responde ao acionamento', async () => {
    const { fonte } = fonteControlavel();
    await montar(fonte, repositorioFalso().repositorio);
    expect(cadeado('Lazer')).toHaveStyle({ width: 44, height: 44 });
    // O teclado (Enter e Espaço) é provado no teste web.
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

function repositorioComLeituraControlada() {
  let concluirLeitura!: (valor: unknown) => void;
  let falharLeitura!: () => void;
  const gravar = jest.fn(async () => {});
  const repositorio = {
    lerPreferencia: jest.fn(
      () =>
        new Promise((resolver, rejeitar) => {
          concluirLeitura = resolver;
          falharLeitura = () => rejeitar(new Error('x'));
        }),
    ),
    gravarPreferencia: gravar,
  } as unknown as RepositorioDosPilares;
  return {
    repositorio,
    gravar,
    concluir: (valor: unknown) => act(async () => concluirLeitura(valor)),
    falhar: () => act(async () => falharLeitura()),
  };
}

describe('toque antes de a leitura terminar', () => {
  it('vale na hora e a gravação mantém os pilares guardados', async () => {
    const { fonte } = fonteControlavel();
    const leitura = repositorioComLeituraControlada();
    await montar(fonte, leitura.repositorio);
    await pressionar(cadeado('Trabalho'));
    expect(cadeado('Trabalho')).toHaveProp('aria-pressed', true);
    expect(leitura.gravar).not.toHaveBeenCalled();
    await leitura.concluir(['estudos', 'lazer']);
    expect(cadeado('Estudos')).toHaveProp('aria-pressed', true);
    expect(cadeado('Lazer')).toHaveProp('aria-pressed', true);
    expect(cadeado('Trabalho')).toHaveProp('aria-pressed', true);
    expect(leitura.gravar).toHaveBeenCalledTimes(1);
    expect(leitura.gravar).toHaveBeenLastCalledWith('pilares_visiveis', [
      'trabalho',
      'estudos',
      'lazer',
    ]);
  });

  it('dois toques no mesmo pilar se anulam e nada guardado se perde', async () => {
    const { fonte } = fonteControlavel();
    const leitura = repositorioComLeituraControlada();
    await montar(fonte, leitura.repositorio);
    await pressionar(cadeado('Lazer'));
    await pressionar(cadeado('Lazer'));
    await leitura.concluir(['estudos', 'lazer']);
    expect(cadeado('Lazer')).toHaveProp('aria-pressed', true);
    expect(cadeado('Estudos')).toHaveProp('aria-pressed', true);
    expect(leitura.gravar).toHaveBeenLastCalledWith('pilares_visiveis', [
      'estudos',
      'lazer',
    ]);
  });

  it('leitura que falha depois do toque: parte de tudo fechado e o toque vale', async () => {
    const { fonte } = fonteControlavel();
    const leitura = repositorioComLeituraControlada();
    await montar(fonte, leitura.repositorio);
    await pressionar(cadeado('Saúde'));
    await leitura.falhar();
    expect(cadeado('Saúde')).toHaveProp('aria-pressed', true);
    expect(cadeado('Lazer')).toHaveProp('aria-pressed', false);
    expect(leitura.gravar).toHaveBeenLastCalledWith('pilares_visiveis', [
      'saude',
    ]);
  });
});

describe('valor lido inválido', () => {
  it.each([
    ['texto', 'lazer'],
    ['objeto', { lazer: true }],
    ['nulo', null],
  ])('ignora valor %s: tudo fechado', async (_descricao, valor) => {
    const { fonte } = fonteControlavel();
    await montar(fonte, repositorioFalso(valor).repositorio);
    await act(async () => {});
    for (const nome of nomes)
      expect(cadeado(nome)).toHaveProp('aria-pressed', false);
  });

  it('ignora pilar desconhecido e mantém os do catálogo', async () => {
    const { fonte } = fonteControlavel();
    const { repositorio, gravar } = repositorioFalso(['inexistente', 'lazer']);
    await montar(fonte, repositorio);
    await act(async () => {});
    expect(cadeado('Lazer')).toHaveProp('aria-pressed', true);
    await pressionar(cadeado('Trabalho'));
    expect(gravar).toHaveBeenLastCalledWith('pilares_visiveis', [
      'trabalho',
      'lazer',
    ]);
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

describe.each<NomeDoTema>(['claro', 'escuro'])(
  'pilar aberto sem registros, tema %s (D-08)',
  (tema) => {
    it('cadeado aberto, frase aprovada e nenhuma pílula no pilar vazio', async () => {
      const { fonte, emitir } = fonteControlavel();
      await montar(
        fonte,
        repositorioFalso(['estudos', 'lazer']).repositorio,
        tema,
      );
      await emitir(comRegistroDeLazer);
      expect(cadeado('Estudos')).toHaveProp('aria-pressed', true);
      expect(screen.getByText('Nenhum registro neste pilar.')).toBeTruthy();
      expect(screen.getAllByText(/^Pesado /)).toHaveLength(1);
    });
  },
);
