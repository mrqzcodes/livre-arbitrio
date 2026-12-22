import AlertCircle from 'lucide-react-native/icons/alert-circle';
import BookOpen from 'lucide-react-native/icons/book-open';
import Calendar from 'lucide-react-native/icons/calendar';
import Briefcase from 'lucide-react-native/icons/briefcase';
import ChartNoAxesColumn from 'lucide-react-native/icons/chart-no-axes-column';
import Check from 'lucide-react-native/icons/check';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleMinus from 'lucide-react-native/icons/circle-minus';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import Coins from 'lucide-react-native/icons/coins';
import Download from 'lucide-react-native/icons/download';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import GraduationCap from 'lucide-react-native/icons/graduation-cap';
import Headset from 'lucide-react-native/icons/headset';
import Heart from 'lucide-react-native/icons/heart';
import Hourglass from 'lucide-react-native/icons/hourglass';
import Eye from 'lucide-react-native/icons/eye';
import File from 'lucide-react-native/icons/file';
import Flame from 'lucide-react-native/icons/flame';
import Info from 'lucide-react-native/icons/info';
import Landmark from 'lucide-react-native/icons/landmark';
import Layers from 'lucide-react-native/icons/layers';
import Lock from 'lucide-react-native/icons/lock';
import LockOpen from 'lucide-react-native/icons/lock-open';
import Pencil from 'lucide-react-native/icons/pencil';
import Plus from 'lucide-react-native/icons/plus';
import Scale from 'lucide-react-native/icons/scale';
import Share from 'lucide-react-native/icons/share';
import Shield from 'lucide-react-native/icons/shield';
import Users from 'lucide-react-native/icons/users';
import Smartphone from 'lucide-react-native/icons/smartphone';
import SquarePlus from 'lucide-react-native/icons/square-plus';
import Sun from 'lucide-react-native/icons/sun';
import Trash2 from 'lucide-react-native/icons/trash-2';
import Upload from 'lucide-react-native/icons/upload';
import Xis from 'lucide-react-native/icons/x';
import Svg, { Path } from 'react-native-svg';

// Ícones da Lucide (licença ISC), traço de contorno. Lazer usa o sol
// (decisão de Eli em 24/11). Só os do guia (p. 6) e os que os componentes usam.
// Cada ícone vem do próprio arquivo: o índice do pacote leva os mais de 2 mil
// desenhos para o app publicado.
const icones = {
  diario: BookOpen,
  calendario: Calendar,
  cadeado: Lock,
  arquivo: File,
  cadeadoAberto: LockOpen,
  sol: Sun,
  marcado: Check,
  fechar: Xis,
  apagar: Trash2,
  informacao: Info,
  alerta: AlertCircle,
  balanca: Scale,
  camadas: Layers,
  pilares: Landmark,
  olho: Eye,
  escudo: Shield,
  evolucao: ChartNoAxesColumn,
  reticencias: Ellipsis,
  pessoas: Users,
  maleta: Briefcase,
  capelo: GraduationCap,
  moedas: Coins,
  coracao: Heart,
  ampulheta: Hourglass,
  chama: Flame,
  setaParaBaixo: ChevronDown,
  setaParaDireita: ChevronRight,
  setaParaEsquerda: ChevronLeft,
  feito: CircleCheck,
  semRetorno: CircleMinus,
  lapis: Pencil,
  mais: Plus,
  setaParaCima: ChevronUp,
  exportar: Download,
  importar: Upload,
  celular: Smartphone,
  fone: Headset,
  compartilhar: Share,
  adicionar: SquarePlus,
} as const;

export type NomeDoIcone = keyof typeof icones | 'lotus';
export const nomesDosIcones: NomeDoIcone[] = [
  ...(Object.keys(icones) as (keyof typeof icones)[]),
  'lotus',
];

// Flor de lótus das emoções (D-03). A Lucide não tem; SVG próprio do
// docs/desenhos/D-03/LEIAME.md, sem mudança de desenho. Traço 1.6, como manda o LEIAME.
function Lotus({ cor, tamanho }: { cor: string; tamanho: number }) {
  return (
    <Svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke={cor}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <Path d="M12 20c-2.1-2.4-3.4-5.1-3.4-8.3 0-3 1.2-5.6 3.4-8 2.2 2.4 3.4 5 3.4 8 0 3.2-1.3 5.9-3.4 8.3Z" />
      <Path d="M12 20c-4.9 0-8.7-3.1-9.6-8.6 2.6-.1 4.9.6 6.6 2" />
      <Path d="M12 20c4.9 0 8.7-3.1 9.6-8.6-2.6-.1-4.9.6-6.6 2" />
    </Svg>
  );
}

type Props = {
  nome: NomeDoIcone;
  cor: string;
  tamanho?: number;
};

// Decorativo: o nome acessível fica sempre no controle que o contém.
export function Icone({ nome, cor, tamanho = 20 }: Props) {
  if (nome === 'lotus') return <Lotus cor={cor} tamanho={tamanho} />;
  const Desenho = icones[nome];
  return <Desenho color={cor} size={tamanho} strokeWidth={2} aria-hidden />;
}
