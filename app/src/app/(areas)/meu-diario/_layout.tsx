import { Navigator, Slot, usePathname } from 'expo-router';
import { TelaDoDiario } from '../../../telas/diario/tela-do-diario';
import { abreNaFolha } from '../../../ui/areas';

// A Lista e o Calendário são a mesma tela, com endereços próprios: ela fica aqui,
// montada, e desliza de uma vista à outra. A vista vem da rota do diário, e não
// do caminho da página, para não mudar enquanto a tela sai para outra área.
function VistaDaRota() {
  const { state: estado } = Navigator.useContext();
  const coberto = abreNaFolha(usePathname());
  const { name: rota } = estado.routes[estado.index]!;
  if (rota === 'evolucao') return <Slot />;
  return (
    <TelaDoDiario
      vista={rota === 'calendario' ? 'calendario' : 'lista'}
      origem={rota === 'index' ? '/meu-diario' : `/meu-diario/${rota}`}
      coberto={coberto}
    />
  );
}

export default function LayoutDoDiario() {
  return (
    <Navigator>
      <VistaDaRota />
    </Navigator>
  );
}
