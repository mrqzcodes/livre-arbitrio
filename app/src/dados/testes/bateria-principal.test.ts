import 'fake-indexeddb/auto';
import { CATALOGO } from '../../../../pacotes/dominio/src/catalogo';
import {
  bateriaPrincipal,
  percentuaisExibidos,
} from '../../../../pacotes/dominio/src/baterias';
import {
  observarBateriaPrincipal,
  SEM_VALOR,
  type BateriaPrincipal,
} from '../bateria-principal';
import type { NovoRegistro } from '../repositorio';
import { RepositorioDexie } from '../repositorio-dexie';

async function waitFor(verifica: () => void): Promise<void> {
  const limite = Date.now() + 2000;
  for (;;) {
    try {
      verifica();
      return;
    } catch (erro) {
      if (Date.now() > limite) throw erro;
      await new Promise((r) => setTimeout(r, 10));
    }
  }
}

const pilar = CATALOGO.pilares[0]!;
const leve = CATALOGO.emocoes.find((e) => e.grupo === 'leve')!.codigo;
const pesada = CATALOGO.emocoes.find((e) => e.grupo === 'pesada')!.codigo;

const novo = (emocao: string): NovoRegistro => ({
  tipo: 'vivencia',
  texto: 'texto ficticio',
  pilares: [{ pilar: pilar.codigo, parte: pilar.partes[0]!.codigo }],
  emocoes: [{ emocao, intensidade: 'alta' }],
});

let relogio = new Date(2026, 0, 31, 12);
let repo: RepositorioDexie;
let n = 0;
beforeEach(() => {
  relogio = new Date(2026, 0, 31, 12);
  repo = new RepositorioDexie(`bateria-${n++}`, () => relogio);
});
const cancelamentos: Array<() => void> = [];
afterEach(() => {
  cancelamentos.splice(0).forEach((c) => c());
  repo.fechar();
});

const agora = () => relogio;

function observar() {
  const valores: BateriaPrincipal[] = [];
  const parar = observarBateriaPrincipal(repo, (v) => valores.push(v), agora);
  cancelamentos.push(parar);
  return { valores, parar };
}

describe('observarBateriaPrincipal', () => {
  it('sem registros devolve sem-valor, distinto de 0%', async () => {
    const { valores } = observar();
    await waitFor(() => expect(valores.length).toBeGreaterThan(0));
    expect(valores.every((v) => v === SEM_VALOR)).toBe(true);
    expect(valores.at(-1)).not.toEqual({ leve: 0, pesado: 100 });
  });

  it('mesmos percentuais das regras da R-04', async () => {
    await repo.guardarRegistro(novo(leve));
    relogio = new Date(2026, 0, 31, 13);
    await repo.guardarRegistro(novo(pesada));
    const registros = await repo.listarRegistros();
    const esperado = percentuaisExibidos(
      bateriaPrincipal(
        registros.map(({ registro: r }) => ({
          dia_local: r.dia_local,
          peso_final: r.peso_final!,
          pilares: [],
        })),
        '2026-01-31',
      ),
    );
    const { valores } = observar();
    await waitFor(() => expect(valores.length).toBeGreaterThan(0));
    expect(esperado).not.toBeNull();
    expect(valores.at(-1)).toEqual(esperado);
    const v = valores.at(-1) as { leve: number; pesado: number };
    expect(v.leve + v.pesado).toBe(100);
  });

  it('atualiza ao guardar e ao apagar', async () => {
    const { valores } = observar();
    await waitFor(() => expect(valores.length).toBeGreaterThan(0));
    expect(valores.at(-1)).toBe(SEM_VALOR);

    const g = await repo.guardarRegistro(novo(leve));
    await waitFor(() => expect(valores.at(-1)).not.toBe(SEM_VALOR));
    expect(valores.at(-1)).toEqual(percentuaisExibidos(g.registro.peso_final!));

    await repo.apagarRegistro(g.registro.id);
    await waitFor(() => expect(valores.at(-1)).toBe(SEM_VALOR));
  });

  it('para de chamar depois de cancelar', async () => {
    const { valores, parar } = observar();
    await waitFor(() => expect(valores.length).toBeGreaterThan(0));
    parar();
    const antes = valores.length;
    await repo.guardarRegistro(novo(leve));
    await new Promise((r) => setTimeout(r, 50));
    expect(valores).toHaveLength(antes);
  });
});
