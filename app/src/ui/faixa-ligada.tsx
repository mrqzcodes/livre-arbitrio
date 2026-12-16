import type { FonteDeRegistros } from '../dados/bateria-principal';
import { useBateriaPrincipal } from '../dados/use-bateria-principal';
import { FaixaDasBaterias } from './faixa-das-baterias';

type Props = { fonte?: FonteDeRegistros; noCabecalho?: boolean };

// Leitura terminou: percentuais, ou o estado sem valor (D-08) sem registros.
// Carregando ou falha: nada aparece (decisões de 03 e 04/12/2026), sem texto
// de interface e sem log.
function FaixaComDados({ fonte, noCabecalho }: Props) {
  const leitura = useBateriaPrincipal(fonte);
  if (leitura.estado !== 'valor') return null;
  const { valor } = leitura;
  return valor === 'sem-valor' ? (
    <FaixaDasBaterias leve={null} pesado={null} noCabecalho={noCabecalho} />
  ) : (
    <FaixaDasBaterias
      leve={valor.leve}
      pesado={valor.pesado}
      noCabecalho={noCabecalho}
    />
  );
}

// Faixa compacta das telas do celular do guia (p. 17), em todas as áreas menos
// Meu diário (decisão do Eli em 05/12/2026). No computador (F0-08d) ela entra
// no cabeçalho de Calendário e Evolução e no topo de Pilares. Quem a posiciona
// é o layout ou a tela.
export function FaixaLigada({ fonte, noCabecalho }: Props) {
  return <FaixaComDados fonte={fonte} noCabecalho={noCabecalho} />;
}
