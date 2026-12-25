import type { FonteDeRegistros } from '../../../dados/bateria-principal';
import type {
  MarcaDaEscolha,
  RepositorioDoDiario,
  RegistroCompleto,
} from '../../../dados/repositorio';
import { registroEm } from '../../diario/testes/fixtures';

type Campos = {
  id: string;
  tipo?: 'vivencia' | 'escolha' | 'retorno';
  texto?: string | null;
  escolha_id?: string;
  continuacao_de?: string;
  prazo_retorno?: string;
  data_retorno?: string;
  peso_final?: number | null;
  alerta_apoio?: boolean;
  pilares?: { pilar: string; parte: string }[];
  emocoes?: { emocao: string; intensidade?: string }[];
  quando?: [number, number, number, number, number];
};

// Registro de teste com os campos que o registro aberto usa.
export function registro(campos: Campos): RegistroCompleto {
  const [ano, mes, dia, hora, minuto] = campos.quando ?? [2026, 11, 20, 9, 20];
  const base = registroEm(ano, mes, dia, hora, minuto, {
    id: campos.id,
    tipo: campos.tipo,
    texto: campos.texto,
    peso_final: campos.peso_final,
    pilares: campos.pilares,
    emocoes: [],
  });
  return {
    registro: {
      ...base.registro,
      escolha_id: campos.escolha_id ?? null,
      continuacao_de: campos.continuacao_de ?? null,
      prazo_retorno: campos.prazo_retorno ?? null,
      data_retorno: campos.data_retorno ?? null,
      ...(campos.alerta_apoio === undefined
        ? {}
        : { alerta_apoio: campos.alerta_apoio }),
    },
    pilares: base.pilares,
    emocoes: (campos.emocoes ?? [{ emocao: 'calma' }]).map((emocao) => ({
      registro_id: campos.id,
      emocao: emocao.emocao,
      ...(emocao.intensidade ? { intensidade: emocao.intensidade } : {}),
    })),
  } as RegistroCompleto;
}

export function repositorioFalso(
  registros: RegistroCompleto[],
  marcas: MarcaDaEscolha[] = [],
  apagados: (id: string) => string[] = (id) => [id],
) {
  return {
    observarRegistros: jest.fn(
      (ouvinte: (lidos: RegistroCompleto[]) => void) => {
        let ativo = true;
        void Promise.resolve().then(() => ativo && ouvinte(registros));
        return () => {
          ativo = false;
        };
      },
    ),
    listarRegistros: jest.fn(async () => registros),
    // Cada leitura é uma cópia, como no aparelho.
    listarMarcas: jest.fn(async () => [...marcas]),
    apagarRegistro: jest.fn(async (id: string) => apagados(id)),
    apagarPedidoDeRetorno: jest.fn(
      async (id: string): Promise<void> => void id,
    ),
  } satisfies FonteDeRegistros &
    Pick<
      RepositorioDoDiario,
      | 'listarRegistros'
      | 'listarMarcas'
      | 'apagarRegistro'
      | 'apagarPedidoDeRetorno'
    >;
}
