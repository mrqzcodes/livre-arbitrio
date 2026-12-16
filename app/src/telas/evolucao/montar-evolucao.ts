import {
  CATALOGO,
  evolucao,
  lerDia,
  type Evolucao,
  type PeriodoDaEvolucao,
  type RegistroDaEvolucao,
} from '@livre-arbitrio/dominio';
import type { RegistroCompleto } from '../../dados/repositorio';

// Só ponte entre o que o diário guarda e as contas do domínio (R-05): nenhuma
// regra é refeita aqui.

export type VisaoDaEvolucao = {
  atual: Evolucao;
  /** % Leve do período anterior; null sem registros nele. */
  leveAnterior: number | null;
  /** Nomes do catálogo; null sem registros. */
  emocao: string | null;
  pilar: string | null;
};

const maiuscula = (texto: string) =>
  texto.charAt(0).toUpperCase() + texto.slice(1);

function diaAntes(dia: string): string {
  const [ano, mes, numeroDoDia] = lerDia(dia);
  return new Date(Date.UTC(ano, mes - 1, numeroDoDia - 1))
    .toISOString()
    .slice(0, 10);
}

// Como na bateria principal, registro sem peso final fica de fora.
function paraOsDados(registros: readonly RegistroCompleto[]) {
  return registros.flatMap(({ registro, pilares, emocoes }) =>
    typeof registro.peso_final === 'number'
      ? [
          {
            dia_local: registro.dia_local,
            peso_final: registro.peso_final,
            tipo: registro.tipo,
            criado_em: registro.criado_em,
            pilares,
            emocoes,
          } as RegistroDaEvolucao,
        ]
      : [],
  );
}

/** Lança Error se algum dado for inválido; quem chama trata como falha. */
export function montarEvolucao(
  registros: readonly RegistroCompleto[],
  periodo: PeriodoDaEvolucao,
  soEscolhas: boolean,
  diaDeHoje: string,
): VisaoDaEvolucao {
  const dados = paraOsDados(registros);
  const atual = evolucao(dados, periodo, diaDeHoje, soEscolhas);
  const anterior = evolucao(dados, periodo, diaAntes(atual.inicio), soEscolhas);
  const { emocao_mais_presente: emocao, pilar_mais_presente: pilar } =
    atual.estatisticas;
  return {
    atual,
    leveAnterior: anterior.percentual_leve,
    emocao:
      emocao === null
        ? null
        : maiuscula(
            CATALOGO.emocoes.find((item) => item.codigo === emocao)?.nome ??
              emocao,
          ),
    pilar:
      pilar === null
        ? null
        : (CATALOGO.pilares.find((item) => item.codigo === pilar)?.nome ??
          pilar),
  };
}
