import { usePathname } from 'expo-router';
import type { FonteDeRegistros } from '../dados/bateria-principal';
import { useBateriaPrincipal } from '../dados/use-bateria-principal';
import { FaixaDasBaterias } from './faixa-das-baterias';

type Props = { fonte?: FonteDeRegistros };

// Leitura terminou: percentuais, ou o estado sem valor (D-08) sem registros.
// Carregando ou falha: nada aparece (decisões de 03 e 04/12/2026), sem texto
// de interface e sem log.
function FaixaComDados({ fonte }: Props) {
  const leitura = useBateriaPrincipal(fonte);
  if (leitura.estado !== 'valor') return null;
  const { valor } = leitura;
  return valor === 'sem-valor' ? (
    <FaixaDasBaterias leve={null} pesado={null} />
  ) : (
    <FaixaDasBaterias leve={valor.leve} pesado={valor.pesado} />
  );
}

// Único ponto da regra de rota: Meu diário fica sem a faixa (cartão grande, MD-01).
export function faixaApareceNaRota(caminho: string): boolean {
  return caminho !== '/meu-diario' && !caminho.startsWith('/meu-diario/');
}

// Faixa das telas do guia (p. 12 a 18, 20 e 21), menos Meu diário, que terá o
// cartão grande (MD-01). Em Meu diário nem lê os dados.
export function FaixaLigada({ fonte }: Props) {
  const caminho = usePathname();
  if (!faixaApareceNaRota(caminho)) return null;
  return <FaixaComDados fonte={fonte} />;
}
