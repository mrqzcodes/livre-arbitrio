import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { RegistroCompleto } from '../../../dados/repositorio';
import { ProvedorDeTema } from '../../../ui/tema';
import { esquecerAbertura } from '../abertura';
import { TelaDoDiario } from '../tela-do-diario';
import {
  avisarRegistroApagado,
  avisarRegistroGuardado,
  esquecerAVolta,
} from '../volta-ao-diario';
import { registroEm } from './fixtures';

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// Duração, curva e distância são conferidas no navegador, em
// app/e2e/volta-ao-diario.spec.mjs. Aqui, o que está na tela no começo e no fim.
let mockReduzido = false;
jest.mock('../../../ui/movimento', () => ({
  ...jest.requireActual('../../../ui/movimento'),
  useMovimentoReduzido: () => mockReduzido,
}));
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: () => {}, navigate: () => {} }),
  Link: ({ children }: { children: unknown }) => children,
}));
jest.mock('../../../dados/repositorio-do-app', () => ({
  repositorioDoApp: { listarMarcas: async () => [] },
}));

const HOJE = new Date(2026, 10, 20, 12, 0);
// A média das baterias: 80 sozinho; com o pesado, 40.
const leve = registroEm(2026, 11, 20, 8, 0, { id: 'leve', peso_final: 80 });
const pesado = registroEm(2026, 11, 20, 9, 0, { id: 'pesado', peso_final: 0 });
const igual = registroEm(2026, 11, 20, 9, 0, { id: 'igual', peso_final: 80 });
const deOntem = registroEm(2026, 11, 19, 9, 0, { id: 'ontem', peso_final: 80 });

let recipiente: HTMLElement;
let raiz: Root;
let gravados: RegistroCompleto[];
let ouvintes: Set<(lidos: RegistroCompleto[]) => void>;
const fonte = {
  observarRegistros: (ouvinte: (lidos: RegistroCompleto[]) => void) => {
    ouvintes.add(ouvinte);
    ouvinte(gravados);
    return () => ouvintes.delete(ouvinte);
  },
};
const gravar = (...registros: RegistroCompleto[]) =>
  act(async () => {
    gravados = registros;
    ouvintes.forEach((ouvinte) => ouvinte(registros));
  });

beforeEach(() => {
  mockReduzido = false;
  esquecerAbertura();
  esquecerAVolta();
  gravados = [];
  ouvintes = new Set();
  recipiente = document.body.appendChild(document.createElement('div'));
  raiz = createRoot(recipiente);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  recipiente.remove();
});

type Tela = {
  vista?: 'lista' | 'calendario';
  coberto?: boolean;
};
const montar = ({ vista = 'lista', coberto }: Tela = {}) =>
  act(async () =>
    raiz.render(
      <ProvedorDeTema>
        <TelaDoDiario
          vista={vista}
          origem="/meu-diario"
          fonte={fonte}
          hoje={HOJE}
          coberto={coberto}
        />
      </ProvedorDeTema>,
    ),
  );
const sair = async () => {
  await act(async () => raiz.unmount());
  raiz = createRoot(recipiente);
};
const todos = (id: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`));
const medidas = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>(
      '[data-testid="baterias-do-topo"] [role="img"]',
    ),
  );
const lidas = () =>
  medidas().map((medida) => medida.getAttribute('aria-label'));
const vistas = () =>
  medidas().map((medida) => medida.textContent?.replace(/Leve|Pesado/, ''));
const noTitulo = () => todos('baterias-no-titulo')[0]?.textContent;
// Espera o resultado, não um tempo fixo: a máquina de teste pode estar lenta.
const esperarAte = async (pronto: () => boolean) => {
  for (let vez = 0; vez < 300 && !pronto(); vez++)
    await act(async () => {
      await new Promise((seguir) => setTimeout(seguir, 20));
    });
  expect(pronto()).toBe(true);
};
const assentar = (...percentuais: string[]) =>
  esperarAte(() => vistas().join() === percentuais.join());

// O diário já aberto e assentado, com esses registros.
async function abrir(...registros: RegistroCompleto[]) {
  gravados = registros;
  await montar();
  if (registros.length > 0) await assentar('80%', '20%');
}
const conferirParado = (...percentuais: string[]) => {
  expect(vistas()).toEqual(percentuais);
  expect(todos('registro-que-chega')).toHaveLength(0);
  expect(todos('marca-do-novo')).toHaveLength(0);
};

// A folha na frente e o mesmo diário atrás (voltar do navegador), ou o diário
// montado de novo ("Voltar ao diário", e ao vir de outra área).
const voltas = {
  'o mesmo diário': {
    ir: () => montar({ coberto: true }),
    voltar: () => montar(),
  },
  'outro diário': { ir: sair, voltar: () => montar() },
};

describe.each(Object.entries(voltas))(
  'ao guardar um registro, com %s',
  (_nome, { ir, voltar }) => {
    it('abre espaço para ele, marcado, e as baterias saem do valor antigo', async () => {
      await abrir(leve);
      await ir();
      await gravar(pesado, leve);
      avisarRegistroGuardado('pesado');
      await voltar();
      expect(vistas()).toEqual(['80%', '20%']);
      expect(noTitulo()).toBe('80%20%');
      // O leitor de tela só recebe o fim.
      expect(lidas()).toEqual(['Leve 40%', 'Pesado 60%']);
      const [espaco, ...outros] = todos('registro-que-chega');
      expect(outros).toEqual([]);
      expect(espaco!.textContent).toContain('Texto pesado');
      expect(Number(espaco!.style.opacity)).toBeLessThan(1);
      // O título do dia já estava na lista: não chega de novo.
      expect(espaco!.textContent).not.toContain('Hoje');
      const [marca] = todos('marca-do-novo');
      expect(marca!.getAttribute('aria-hidden')).toBe('true');
      expect(marca!.style.opacity).toBe('1');

      const passos = new Set<string>();
      await esperarAte(() => {
        passos.add(vistas()[0]!);
        expect(lidas()).toEqual(['Leve 40%', 'Pesado 60%']);
        return vistas().join() === '40%,60%';
      });
      expect(passos.size).toBeGreaterThan(2);
      await esperarAte(() => marca!.style.opacity === '0');
      expect(noTitulo()).toBe('40%60%');
      expect(espaco!.style.opacity).toBe('1');
      expect(espaco!.style.overflow).not.toBe('hidden');
      expect(document.querySelector('[aria-live]')).toBeNull();

      // Na próxima volta, sem nada novo, tudo já está no lugar.
      await sair();
      await montar();
      conferirParado('40%', '60%');
    });

    it('o primeiro de todos: do traço ao valor, com o título do dia', async () => {
      await abrir();
      expect(vistas()).toEqual(['—', '—']);
      await ir();
      await gravar(leve);
      avisarRegistroGuardado('leve');
      await voltar();
      expect(vistas()).toEqual(['—', '—']);
      expect(lidas()).toEqual(['Leve 80%', 'Pesado 20%']);
      expect(todos('registro-que-chega')[0]!.textContent).toContain('Hoje');
      await assentar('80%', '20%');
    });

    it('vários em seguida chegam juntos; com o nível igual, nada conta', async () => {
      await abrir(leve);
      await ir();
      await gravar(igual, leve);
      avisarRegistroGuardado('igual');
      await gravar(igual, leve, deOntem);
      avisarRegistroGuardado('ontem');
      await voltar();
      expect(vistas()).toEqual(['80%', '20%']);
      const chegaram = todos('registro-que-chega');
      expect(chegaram).toHaveLength(2);
      // Fora do topo também, com o título do dia que ele estreia.
      expect(chegaram[1]!.textContent).toMatch(/^Ontem.*Texto ontem/);
      const passos = new Set<string>();
      await esperarAte(() => {
        passos.add(vistas()[0]!);
        return todos('marca-do-novo').every(
          (marca) => marca.style.opacity === '0',
        );
      });
      expect([...passos]).toEqual(['80%']);
    });

    it('com "reduzir movimento", o estado final aparece na hora, sem marca', async () => {
      mockReduzido = true;
      await abrir(leve);
      await ir();
      await gravar(pesado, leve);
      avisarRegistroGuardado('pesado');
      await voltar();
      conferirParado('40%', '60%');
      expect(noTitulo()).toBe('40%60%');
      expect(todos('enchimento')).toHaveLength(0);
    });

    it('sem guardar nada, a volta não move nada', async () => {
      await abrir(leve);
      await ir();
      await voltar();
      conferirParado('80%', '20%');
    });
  },
);

describe('ao apagar', () => {
  it('as baterias assentam, sem espera nem marca', async () => {
    await abrir(leve);
    await sair();
    await gravar(pesado, leve);
    avisarRegistroGuardado('pesado');
    await montar();
    await assentar('40%', '60%');
    await sair();
    await gravar(leve);
    avisarRegistroApagado(['pesado']);
    await montar();
    // Já saiu do valor antigo, ou está para sair.
    expect(Number.parseInt(vistas()[0]!, 10)).toBeLessThan(60);
    expect(todos('registro-que-chega')).toHaveLength(0);
    expect(todos('marca-do-novo')).toHaveLength(0);
    expect(lidas()).toEqual(['Leve 80%', 'Pesado 20%']);
    await assentar('80%', '20%');
  });

  it('o último: o traço na hora, e o líquido escorre', async () => {
    await abrir(leve);
    await sair();
    await gravar();
    avisarRegistroApagado(['leve']);
    await montar();
    expect(vistas()).toEqual(['—', '—']);
    expect(lidas()).toEqual(['Leve: sem registros', 'Pesado: sem registros']);
    const [doLeve] = todos('enchimento');
    expect(doLeve!.style.opacity).toBe('1');
    await esperarAte(() => doLeve!.style.opacity === '0');
    expect(vistas()).toEqual(['—', '—']);
  });

  it('com "reduzir movimento", o valor novo aparece na hora', async () => {
    mockReduzido = true;
    await abrir(leve);
    await sair();
    await gravar();
    avisarRegistroApagado(['leve']);
    await montar();
    conferirParado('—', '—');
  });
});

describe('sem valor antigo para comparar', () => {
  it('guardado antes de o diário aparecer: vale a abertura, do zero', async () => {
    await gravar(leve);
    avisarRegistroGuardado('leve');
    await montar();
    expect(Number.parseInt(vistas()[0]!, 10)).toBeLessThan(40);
    await assentar('80%', '20%');
  });

  it('o que veio de uma importação não anima', async () => {
    await abrir(leve);
    await sair();
    await gravar(pesado, leve);
    await montar();
    conferirParado('40%', '60%');
  });
});

it('sair no meio da contagem não a repete depois', async () => {
  await abrir(leve);
  await sair();
  await gravar(pesado, leve);
  avisarRegistroGuardado('pesado');
  await montar();
  expect(vistas()).toEqual(['80%', '20%']);
  await sair();
  await montar();
  conferirParado('40%', '60%');
});

it('no Calendário só as baterias assentam', async () => {
  await abrir(leve);
  await sair();
  await gravar(pesado, leve);
  avisarRegistroGuardado('pesado');
  await montar({ vista: 'calendario' });
  expect(vistas()).toEqual(['80%', '20%']);
  await assentar('40%', '60%');
});

it('atrás da folha o diário fica como a pessoa o deixou', async () => {
  await abrir(leve);
  await montar({ coberto: true });
  await gravar(pesado, leve);
  avisarRegistroGuardado('pesado');
  expect(lidas()).toEqual(['Leve 80%', 'Pesado 20%']);
  expect(document.querySelectorAll('[role="link"]')).toHaveLength(1);
});
