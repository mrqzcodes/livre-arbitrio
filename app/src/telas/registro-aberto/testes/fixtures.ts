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
export function registro(c: Campos): RegistroCompleto {
  const [ano, mes, dia, hora, minuto] = c.quando ?? [2026, 11, 20, 9, 20];
  const base = registroEm(ano, mes, dia, hora, minuto, {
    id: c.id,
    tipo: c.tipo,
    texto: c.texto,
    peso_final: c.peso_final,
    pilares: c.pilares,
    emocoes: [],
  });
  return {
    registro: {
      ...base.registro,
      escolha_id: c.escolha_id ?? null,
      continuacao_de: c.continuacao_de ?? null,
      prazo_retorno: c.prazo_retorno ?? null,
      data_retorno: c.data_retorno ?? null,
      ...(c.alerta_apoio === undefined ? {} : { alerta_apoio: c.alerta_apoio }),
    },
    pilares: base.pilares,
    emocoes: (c.emocoes ?? [{ emocao: 'calma' }]).map((e) => ({
      registro_id: c.id,
      emocao: e.emocao,
      ...(e.intensidade ? { intensidade: e.intensidade } : {}),
    })),
  } as RegistroCompleto;
}

export function repositorioFalso(
  registros: RegistroCompleto[],
  marcas: MarcaDaEscolha[] = [],
  apagados: (id: string) => string[] = (id) => [id],
) {
  return {
    listarRegistros: jest.fn(async () => registros),
    listarMarcas: jest.fn(async () => marcas),
    apagarRegistro: jest.fn(async (id: string) => apagados(id)),
    apagarPedidoDeRetorno: jest.fn(
      async (id: string): Promise<void> => void id,
    ),
  } satisfies Pick<
    RepositorioDoDiario,
    | 'listarRegistros'
    | 'listarMarcas'
    | 'apagarRegistro'
    | 'apagarPedidoDeRetorno'
  >;
}
