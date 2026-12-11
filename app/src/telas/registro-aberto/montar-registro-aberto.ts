import {
  idsParaApagar,
  situacaoDaEscolha,
  type MarcaDaEscolha,
  type SituacaoDaEscolha,
} from '@livre-arbitrio/dominio';
import type { RegistroCompleto } from '../../dados/repositorio';

// Só junta o que a tela mostra. As regras vêm do domínio (situação da escolha,
// ids que o apagar leva); nada é recalculado aqui.

export type PapelDaLigacao =
  | 'retorno_desta_escolha'
  | 'escolha_deste_retorno'
  | 'continuacao_de'
  | 'continua_em';

export type Ligacao = { papel: PapelDaLigacao; dados: RegistroCompleto };

export type RegistroAberto = {
  dados: RegistroCompleto;
  ligacoes: Ligacao[];
  /** Só na escolha. Sem prazo gravado e sem retorno, fica indefinida. */
  situacao?: SituacaoDaEscolha;
  /** Algum registro que fica guardado continua um dos que serão apagados. */
  temContinuacaoQueFica: boolean;
};

export function montarRegistroAberto(
  id: string,
  todos: readonly RegistroCompleto[],
  marcas: readonly MarcaDaEscolha[],
  hoje: string,
): RegistroAberto | undefined {
  const dados = todos.find((r) => r.registro.id === id);
  if (!dados) return undefined;
  const { registro } = dados;
  const minimos = todos.map((r) => r.registro);
  const ligacoes: Ligacao[] = [];
  const porData = (a: RegistroCompleto, b: RegistroCompleto) =>
    a.registro.criado_em.localeCompare(b.registro.criado_em);

  if (registro.tipo === 'escolha') {
    for (const r of todos
      .filter(
        (x) => x.registro.tipo === 'retorno' && x.registro.escolha_id === id,
      )
      .sort(porData))
      ligacoes.push({ papel: 'retorno_desta_escolha', dados: r });
  }
  if (registro.tipo === 'retorno' && registro.escolha_id) {
    const escolha = todos.find((x) => x.registro.id === registro.escolha_id);
    if (escolha)
      ligacoes.push({ papel: 'escolha_deste_retorno', dados: escolha });
  }
  if (registro.continuacao_de) {
    const anterior = todos.find(
      (x) => x.registro.id === registro.continuacao_de,
    );
    if (anterior) ligacoes.push({ papel: 'continuacao_de', dados: anterior });
  }
  for (const r of todos
    .filter((x) => x.registro.continuacao_de === id)
    .sort(porData))
    ligacoes.push({ papel: 'continua_em', dados: r });

  let situacao: SituacaoDaEscolha | undefined;
  if (registro.tipo === 'escolha') {
    const comRetorno = ligacoes.some(
      (l) => l.papel === 'retorno_desta_escolha',
    );
    if (comRetorno || registro.prazo_retorno)
      situacao = situacaoDaEscolha(registro, minimos, marcas, hoje);
  }

  const apagados = idsParaApagar(registro, minimos);
  const temContinuacaoQueFica = todos.some(
    (r) =>
      !apagados.includes(r.registro.id) &&
      !!r.registro.continuacao_de &&
      apagados.includes(r.registro.continuacao_de),
  );
  return { dados, ligacoes, situacao, temContinuacaoQueFica };
}
