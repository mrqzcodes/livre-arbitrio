import 'fake-indexeddb/auto';
import {
  CATALOGO,
  bateriaPrincipal,
  percentuaisExibidos,
} from '@livre-arbitrio/dominio';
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
      await new Promise((resolver) => setTimeout(resolver, 10));
    }
  }
}

const pilar = CATALOGO.pilares[0]!;
const leve = CATALOGO.emocoes.find((emocao) => emocao.grupo === 'leve')!.codigo;
const pesada = CATALOGO.emocoes.find(
  (emocao) => emocao.grupo === 'pesada',
)!.codigo;

const novo = (emocao: string): NovoRegistro => ({
  tipo: 'vivencia',
  texto: 'texto ficticio',
  pilares: [{ pilar: pilar.codigo, parte: pilar.partes[0]!.codigo }],
  emocoes: [{ emocao, intensidade: 'alta' }],
});

let relogio = new Date(2026, 0, 31, 12);
let repositorio: RepositorioDexie;
let contador = 0;
beforeEach(() => {
  relogio = new Date(2026, 0, 31, 12);
  repositorio = new RepositorioDexie(`bateria-${contador++}`, () => relogio);
});
const cancelamentos: Array<() => void> = [];
afterEach(() => {
  cancelamentos.splice(0).forEach((cancelar) => cancelar());
  repositorio.fechar();
});

const agora = () => relogio;

function observar() {
  const valores: BateriaPrincipal[] = [];
  const parar = observarBateriaPrincipal(
    repositorio,
    (percentuais) => valores.push(percentuais),
    agora,
  );
  cancelamentos.push(parar);
  return { valores, parar };
}

describe('observarBateriaPrincipal', () => {
  it('sem registros devolve sem-valor, distinto de 0%', async () => {
    const { valores } = observar();
    await waitFor(() => expect(valores.length).toBeGreaterThan(0));
    expect(valores.every((percentuais) => percentuais === SEM_VALOR)).toBe(
      true,
    );
    expect(valores.at(-1)).not.toEqual({ leve: 0, pesado: 100 });
  });

  it('mesmos percentuais das regras da R-04', async () => {
    await repositorio.guardarRegistro(novo(leve));
    relogio = new Date(2026, 0, 31, 13);
    await repositorio.guardarRegistro(novo(pesada));
    const registros = await repositorio.listarRegistros();
    const esperado = percentuaisExibidos(
      bateriaPrincipal(
        registros.map(({ registro: registro }) => ({
          dia_local: registro.dia_local,
          peso_final: registro.peso_final!,
          pilares: [],
        })),
        '2026-01-31',
      ),
    );
    const { valores } = observar();
    await waitFor(() => expect(valores.length).toBeGreaterThan(0));
    expect(esperado).not.toBeNull();
    expect(valores.at(-1)).toEqual(esperado);
    const ultimoValor = valores.at(-1) as { leve: number; pesado: number };
    expect(ultimoValor.leve + ultimoValor.pesado).toBe(100);
  });

  it('atualiza ao guardar e ao apagar', async () => {
    const { valores } = observar();
    await waitFor(() => expect(valores.length).toBeGreaterThan(0));
    expect(valores.at(-1)).toBe(SEM_VALOR);

    const guardado = await repositorio.guardarRegistro(novo(leve));
    await waitFor(() => expect(valores.at(-1)).not.toBe(SEM_VALOR));
    expect(valores.at(-1)).toEqual(
      percentuaisExibidos(guardado.registro.peso_final!),
    );

    await repositorio.apagarRegistro(guardado.registro.id);
    await waitFor(() => expect(valores.at(-1)).toBe(SEM_VALOR));
  });

  it('para de chamar depois de cancelar', async () => {
    const { valores, parar } = observar();
    await waitFor(() => expect(valores.length).toBeGreaterThan(0));
    parar();
    const antes = valores.length;
    await repositorio.guardarRegistro(novo(leve));
    await new Promise((resolver) => setTimeout(resolver, 50));
    expect(valores).toHaveLength(antes);
  });
});
