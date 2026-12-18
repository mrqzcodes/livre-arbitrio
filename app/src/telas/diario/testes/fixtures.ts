import type { RegistroCompleto } from '../../../dados/repositorio';
import { diaLocalDe } from '../../../dados/dia-local';

type Extras = {
  id?: string;
  texto?: string | null;
  tipo?: 'vivencia' | 'escolha' | 'retorno';
  peso_final?: number | null;
  pilares?: { pilar: string; parte: string }[];
  emocoes?: string[];
};

// Registro de teste num instante local (ano, mês de 1 a 12, dia, hora, minuto).
export function registroEm(
  ano: number,
  mes: number,
  dia: number,
  hora: number,
  minuto: number,
  extras: Extras = {},
): RegistroCompleto {
  const data = new Date(ano, mes - 1, dia, hora, minuto);
  const id = extras.id ?? `r-${data.getTime()}`;
  return {
    registro: {
      id,
      criado_em: data.toISOString(),
      dia_local: diaLocalDe(data),
      tipo: extras.tipo ?? 'vivencia',
      texto: extras.texto === undefined ? `Texto ${id}` : extras.texto,
      peso_final: extras.peso_final === undefined ? 80 : extras.peso_final,
    },
    pilares: (
      extras.pilares ?? [{ pilar: 'lazer', parte: 'lazer.descanso' }]
    ).map((pilar) => ({ registro_id: id, ...pilar })),
    emocoes: (extras.emocoes ?? ['calma']).map((emocao) => ({
      registro_id: id,
      emocao,
    })),
  } as unknown as RegistroCompleto;
}

// Muitos registros espalhados em muitos dias, para a prova de volume.
export function muitosRegistros(quantidade: number): RegistroCompleto[] {
  return Array.from({ length: quantidade }, (elemento, posicao) => {
    const dia = new Date(2026, 10, 20 - Math.floor(posicao / 5));
    return registroEm(
      dia.getFullYear(),
      dia.getMonth() + 1,
      dia.getDate(),
      8 + (posicao % 5),
      posicao % 60,
      { id: `r-${posicao}`, texto: `Registro ${posicao}` },
    );
  });
}
