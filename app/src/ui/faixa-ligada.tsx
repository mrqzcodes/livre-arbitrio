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

// Faixa compacta das telas do celular do guia (p. 17), em todas as áreas menos
// Meu diário (decisão do Eli em 05/12/2026). Quem a posiciona é o layout.
export function FaixaLigada({ fonte }: Props) {
  return <FaixaComDados fonte={fonte} />;
}
