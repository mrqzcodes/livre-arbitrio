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
  const dados = todos.find(
    (registroCompleto) => registroCompleto.registro.id === id,
  );
  if (!dados) return undefined;
  const { registro } = dados;
  const minimos = todos.map((registroCompleto) => registroCompleto.registro);
  const ligacoes: Ligacao[] = [];
  const porData = (
    registroAnterior: RegistroCompleto,
    registroSeguinte: RegistroCompleto,
  ) =>
    registroAnterior.registro.criado_em.localeCompare(
      registroSeguinte.registro.criado_em,
    );

  if (registro.tipo === 'escolha') {
    for (const registroCompleto of todos
      .filter(
        (outroRegistro) =>
          outroRegistro.registro.tipo === 'retorno' &&
          outroRegistro.registro.escolha_id === id,
      )
      .sort(porData))
      ligacoes.push({
        papel: 'retorno_desta_escolha',
        dados: registroCompleto,
      });
  }
  if (registro.tipo === 'retorno' && registro.escolha_id) {
    const escolha = todos.find(
      (registroCompleto) =>
        registroCompleto.registro.id === registro.escolha_id,
    );
    if (escolha)
      ligacoes.push({ papel: 'escolha_deste_retorno', dados: escolha });
  }
  if (registro.continuacao_de) {
    const anterior = todos.find(
      (registroCompleto) =>
        registroCompleto.registro.id === registro.continuacao_de,
    );
    if (anterior) ligacoes.push({ papel: 'continuacao_de', dados: anterior });
  }
  for (const registroCompleto of todos
    .filter((outroRegistro) => outroRegistro.registro.continuacao_de === id)
    .sort(porData))
    ligacoes.push({ papel: 'continua_em', dados: registroCompleto });

  let situacao: SituacaoDaEscolha | undefined;
  if (registro.tipo === 'escolha') {
    const comRetorno = ligacoes.some(
      (ligacao) => ligacao.papel === 'retorno_desta_escolha',
    );
    if (comRetorno || registro.prazo_retorno)
      situacao = situacaoDaEscolha(registro, minimos, marcas, hoje);
  }

  const apagados = idsParaApagar(registro, minimos);
  const temContinuacaoQueFica = todos.some(
    (registroCompleto) =>
      !apagados.includes(registroCompleto.registro.id) &&
      !!registroCompleto.registro.continuacao_de &&
      apagados.includes(registroCompleto.registro.continuacao_de),
  );
  return { dados, ligacoes, situacao, temContinuacaoQueFica };
}
