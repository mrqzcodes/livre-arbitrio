import {
  AlertCircle,
  BookOpen,
  Calendar,
  Briefcase,
  Check,
  ChevronDown,
  ChevronLeft,
  CircleCheck,
  CircleMinus,
  ChevronRight,
  ChevronUp,
  Coins,
  Download,
  GraduationCap,
  Headset,
  Heart,
  Hourglass,
  Eye,
  File,
  Flame,
  Info,
  Landmark,
  Layers,
  Lock,
  LockOpen,
  Menu,
  Pencil,
  Plus,
  Scale,
  Share,
  Shield,
  Users,
  Smartphone,
  SquarePlus,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

// Ícones da Lucide (licença ISC), traço de contorno. Lazer usa o sol
// (decisão de Eli em 24/11). Só os do guia (p. 6) e os que os componentes usam.
const icones = {
  diario: BookOpen,
  calendario: Calendar,
  cadeado: Lock,
  arquivo: File,
  cadeadoAberto: LockOpen,
  sol: Sun,
  marcado: Check,
  fechar: X,
  apagar: Trash2,
  informacao: Info,
  alerta: AlertCircle,
  balanca: Scale,
  camadas: Layers,
  pilares: Landmark,
  olho: Eye,
  escudo: Shield,
  menu: Menu,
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
