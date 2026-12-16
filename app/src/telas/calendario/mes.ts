import { lerDia } from '@livre-arbitrio/dominio';

// Só apresentação da grade do mês. Peso, marcador e emoção vêm do domínio.

export type MesVisivel = { ano: number; mes: number };

const meses = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

// Cabeçalho da grade (guia, p. 12): domingo diaDaSemanaDoPrimeiro. A letra é visual; o
// nome acessível é o dia da semana por extenso.
export const diasDaSemana = [
  { letra: 'D', nome: 'Domingo' },
  { letra: 'S', nome: 'Segunda-feira' },
  { letra: 'T', nome: 'Terça-feira' },
  { letra: 'Q', nome: 'Quarta-feira' },
  { letra: 'Q', nome: 'Quinta-feira' },
  { letra: 'S', nome: 'Sexta-feira' },
  { letra: 'S', nome: 'Sábado' },
] as const;

/** "Novembro de 2026". */
export function rotuloDoMes({ ano, mes }: MesVisivel): string {
  return `${meses[mes - 1]} de ${ano}`;
}

export function mesDoDia(dia: string): MesVisivel {
  const [ano, mes] = lerDia(dia);
  return { ano, mes };
}

export function mesVizinho(
  { ano, mes }: MesVisivel,
  passo: 1 | -1,
): MesVisivel {
  const indice = ano * 12 + (mes - 1) + passo;
  return { ano: Math.floor(indice / 12), mes: (indice % 12) + 1 };
}

export function diaDoMes(
  { ano, mes }: MesVisivel,
  numeroDoDia: number,
): string {
  return `${String(ano).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(numeroDoDia).padStart(2, '0')}`;
}

/** Células da grade: vazios (null) até o diaDaSemanaDoPrimeiro dia cair na coluna certa. */
export function celulasDoMes({ ano, mes }: MesVisivel): (number | null)[] {
  const diaDaSemanaDoPrimeiro = new Date(Date.UTC(ano, mes - 1, 1)).getUTCDay();
  const totalDeDias = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return [
    ...Array<null>(diaDaSemanaDoPrimeiro).fill(null),
    ...Array.from({ length: totalDeDias }, (_, indice) => indice + 1),
  ];
}
