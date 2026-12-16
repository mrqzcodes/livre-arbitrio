import { CATALOGO } from './catalogo';
import { ordenarEmocoes, ordenarPilares } from './ordem-do-catalogo';

export type TipoRegistro = 'vivencia' | 'escolha' | 'retorno';

/** Tipo mínimo de `registro`; a DA-01 define a tabela completa. */
export type RegistroMinimo = {
  id: string;
  tipo: TipoRegistro;
  dia_local: string;
  criado_em?: string;
  escolha_id?: string | null;
  prazo_retorno?: string | null;
  /** A DA-01 grava esta coluna com o valor de `dataDoRetorno` (decisão na #21). */
  data_retorno?: string | null;
};

export type PilarEscolhido = { pilar: string; parte: string };
export type EmocaoEscolhida = { emocao: string; intensidade?: string };
export type SelecaoDoRegistro = {
  pilares: PilarEscolhido[];
  emocoes: EmocaoEscolhida[];
};

const FORMATO = /^(\d{4})-(\d{2})-(\d{2})$/;

const diasNoMes = (ano: number, mes: number): number =>
  new Date(Date.UTC(ano, mes, 0)).getUTCDate();

const formatar = (ano: number, mes: number, dia: number): string =>
  `${String(ano).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

export function lerDia(dia: string): [number, number, number] {
  const correspondencia = FORMATO.exec(dia);
  if (correspondencia) {
    const [ano, mes, diaDoMes] = [
      Number(correspondencia[1]),
      Number(correspondencia[2]),
      Number(correspondencia[3]),
    ];
    if (
      mes >= 1 &&
      mes <= 12 &&
      diaDoMes >= 1 &&
      diaDoMes <= diasNoMes(ano, mes)
    ) {
      return [ano, mes, diaDoMes];
    }
  }
  throw new Error('dia_local inválido: esperado AAAA-MM-DD');
}

/** Data do retorno (AAAA-MM-DD) a partir do `dia_local` e do código do prazo. */
export function dataDoRetorno(diaLocal: string, codigoPrazo: string): string {
  const [ano, mes, dia] = lerDia(diaLocal);
  const prazo = CATALOGO.prazos.find(
    (prazoDoCatalogo) => prazoDoCatalogo.codigo === codigoPrazo,
  );
  if (!prazo) throw new Error('prazo inválido');
  if (prazo.unidade === 'dia') {
    const dataSomada = new Date(Date.UTC(ano, mes - 1, dia + prazo.quantidade));
    return formatar(
      dataSomada.getUTCFullYear(),
      dataSomada.getUTCMonth() + 1,
      dataSomada.getUTCDate(),
    );
  }
  const total = ano * 12 + (mes - 1) + prazo.quantidade;
  const anoFinal = Math.floor(total / 12);
  const mesFinal = (total % 12) + 1;
  return formatar(
    anoFinal,
    mesFinal,
    Math.min(dia, diasNoMes(anoFinal, mesFinal)),
  );
}

/** Marcas guardadas à parte da escolha; a DA-06 grava e limpa. */
export type MarcaDaEscolha = {
  escolha_id: string;
  agora_nao: boolean;
  pedido_apagado: boolean;
};

export type SituacaoDaEscolha =
  'antes_do_prazo' | 'aguardando' | 'com_retorno' | 'sem_retorno';

/** Regra única da situação, com os ids já indexados para não percorrer os registros a cada escolha. */
function situacaoPelosIds(
  escolha: RegistroMinimo,
  idsComRetorno: ReadonlySet<string>,
  idsComPedidoApagado: ReadonlySet<string>,
  hoje: string,
): SituacaoDaEscolha {
  if (escolha.tipo !== 'escolha') throw new Error('registro não é escolha');
  lerDia(hoje);
  if (idsComRetorno.has(escolha.id)) return 'com_retorno';
  if (idsComPedidoApagado.has(escolha.id)) return 'sem_retorno';
  if (!escolha.prazo_retorno) throw new Error('escolha sem prazo_retorno');
  return hoje < dataDoRetorno(escolha.dia_local, escolha.prazo_retorno)
    ? 'antes_do_prazo'
    : 'aguardando';
}

const idsDosRetornos = (registros: readonly RegistroMinimo[]): Set<string> =>
  new Set(
    registros
      .filter(
        (registro) =>
          registro.tipo === 'retorno' && registro.escolha_id != null,
      )
      .map((registro) => registro.escolha_id as string),
  );

const idsDasMarcas = (
  marcas: readonly MarcaDaEscolha[],
  campo: 'agora_nao' | 'pedido_apagado',
): Set<string> =>
  new Set(
    marcas.filter((marca) => marca[campo]).map((marca) => marca.escolha_id),
  );

/** Situação da escolha. Retorno ligado vence; depois o pedido apagado; depois a data (hoje >= data é aguardando). */
export function situacaoDaEscolha(
  escolha: RegistroMinimo,
  registros: readonly RegistroMinimo[],
  marcas: readonly MarcaDaEscolha[],
  hoje: string,
): SituacaoDaEscolha {
  return situacaoPelosIds(
    escolha,
    idsDosRetornos(registros),
    idsDasMarcas(marcas, 'pedido_apagado'),
    hoje,
  );
}

/** Só `antes_do_prazo` e `aguardando` aceitam retorno. */
export function podeReceberRetorno(situacao: SituacaoDaEscolha): boolean {
  return situacao === 'antes_do_prazo' || situacao === 'aguardando';
}

export type ListaDaArea = Record<SituacaoDaEscolha, RegistroMinimo[]>;

const criadoEm = (registro: RegistroMinimo): string => registro.criado_em ?? '';

/** Escolhas da área por situação. Prazo mais próximo primeiro em aguardando e antes_do_prazo; mais recente primeiro nas outras. Empate por `criado_em`. */
export function listaDaArea(
  registros: readonly RegistroMinimo[],
  marcas: readonly MarcaDaEscolha[],
  hoje: string,
): ListaDaArea {
  const lista: ListaDaArea = {
    aguardando: [],
    antes_do_prazo: [],
    com_retorno: [],
    sem_retorno: [],
  };
  const idsComRetorno = idsDosRetornos(registros);
  const idsComPedidoApagado = idsDasMarcas(marcas, 'pedido_apagado');
  for (const escolha of registros) {
    if (escolha.tipo !== 'escolha') continue;
    // Escolha sem prazo e sem retorno não entra, nem com pedido_apagado; hoje esse caso não é gravado.
    if (!escolha.prazo_retorno && !idsComRetorno.has(escolha.id)) continue;
    lista[
      situacaoPelosIds(escolha, idsComRetorno, idsComPedidoApagado, hoje)
    ].push(escolha);
  }
  // Só aguardando e antes_do_prazo chegam aqui, e as duas têm prazo_retorno.
  const prazo = (registro: RegistroMinimo): string =>
    dataDoRetorno(registro.dia_local, registro.prazo_retorno!);
  const porPrazo = (
    primeiro: RegistroMinimo,
    segundo: RegistroMinimo,
  ): number =>
    prazo(primeiro).localeCompare(prazo(segundo)) ||
    criadoEm(primeiro).localeCompare(criadoEm(segundo));
  const maisRecente = (
    primeiro: RegistroMinimo,
    segundo: RegistroMinimo,
  ): number =>
    segundo.dia_local.localeCompare(primeiro.dia_local) ||
    criadoEm(segundo).localeCompare(criadoEm(primeiro));
  lista.aguardando.sort(porPrazo);
  lista.antes_do_prazo.sort(porPrazo);
  lista.com_retorno.sort(maisRecente);
  lista.sem_retorno.sort(maisRecente);
  return lista;
}

export type PedidoDeMeuDiario = {
  escolha: RegistroMinimo;
  /** Outras escolhas aguardando, com "Agora não" incluídas (decisão do Eli, 03/12/2026). */
  outras: number;
};

/** Cartão de Meu diário: a escolha aguardando sem "Agora não" com a data mais antiga. Sem ela, null. */
export function pedidoDeMeuDiario(
  registros: readonly RegistroMinimo[],
  marcas: readonly MarcaDaEscolha[],
  hoje: string,
): PedidoDeMeuDiario | null {
  const aguardando = listaDaArea(registros, marcas, hoje).aguardando;
  const idsComAgoraNao = idsDasMarcas(marcas, 'agora_nao');
  const escolha = aguardando.find(
    (escolhaAguardando) => !idsComAgoraNao.has(escolhaAguardando.id),
  );
  return escolha ? { escolha, outras: aguardando.length - 1 } : null;
}

/** Seleção inicial do retorno: cópia profunda da seleção da escolha, na ordem do catálogo. */
export function selecaoInicialDoRetorno(
  escolha: SelecaoDoRegistro,
): SelecaoDoRegistro {
  return {
    pilares: ordenarPilares(escolha.pilares).map((pilar) => ({ ...pilar })),
    emocoes: ordenarEmocoes(escolha.emocoes).map((emocao) => ({ ...emocao })),
  };
}

/** IDs a apagar: o registro e, se for escolha, o retorno ligado a ela. */
export function idsParaApagar(
  registro: RegistroMinimo,
  registros: readonly RegistroMinimo[],
): string[] {
  if (registro.tipo !== 'escolha') return [registro.id];
  const retornos = registros
    .filter(
      (outroRegistro) =>
        outroRegistro.tipo === 'retorno' &&
        outroRegistro.escolha_id === registro.id,
    )
    .map((outroRegistro) => outroRegistro.id);
  return [registro.id, ...retornos];
}
