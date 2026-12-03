import {
  BookOpen,
  Calendar,
  Check,
  Eye,
  Info,
  Landmark,
  Layers,
  Lock,
  LockOpen,
  Menu,
  Scale,
  Shield,
  Sun,
  Trash2,
  X,
} from 'lucide-react-native';

// Ícones da Lucide (licença ISC), traço de contorno. Lazer usa o sol
// (decisão de Eli em 24/11). Só os do guia (p. 6) e os que os componentes usam.
const icones = {
  diario: BookOpen,
  calendario: Calendar,
  cadeado: Lock,
  cadeadoAberto: LockOpen,
  sol: Sun,
  marcado: Check,
  fechar: X,
  apagar: Trash2,
  informacao: Info,
  balanca: Scale,
  camadas: Layers,
  pilares: Landmark,
  olho: Eye,
  escudo: Shield,
  menu: Menu,
} as const;

export type NomeDoIcone = keyof typeof icones;
export const nomesDosIcones = Object.keys(icones) as NomeDoIcone[];

type Props = {
  nome: NomeDoIcone;
  cor: string;
  tamanho?: number;
};

// Decorativo: o nome acessível fica sempre no controle que o contém.
export function Icone({ nome, cor, tamanho = 20 }: Props) {
  const Desenho = icones[nome];
  return <Desenho color={cor} size={tamanho} strokeWidth={2} aria-hidden />;
}
