import type { RegistroCompleto } from '../../dados/repositorio';
import { retornoDaEscolha } from '../retorno/textos';

/**
 * "Retorno da escolha de 22 de novembro", pelo id de cada retorno. Se a escolha
 * não está no aparelho, o retorno fica sem ligação, como no registro aberto.
 */
export function ligacoesDosRetornos(
  registros: readonly RegistroCompleto[],
  hoje: string,
): ReadonlyMap<string, string> {
  const diaPorId = new Map(
    registros.map(({ registro }) => [registro.id, registro.dia_local]),
  );
  const ligacoes = new Map<string, string>();
  for (const { registro } of registros) {
    if (registro.tipo !== 'retorno' || !registro.escolha_id) continue;
    const diaDaEscolha = diaPorId.get(registro.escolha_id);
    if (diaDaEscolha)
      ligacoes.set(registro.id, retornoDaEscolha(diaDaEscolha, hoje));
  }
  return ligacoes;
}
