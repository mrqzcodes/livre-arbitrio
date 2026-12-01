import {
  bateriaDoDia,
  percentuaisExibidos,
  type PercentuaisExibidos,
  type RegistroDaBateria,
} from './baterias';
import { type EmocaoEscolhida, lerDia } from './escolhas-e-retornos';

/** Registro com o que o calendário precisa. `dia_local` é o dia gravado. */
export type RegistroDoCalendario = RegistroDaBateria & {
  /** Instante de criação em ISO 8601; só desempata, nunca define o dia. */
  criado_em: string;
  emocoes: EmocaoEscolhida[];
};

export type EmocaoPredominante = {
  /** Código da emoção. */
  emocao: string;
  /** Código da intensidade; null se nenhum registro marcou. */
  intensidade: string | null;
};

export type DiaDoCalendario = {
  dia: string;
  /** Peso do dia (bateriaDoDia), sem arredondar; null sem registros. */
  peso: number | null;
  registros: RegistroDoCalendario[];
  emocao_predominante: EmocaoPredominante | null;
  /** Números do marcador; null sem registros. O desenho é da tela. */
  marcador: PercentuaisExibidos | null;
  /** Ex.: "20 de novembro: Leve 85%, Pesado 15%"; null sem registros. */
  nome_acessivel: string | null;
};

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

type Placar = { n: number; recente: number };

function contar(placar: Map<string, Placar>, chave: string, instante: number) {
  const p = placar.get(chave) ?? { n: 0, recente: -Infinity };
  p.n += 1;
  p.recente = Math.max(p.recente, instante);
  placar.set(chave, p);
}

/** Mais registros; empate: criado_em mais recente; empate total: menor código. */
function vencedor(placar: Map<string, Placar>): string | null {
  let melhor: string | null = null;
  for (const [c, p] of placar) {
    const m = melhor === null ? null : placar.get(melhor);
    if (
      !m ||
      p.n > m.n ||
      (p.n === m.n && p.recente > m.recente) ||
      (p.n === m.n && p.recente === m.recente && c < (melhor as string))
    ) {
      melhor = c;
    }
  }
  return melhor;
}

function predominante(
  registros: readonly RegistroDoCalendario[],
): EmocaoPredominante | null {
  const emocoes = new Map<string, Placar>();
  const instante = (r: RegistroDoCalendario) => Date.parse(r.criado_em);
  for (const r of registros) {
    for (const e of new Set(r.emocoes.map((x) => x.emocao))) {
      contar(emocoes, e, instante(r));
    }
  }
  const emocao = vencedor(emocoes);
  if (emocao === null) return null;
  const intensidades = new Map<string, Placar>();
  for (const r of registros) {
    for (const e of r.emocoes) {
      if (e.emocao === emocao && e.intensidade) {
        contar(intensidades, e.intensidade, instante(r));
      }
    }
  }
  return { emocao, intensidade: vencedor(intensidades) };
}

/** Dados de um `dia` (AAAA-MM-DD), agrupando só pelo `dia_local` gravado. */
export function diaDoCalendario(
  registros: readonly RegistroDoCalendario[],
  dia: string,
): DiaDoCalendario {
  const [, mes, d] = lerDia(dia);
  const peso = bateriaDoDia(registros, dia);
  const doDia = registros.filter((r) => r.dia_local === dia);
  const marcador = percentuaisExibidos(peso);
  return {
    dia,
    peso,
    registros: doDia,
    emocao_predominante: predominante(doDia),
    marcador,
    nome_acessivel: marcador
      ? `${d} de ${MESES[mes - 1]}: Leve ${marcador.leve}%, Pesado ${marcador.pesado}%`
      : null,
  };
}

/** Todos os dias do mês (`mes` de 1 a 12), em ordem. */
export function mesDoCalendario(
  registros: readonly RegistroDoCalendario[],
  ano: number,
  mes: number,
): DiaDoCalendario[] {
  const total = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const prefixo = `${String(ano).padStart(4, '0')}-${String(mes).padStart(2, '0')}-`;
  lerDia(`${prefixo}01`);
  return Array.from({ length: total }, (_, i) =>
    diaDoCalendario(registros, `${prefixo}${String(i + 1).padStart(2, '0')}`),
  );
}
